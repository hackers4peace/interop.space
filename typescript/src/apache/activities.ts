// Temporal activities for the ASF catalog import. Network I/O and identity
// resolution live here; the overlay supplies the spec/implementation layer.
//
// Stage-file first: each step skips when its `.nq` exists, and a failed stage
// writes a `.log` instead of publishing. Delete a stage file to refresh it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { resolvePerson, writeNewIdentities } from '../w3c-api/identity.ts'
import {
  buildGroupQuads,
  buildGroupRelationQuads,
  buildPersonQuads,
  buildSoftwareQuads,
  buildSpecQuads,
  committerIndexUrl,
  githubUsernameFromUrls,
  orcidFromUrls,
  selectedProjects,
  validateOverlayReferences,
  validateOverlayShape,
  type ApacheGroupRelations,
  type ApachePersonNode,
  type AsfCommittee,
  type AsfGroups,
  type AsfLdapPerson,
  type AsfOverlay,
  type AsfPeople,
  type AsfPodling,
  type AsfProject,
} from './analysis.ts'
import {
  APACHE_COMMITTEES_URL,
  APACHE_GROUPS_URL,
  APACHE_LDAP_PEOPLE_URL,
  APACHE_PEOPLE_URL,
  APACHE_PODLINGS_URL,
  APACHE_PROJECTS_URL,
  APACHE_REPOSITORIES_URL,
  failStage,
  hasStage,
  overlayPath,
  stagesDir,
  writeStage,
  type StageName,
} from './stages.ts'

const USER_AGENT = 'interop.space apache import (+https://interop.space)'
const MAX_ATTEMPTS = 3
const REQUEST_TIMEOUT_MS = 60_000

export interface ApacheStepResult {
  step: StageName
  skipped: boolean
  reason?: string
  stored?: number
  detail?: string
  file?: string
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function skippedStep(step: StageName, reason: string): ApacheStepResult {
  return { step, skipped: true, reason }
}

async function fetchJson<T>(url: string, label: string): Promise<T> {
  let lastError: unknown
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': USER_AGENT,
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
      if (response.status === 429 || response.status >= 500) {
        const retryAfter = Number(response.headers.get('retry-after') ?? '')
        const delay =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 60_000)
            : 1000 * attempt
        lastError = new Error(`${label}: HTTP ${response.status}`)
        if (attempt < MAX_ATTEMPTS) {
          await sleep(delay)
          continue
        }
      }
      if (!response.ok) {
        throw new Error(`${label}: HTTP ${response.status} ${response.statusText}`)
      }
      return (await response.json()) as T
    } catch (error) {
      lastError = error
      if (attempt < MAX_ATTEMPTS) {
        await sleep(1000 * attempt)
        continue
      }
    }
  }
  throw new Error(`${label}: ${errorMessage(lastError)}`)
}

const fetchProjects = () =>
  fetchJson<Record<string, AsfProject>>(APACHE_PROJECTS_URL, 'ASF projects')

const fetchCommittees = () =>
  fetchJson<AsfCommittee[]>(APACHE_COMMITTEES_URL, 'ASF committees')

const fetchPeople = () =>
  fetchJson<AsfPeople>(APACHE_PEOPLE_URL, 'ASF people')

const fetchGroups = () =>
  fetchJson<AsfGroups>(APACHE_GROUPS_URL, 'ASF groups')

const fetchPodlings = () =>
  fetchJson<Record<string, AsfPodling>>(APACHE_PODLINGS_URL, 'ASF podlings')

const fetchRepositories = () =>
  fetchJson<Record<string, string>>(APACHE_REPOSITORIES_URL, 'ASF repositories')

const fetchLdapPeople = () =>
  fetchJson<{ people?: Record<string, AsfLdapPerson> }>(
    APACHE_LDAP_PEOPLE_URL,
    'ASF LDAP people',
  )

function loadOverlay(): AsfOverlay {
  const path = overlayPath()
  let parsed: unknown
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    throw new Error(
      `could not read ASF overlay at ${path}: ${errorMessage(error)}`,
    )
  }
  validateOverlayShape(parsed)
  return parsed
}

const groupIdsFor = (
  committees: readonly AsfCommittee[],
  podlings: Record<string, AsfPodling>,
): Set<string> => {
  const ids = new Set<string>()
  for (const committee of committees) {
    if (ids.has(committee.id)) {
      throw new Error(`duplicate Apache group id "${committee.id}"`)
    }
    ids.add(committee.id)
  }
  for (const id of Object.keys(podlings)) {
    if (ids.has(id)) {
      throw new Error(`duplicate Apache group id "${id}"`)
    }
    ids.add(id)
  }
  return ids
}

function writePeopleReport(report: unknown): string {
  const path = join(stagesDir(), 'people-report.json')
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
  return path
}

/** Step 1: PMC and podling groups from committees.json/podlings.json. */
export async function storeApacheGroups(): Promise<ApacheStepResult> {
  if (hasStage('groups')) {
    return skippedStep('groups', 'groups.nq already exists')
  }
  try {
    const [committees, podlings] = await Promise.all([
      fetchCommittees(),
      fetchPodlings(),
    ])
    const quads = buildGroupQuads(committees, podlings)
    const file = await writeStage('groups', quads)
    return {
      step: 'groups',
      skipped: false,
      stored: quads.length,
      detail: `${committees.length} PMCs, ${Object.keys(podlings).length} podlings`,
      file,
    }
  } catch (error) {
    failStage('groups', error)
    throw error
  }
}

/** Step 2: every committer person plus PMC/PPMC and committer edges. */
export async function storeApachePeople(): Promise<ApacheStepResult> {
  if (hasStage('people')) {
    return skippedStep('people', 'people.nq already exists')
  }
  try {
    const [people, committees, groups, podlings, ldap] = await Promise.all([
      fetchPeople(),
      fetchCommittees(),
      fetchGroups(),
      fetchPodlings(),
      fetchLdapPeople(),
    ])

    const groupIds = groupIdsFor(committees, podlings)
    const peopleByUid = new Map<string, ApachePersonNode>()
    const missingLdap = new Set<string>()

    for (const [uid, person] of Object.entries(people)) {
      const ldapPerson = ldap.people?.[uid]
      if (!ldapPerson) missingLdap.add(uid)
      const name =
        person.name?.trim() ||
        ldapPerson?.name?.trim() ||
        `Apache committer ${uid}`
      const githubUsername = githubUsernameFromUrls(ldapPerson?.urls)
      const orcid = orcidFromUrls(ldapPerson?.urls)
      const identity = resolvePerson({
        apacheId: uid,
        name,
        sourceUrl: committerIndexUrl(uid),
        ...(githubUsername ? { githubUsername } : {}),
        ...(orcid ? { orcid } : {}),
      })
      peopleByUid.set(uid, {
        uid,
        uri: identity.id,
        name,
        // Do not add a second display name to an existing W3C/IETF person.
        emitName: identity.name === name ? name : undefined,
        ...(githubUsername ? { githubUsername } : {}),
        ...(orcid ? { orcid } : {}),
        ...(person.member === true ? { asfMember: true } : {}),
        sourceUrl: committerIndexUrl(uid),
      })
    }

    const relations = new Map<
      string,
      { members: Set<string>; committers: Set<string>; chairs: Set<string> }
    >()
    for (const id of groupIds) {
      relations.set(id, {
        members: new Set(),
        committers: new Set(),
        chairs: new Set(),
      })
    }

    const rosterMismatches: {
      group: string
      onlyCommittee: string[]
      onlyGroup: string[]
    }[] = []
    const missingPeople = new Set<string>()
    const skippedGroups = new Set<string>()

    for (const committee of committees) {
      const relation = relations.get(committee.id)!
      const roster = new Set(Object.keys(committee.roster ?? {}))
      const pmc = new Set(groups[`${committee.id}-pmc`] ?? [])
      for (const uid of roster) {
        if (peopleByUid.has(uid)) relation.members.add(uid)
        else missingPeople.add(uid)
      }
      if (committee.chair) {
        if (peopleByUid.has(committee.chair)) relation.chairs.add(committee.chair)
        else missingPeople.add(committee.chair)
      }
      const onlyCommittee = [...roster].filter((uid) => !pmc.has(uid))
      const onlyGroup = [...pmc].filter((uid) => !roster.has(uid))
      if (onlyCommittee.length || onlyGroup.length) {
        rosterMismatches.push({
          group: committee.id,
          onlyCommittee: onlyCommittee.sort(),
          onlyGroup: onlyGroup.sort(),
        })
      }
    }

    for (const podlingId of Object.keys(podlings)) {
      const relation = relations.get(podlingId)!
      for (const uid of groups[podlingId] ?? []) {
        if (peopleByUid.has(uid)) relation.members.add(uid)
        else missingPeople.add(uid)
      }
    }

    for (const [uid, person] of Object.entries(people)) {
      for (const rawGroup of person.groups ?? []) {
        const groupId = rawGroup.endsWith('-pmc')
          ? rawGroup.slice(0, -'-pmc'.length)
          : rawGroup
        if (!groupIds.has(groupId)) {
          skippedGroups.add(rawGroup)
          continue
        }
        relations.get(groupId)!.committers.add(uid)
      }
    }

    const relationList: ApacheGroupRelations[] = [...relations].map(
      ([groupId, relation]) => ({
        groupId,
        members: relation.members,
        committers: relation.committers,
        chairs: relation.chairs,
      }),
    )
    const quads = [
      ...buildPersonQuads([...peopleByUid.values()]),
      ...buildGroupRelationQuads(relationList, peopleByUid),
    ]
    const file = await writeStage('people', quads)
    writeNewIdentities()

    const report = {
      retrievedAt: new Date().toISOString(),
      counts: {
        people: peopleByUid.size,
        groups: groupIds.size,
        memberEdges: relationList.reduce((n, r) => n + r.members.size, 0),
        committerEdges: relationList.reduce((n, r) => n + r.committers.size, 0),
        chairEdges: relationList.reduce((n, r) => n + r.chairs.size, 0),
        skippedGroupRefs: skippedGroups.size,
        missingPeople: missingPeople.size,
        missingLdap: missingLdap.size,
        rosterMismatches: rosterMismatches.length,
      },
      rosterMismatches,
      skippedGroups: [...skippedGroups].sort(),
      missingPeople: [...missingPeople].sort().slice(0, 50),
      missingLdap: [...missingLdap].sort().slice(0, 50),
    }
    writePeopleReport(report)

    return {
      step: 'people',
      skipped: false,
      stored: quads.length,
      detail:
        `${peopleByUid.size} people, ${groupIds.size} groups, ` +
        `${report.counts.memberEdges} members, ` +
        `${report.counts.committerEdges} committers; ` +
        `${rosterMismatches.length} roster mismatch(es)`,
      file,
    }
  } catch (error) {
    failStage('people', error)
    throw error
  }
}

/** Step 3: Apache-published and reviewed specs from data/apache/overlay.json. */
export async function storeApacheSpecs(): Promise<ApacheStepResult> {
  if (hasStage('specs')) {
    return skippedStep('specs', 'specs.nq already exists')
  }
  try {
    const [overlay, projects, committees, podlings] = await Promise.all([
      Promise.resolve(loadOverlay()),
      fetchProjects(),
      fetchCommittees(),
      fetchPodlings(),
    ])
    const groupIds = groupIdsFor(committees, podlings)
    const projectIds = new Set(Object.keys(projects))
    validateOverlayReferences(overlay, { groupIds, projectIds })
    const quads = buildSpecQuads(overlay, groupIds, projectIds)
    const file = await writeStage('specs', quads)
    return {
      step: 'specs',
      skipped: false,
      stored: quads.length,
      detail: `${overlay.specs?.length ?? 0} specs, ${overlay.implements?.length ?? 0} implements claims in overlay`,
      file,
    }
  } catch (error) {
    failStage('specs', error)
    throw error
  }
}

/** Step 4: active projects with metadata or overlay references as doap:Project. */
export async function storeApacheSoftware(): Promise<ApacheStepResult> {
  if (hasStage('software')) {
    return skippedStep('software', 'software.nq already exists')
  }
  try {
    const [projects, repositories, overlay] = await Promise.all([
      fetchProjects(),
      fetchRepositories(),
      Promise.resolve(loadOverlay()),
    ])
    const selected = selectedProjects(projects, overlay)
    const quads = buildSoftwareQuads(selected, overlay, repositories)
    const file = await writeStage('software', quads)
    const implementsEdges = quads.filter(
      (quad) => quad.predicate.value === 'http://usefulinc.com/ns/doap#implements',
    ).length
    return {
      step: 'software',
      skipped: false,
      stored: quads.length,
      detail: `${selected.length} projects, ${implementsEdges} implements edges`,
      file,
    }
  } catch (error) {
    failStage('software', error)
    throw error
  }
}
