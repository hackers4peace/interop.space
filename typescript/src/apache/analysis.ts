// Pure Apache source types and RDF builders. Network I/O lives in
// activities.ts so the mapping can be tested without the ASF feeds.
import { createHash } from 'node:crypto'
import { DataFactory } from 'n3'
import type { Quad } from 'n3'
import {
  APACHE_COMMITTEE_PAGE,
  APACHE_COMMITTER_INDEX,
  APACHE_INCUBATOR_PAGE,
  APACHE_PROJECT_PAGE,
  APACHE_SDO,
} from './stages.ts'

const { literal, namedNode, quad } = DataFactory

export const EX = 'http://example.org#'
export const RDF_TYPE = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type'
export const XSD = 'http://www.w3.org/2001/XMLSchema#'
export const XSD_DATE = `${XSD}date`
export const XSD_BOOLEAN = `${XSD}boolean`
export const DOAP = 'http://usefulinc.com/ns/doap#'
export const DCTERMS = 'http://purl.org/dc/terms/'
export const BIBO = 'http://purl.org/ontology/bibo/'

export const PERSON_TYPE = `${EX}Person`
export const GROUP_CLASS = `${EX}Group`
export const SPECIFICATION_TYPE = `${EX}Specification`
export const SDO = `${EX}sdo`
export const NAME = `${EX}name`
export const SHORTNAME = `${EX}shortname`
export const DESCRIPTION = `${EX}description`
export const CHARTER = `${EX}charter`
export const TYPE = `${EX}type`
export const STATE = `${EX}state`
export const ESTABLISHED = `${EX}established`
export const PARENT = `${EX}parent`
export const HOMEPAGE = `${EX}homepage`
export const MEMBER = `${EX}member`
export const COMMITTER = `${EX}committer`
export const CHAIR = `${EX}chair`
export const SILO_ID = `${EX}siloId`
export const SILO_USERNAME = `${EX}siloUsername`
export const SOURCE = `${EX}source`
export const ASF_MEMBER = `${EX}asfMember`
export const CATEGORY = `${EX}category`
export const STATUS = `${EX}status`
export const SPEC_PROJECT = `${EX}specProject`
export const SPECIFICATION = `${EX}specification`
export const LANDING_PAGE = `${EX}landingPage`
export const EDITOR_DRAFT = `${EX}editorDraft`
export const BIBO_EDITOR = `${BIBO}editor`
export const DCTERMS_CREATOR = `${DCTERMS}creator`

export const W3C_SDO = 'https://www.w3.org/'
export const OGC_SDO = 'https://www.ogc.org/'
const ALLOWED_SDOS = new Set([APACHE_SDO, W3C_SDO, OGC_SDO])

const NAMESPACE_URL = '6ba7b811-9dad-11d1-80b4-00c04fd430c8'

/** UUIDv5 in the URL namespace, matching the other generated catalogs. */
export function uuidv5(name: string, namespace = NAMESPACE_URL): string {
  const namespaceBytes = Buffer.from(namespace.replace(/-/g, ''), 'hex')
  if (namespaceBytes.length !== 16) {
    throw new Error(`invalid UUID namespace "${namespace}"`)
  }
  const digest = createHash('sha1')
    .update(namespaceBytes)
    .update(Buffer.from(name, 'utf8'))
    .digest()
  digest[6] = (digest[6]! & 0x0f) | 0x50
  digest[8] = (digest[8]! & 0x3f) | 0x80
  const hex = digest.subarray(0, 16).toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

const urn = (key: string) => `urn:uuid:${uuidv5(key)}`

export const groupUri = (id: string) => urn(`apache:group:${id}`)
export const projectUri = (id: string) => urn(`apache:project:${id}`)

export const projectPageUrl = (id: string) =>
  `${APACHE_PROJECT_PAGE}?${encodeURIComponent(id)}`

export const projectJsonUrl = (id: string) =>
  `https://projects.apache.org/json/projects/${encodeURIComponent(id)}.json`

export const committeePageUrl = (id: string) =>
  `${APACHE_COMMITTEE_PAGE}?${encodeURIComponent(id)}`

export const committerIndexUrl = (uid: string) =>
  `${APACHE_COMMITTER_INDEX}#${encodeURIComponent(uid)}`

export const incubatorPageUrl = (id: string) =>
  `${APACHE_INCUBATOR_PAGE}/${encodeURIComponent(id)}.html`

export interface AsfProject {
  name?: string
  description?: string
  homepage?: string
  repository?: string[]
  license?: string
  'download-page'?: string
  'bug-database'?: string
  'mailing-list'?: string
  'programming-language'?: string[]
  category?: string[]
  created?: string
  pmc?: string
  status?: string
  release?: unknown[]
  source?: string
}

export interface AsfCommitteeMember {
  date?: string
  name?: string
}

export interface AsfCommittee {
  id: string
  name: string
  group?: string
  chair?: string
  charter?: string
  homepage?: string
  established?: string
  reporting?: number
  rdf?: string
  roster?: Record<string, AsfCommitteeMember>
  shortdesc?: string
}

export interface AsfPerson {
  name?: string
  groups?: string[]
  member?: boolean
}

export interface AsfPodling {
  name?: string
  description?: string
  homepage?: string
  pmc?: string
  podling?: boolean
  started?: string
}

export type AsfGroups = Record<string, string[]>
export type AsfPeople = Record<string, AsfPerson>

export interface AsfLdapPerson {
  name?: string
  urls?: string[]
  noLogin?: boolean
}

export interface ProjectOverride {
  homepage?: string
  repository?: string[]
  description?: string
  category?: string[]
  note?: string
}

export interface OverlaySpec {
  id?: string
  uri: string
  name: string
  shortname?: string
  sdo: string
  group?: string
  specProject?: string
  landingPage?: string
  editorDraft?: string
  publisher?: string
  status?: string
  source?: string
  editors?: string[]
  authors?: string[]
  note?: string
}

export interface OverlayImplements {
  project: string
  spec: string
  status?: string
  conformanceClass?: string
  evidence?: string
  date?: string
  note?: string
}

export interface AsfOverlay {
  snapshot?: string
  projects?: Record<string, ProjectOverride>
  specs?: OverlaySpec[]
  implements?: OverlayImplements[]
}

export interface ApachePersonNode {
  uid: string
  uri: string
  name: string
  /** Omitted when an existing identity already has a different display name. */
  emitName?: string
  githubUsername?: string
  orcid?: string
  asfMember?: boolean
  sourceUrl?: string
}

export interface ApacheGroupRelations {
  groupId: string
  members: ReadonlySet<string>
  committers: ReadonlySet<string>
  chairs: ReadonlySet<string>
}

const text = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

export const collapse = (value: string): string =>
  value.replace(/\s+/g, ' ').trim()

/** Accept only absolute http(s) URLs and return their canonical form. */
export function absoluteUrl(value: unknown): string | undefined {
  const candidate = text(value)
  if (!candidate) return undefined
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined
    return url.href
  } catch {
    return undefined
  }
}

export function dateValue(value: unknown): string | undefined {
  const candidate = text(value)
  if (!candidate) return undefined
  return /^\d{4}-\d{2}-\d{2}$/.test(candidate) ? candidate : undefined
}

const GITHUB_RESERVED = new Set([
  'about',
  'apache',
  'collections',
  'enterprise',
  'events',
  'explore',
  'features',
  'join',
  'login',
  'marketplace',
  'new',
  'notifications',
  'orgs',
  'organizations',
  'pricing',
  'readme',
  'security',
  'settings',
  'site',
  'sponsors',
  'topics',
])

export function githubUsernameFromUrls(
  urls: readonly string[] | undefined,
): string | undefined {
  for (const raw of urls ?? []) {
    const value = absoluteUrl(raw)
    if (!value) continue
    const url = new URL(value)
    if (url.hostname.replace(/^www\./, '') !== 'github.com') continue
    const parts = url.pathname.split('/').filter(Boolean)
    if (parts.length !== 1) continue
    const login = parts[0]!
    if (!/^[A-Za-z0-9-]+$/.test(login)) continue
    if (GITHUB_RESERVED.has(login.toLowerCase())) continue
    return login
  }
  return undefined
}

export function orcidFromUrls(
  urls: readonly string[] | undefined,
): string | undefined {
  for (const raw of urls ?? []) {
    const match = /orcid\.org\/(\d{4}-\d{4}-\d{4}-\d{3}[\dX])/i.exec(raw)
    if (match?.[1]) return match[1].toUpperCase()
  }
  return undefined
}

/** ASF projects use the same license URL; the catalog stores SPDX literals. */
export function licenseValue(value: unknown): string | undefined {
  const url = absoluteUrl(value)
  if (!url) return text(value)
  if (
    url === 'https://www.apache.org/licenses/LICENSE-2.0.txt' ||
    url === 'https://www.apache.org/licenses/LICENSE-2.0'
  ) {
    return 'Apache-2.0'
  }
  return url
}

export interface SelectedProject {
  id: string
  project: AsfProject
  override?: ProjectOverride
}

/**
 * v1 includes active projects with usable metadata, plus every project named
 * by the overlay (spec owners and implementation claims force inclusion).
 */
export function selectedProjects(
  projects: Record<string, AsfProject>,
  overlay: AsfOverlay,
): SelectedProject[] {
  const overrideIds = new Set(Object.keys(overlay.projects ?? {}))
  const specProjectIds = new Set(
    (overlay.specs ?? [])
      .map((spec) => spec.specProject)
      .filter((id): id is string => Boolean(id)),
  )
  const implementationIds = new Set(
    (overlay.implements ?? []).map((claim) => claim.project),
  )

  for (const id of overrideIds) {
    if (!projects[id]) {
      throw new Error(`overlay project override "${id}" is not in projects.json`)
    }
  }

  const selected: SelectedProject[] = []
  for (const [id, project] of Object.entries(projects)) {
    if (project.status !== 'active') continue
    const hasMetadata = Boolean(
      text(project.description) ||
        absoluteUrl(project.homepage) ||
        (project.repository ?? []).some((url) => absoluteUrl(url)),
    )
    if (
      !hasMetadata &&
      !overrideIds.has(id) &&
      !specProjectIds.has(id) &&
      !implementationIds.has(id)
    ) {
      continue
    }
    selected.push({ id, project, override: overlay.projects?.[id] })
  }

  const selectedIds = new Set(selected.map((entry) => entry.id))
  for (const id of implementationIds) {
    if (!selectedIds.has(id)) {
      throw new Error(
        `overlay implements project "${id}" is not an included active project`,
      )
    }
  }
  for (const id of specProjectIds) {
    if (!selectedIds.has(id)) {
      throw new Error(
        `overlay specProject "${id}" is not an included active project`,
      )
    }
  }

  return selected.sort((a, b) =>
    (a.project.name ?? a.id).localeCompare(b.project.name ?? b.id),
  )
}

export function buildGroupQuads(
  committees: AsfCommittee[],
  podlings: Record<string, AsfPodling>,
): Quad[] {
  const quads: Quad[] = []
  const ids = new Set<string>()

  for (const committee of committees) {
    if (!committee.id || !text(committee.name)) {
      throw new Error('committee with no id or name')
    }
    if (ids.has(committee.id)) {
      throw new Error(`duplicate Apache group id "${committee.id}"`)
    }
    ids.add(committee.id)

    const node = namedNode(groupUri(committee.id))
    quads.push(
      quad(node, namedNode(RDF_TYPE), namedNode(GROUP_CLASS)),
      quad(node, namedNode(SDO), namedNode(APACHE_SDO)),
      quad(node, namedNode(NAME), literal(committee.name)),
      quad(node, namedNode(SHORTNAME), literal(committee.id)),
      quad(node, namedNode(TYPE), literal('PMC')),
      quad(node, namedNode(STATE), literal('active')),
      quad(
        node,
        namedNode(SILO_ID),
        literal(`urn:apache:group:${committee.id}`),
      ),
      quad(
        node,
        namedNode(SOURCE),
        namedNode(committeePageUrl(committee.id)),
      ),
      quad(
        node,
        namedNode(`${DCTERMS}source`),
        namedNode('https://projects.apache.org/json/foundation/committees.json'),
      ),
    )
    const homepage = absoluteUrl(committee.homepage)
    if (homepage) quads.push(quad(node, namedNode(HOMEPAGE), namedNode(homepage)))
    const description = text(committee.shortdesc)
    if (description) {
      quads.push(quad(node, namedNode(DESCRIPTION), literal(description)))
    }
    const charter = text(committee.charter)
    if (charter) quads.push(quad(node, namedNode(CHARTER), literal(charter)))
    const established = text(committee.established)
    if (established) {
      quads.push(quad(node, namedNode(ESTABLISHED), literal(established)))
    }
  }

  for (const [id, podling] of Object.entries(podlings)) {
    if (!id || !text(podling.name)) {
      throw new Error('podling with no id or name')
    }
    if (ids.has(id)) {
      throw new Error(`duplicate Apache group id "${id}"`)
    }
    ids.add(id)

    const node = namedNode(groupUri(id))
    quads.push(
      quad(node, namedNode(RDF_TYPE), namedNode(GROUP_CLASS)),
      quad(node, namedNode(SDO), namedNode(APACHE_SDO)),
      quad(node, namedNode(NAME), literal(podling.name!)),
      quad(node, namedNode(SHORTNAME), literal(id)),
      quad(node, namedNode(TYPE), literal('Podling PPMC')),
      quad(node, namedNode(STATE), literal('current')),
      quad(node, namedNode(PARENT), namedNode(groupUri('incubator'))),
      quad(node, namedNode(SILO_ID), literal(`urn:apache:group:${id}`)),
      quad(node, namedNode(SOURCE), namedNode(incubatorPageUrl(id))),
      quad(
        node,
        namedNode(`${DCTERMS}source`),
        namedNode('https://projects.apache.org/json/foundation/podlings.json'),
      ),
    )
    const homepage = absoluteUrl(podling.homepage)
    if (homepage) quads.push(quad(node, namedNode(HOMEPAGE), namedNode(homepage)))
    const description = text(podling.description)
    if (description) {
      quads.push(quad(node, namedNode(DESCRIPTION), literal(description)))
    }
    const started = text(podling.started)
    if (started) {
      quads.push(quad(node, namedNode(ESTABLISHED), literal(started)))
    }
  }

  if (!ids.has('incubator')) {
    throw new Error('committees.json is missing the Incubator group')
  }
  return quads
}

export interface OverlayContext {
  projectIds: ReadonlySet<string>
  groupIds: ReadonlySet<string>
}

export function validateOverlayReferences(
  overlay: AsfOverlay,
  context: OverlayContext,
): void {
  for (const id of Object.keys(overlay.projects ?? {})) {
    if (!context.projectIds.has(id)) {
      throw new Error(`overlay project override "${id}" is not a project`)
    }
  }
  for (const spec of overlay.specs ?? []) {
    if (spec.group && !context.groupIds.has(spec.group)) {
      throw new Error(`overlay spec "${spec.uri}" has unknown group "${spec.group}"`)
    }
    if (spec.specProject && !context.projectIds.has(spec.specProject)) {
      throw new Error(
        `overlay spec "${spec.uri}" has unknown specProject "${spec.specProject}"`,
      )
    }
  }
  for (const claim of overlay.implements ?? []) {
    if (!context.projectIds.has(claim.project)) {
      throw new Error(
        `overlay implements claim has unknown project "${claim.project}"`,
      )
    }
    if (!absoluteUrl(claim.spec)) {
      throw new Error(`overlay implements claim has invalid spec "${claim.spec}"`)
    }
  }
}

export function buildSpecQuads(
  overlay: AsfOverlay,
  groupIds: ReadonlySet<string>,
  projectIds: ReadonlySet<string>,
): Quad[] {
  const quads: Quad[] = []
  const seen = new Set<string>()
  for (const spec of overlay.specs ?? []) {
    const uri = absoluteUrl(spec.uri)
    if (!uri) throw new Error(`spec with invalid URI "${spec.uri}"`)
    if (seen.has(uri)) throw new Error(`duplicate spec URI "${uri}"`)
    seen.add(uri)
    if (!text(spec.name)) throw new Error(`spec "${uri}" has no name`)
    const sdo = absoluteUrl(spec.sdo)
    if (!sdo || !ALLOWED_SDOS.has(sdo)) {
      throw new Error(`spec "${uri}" has unsupported sdo "${spec.sdo}"`)
    }

    const node = namedNode(uri)
    quads.push(
      quad(node, namedNode(RDF_TYPE), namedNode(SPECIFICATION_TYPE)),
      quad(node, namedNode(SDO), namedNode(sdo)),
      quad(node, namedNode(NAME), literal(spec.name)),
    )
    const shortname = text(spec.shortname)
    if (shortname) {
      quads.push(quad(node, namedNode(SHORTNAME), literal(shortname)))
    }
    const landingPage = absoluteUrl(spec.landingPage)
    if (landingPage) {
      quads.push(quad(node, namedNode(LANDING_PAGE), namedNode(landingPage)))
    }
    const editorDraft = absoluteUrl(spec.editorDraft)
    if (editorDraft) {
      quads.push(quad(node, namedNode(EDITOR_DRAFT), namedNode(editorDraft)))
    }
    const publisher = text(spec.publisher)
    if (publisher) {
      quads.push(quad(node, namedNode(`${DCTERMS}publisher`), literal(publisher)))
    }
    const status = text(spec.status)
    if (status) {
      quads.push(quad(node, namedNode(`${BIBO}status`), literal(status)))
    }
    const source = absoluteUrl(spec.source)
    if (source) {
      quads.push(quad(node, namedNode(`${DCTERMS}source`), namedNode(source)))
    }
    for (const editor of spec.editors ?? []) {
      quads.push(quad(node, namedNode(BIBO_EDITOR), literal(editor)))
    }
    for (const author of spec.authors ?? []) {
      quads.push(quad(node, namedNode(DCTERMS_CREATOR), literal(author)))
    }
    if (spec.group) {
      if (!groupIds.has(spec.group)) {
        throw new Error(`spec "${uri}" references unknown group "${spec.group}"`)
      }
      quads.push(
        quad(
          namedNode(groupUri(spec.group)),
          namedNode(SPECIFICATION),
          node,
        ),
      )
    }
    if (spec.specProject) {
      if (!projectIds.has(spec.specProject)) {
        throw new Error(
          `spec "${uri}" references unknown project "${spec.specProject}"`,
        )
      }
      quads.push(
        quad(
          node,
          namedNode(SPEC_PROJECT),
          namedNode(projectUri(spec.specProject)),
        ),
      )
    }
  }
  return quads
}

export function buildSoftwareQuads(
  selected: readonly SelectedProject[],
  overlay: AsfOverlay,
  repositories: Record<string, string>,
): Quad[] {
  const quads: Quad[] = []
  const selectedIds = new Set(selected.map((entry) => entry.id))
  const implementsByProject = new Map<string, Set<string>>()
  for (const claim of overlay.implements ?? []) {
    if (!selectedIds.has(claim.project)) {
      throw new Error(
        `overlay claims implements for unselected project "${claim.project}"`,
      )
    }
    const spec = absoluteUrl(claim.spec)
    if (!spec) throw new Error(`invalid implements spec "${claim.spec}"`)
    const set = implementsByProject.get(claim.project) ?? new Set<string>()
    set.add(spec)
    implementsByProject.set(claim.project, set)
  }

  for (const { id, project, override } of selected) {
    const name = text(project.name)
    if (!name) throw new Error(`project "${id}" has no name`)
    const node = namedNode(projectUri(id))
    quads.push(
      quad(node, namedNode(RDF_TYPE), namedNode(`${DOAP}Project`)),
      quad(node, namedNode(`${DOAP}name`), literal(name)),
      quad(node, namedNode(SDO), namedNode(APACHE_SDO)),
      quad(node, namedNode(SILO_ID), literal(`urn:apache:project:${id}`)),
      quad(node, namedNode(SOURCE), namedNode(projectPageUrl(id))),
      quad(
        node,
        namedNode(`${DCTERMS}source`),
        namedNode(projectJsonUrl(id)),
      ),
    )

    const description =
      text(override?.description) ?? text(project.description)
    if (description) {
      quads.push(quad(node, namedNode(`${DOAP}description`), literal(description)))
    }
    const homepage = absoluteUrl(override?.homepage ?? project.homepage)
    if (homepage) {
      quads.push(quad(node, namedNode(`${DOAP}homepage`), namedNode(homepage)))
    }
    const repositoryCandidates =
      override?.repository ??
      project.repository ??
      (repositories[id] ? [repositories[id]] : [])
    for (const repository of repositoryCandidates) {
      const url = absoluteUrl(repository)
      if (url) {
        quads.push(quad(node, namedNode(`${DOAP}repository`), namedNode(url)))
      }
    }
    const license = licenseValue(project.license)
    if (license) {
      quads.push(quad(node, namedNode(`${DOAP}license`), literal(license)))
    }
    for (const language of project['programming-language'] ?? []) {
      const value = text(language)
      if (value) {
        quads.push(
          quad(node, namedNode(`${DOAP}programming-language`), literal(value)),
        )
      }
    }
    for (const category of override?.category ?? project.category ?? []) {
      const value = text(category)
      if (value) quads.push(quad(node, namedNode(CATEGORY), literal(value)))
    }
    for (const [predicate, value] of [
      [`${DOAP}download-page`, project['download-page']],
      [`${DOAP}bug-database`, project['bug-database']],
      [`${DOAP}mailing-list`, project['mailing-list']],
    ] as const) {
      const url = absoluteUrl(value)
      if (url) quads.push(quad(node, namedNode(predicate), namedNode(url)))
    }
    const created = dateValue(project.created)
    if (created) {
      quads.push(
        quad(
          node,
          namedNode(`${DOAP}created`),
          literal(created, namedNode(XSD_DATE)),
        ),
      )
    }
    if (project.status) {
      quads.push(quad(node, namedNode(STATUS), literal(project.status)))
    }
    for (const spec of implementsByProject.get(id) ?? []) {
      quads.push(quad(node, namedNode(`${DOAP}implements`), namedNode(spec)))
    }
  }
  return quads
}

export function buildPersonQuads(people: readonly ApachePersonNode[]): Quad[] {
  const quads: Quad[] = []
  for (const person of people) {
    const node = namedNode(person.uri)
    quads.push(
      quad(node, namedNode(RDF_TYPE), namedNode(PERSON_TYPE)),
      quad(
        node,
        namedNode(SILO_ID),
        literal(`urn:apache:person:${person.uid}`),
      ),
    )
    if (person.emitName) {
      quads.push(quad(node, namedNode(NAME), literal(person.emitName)))
    }
    if (person.githubUsername) {
      quads.push(
        quad(
          node,
          namedNode(SILO_USERNAME),
          literal(`github:${person.githubUsername}`),
        ),
      )
    }
    if (person.orcid) {
      quads.push(
        quad(node, namedNode(SILO_ID), literal(`orcid:${person.orcid}`)),
      )
    }
    if (person.asfMember) {
      quads.push(
        quad(node, namedNode(ASF_MEMBER), literal('true', namedNode(XSD_BOOLEAN))),
      )
    }
    if (person.sourceUrl) {
      quads.push(quad(node, namedNode(SOURCE), namedNode(person.sourceUrl)))
    }
  }
  return quads
}

export function buildGroupRelationQuads(
  relations: readonly ApacheGroupRelations[],
  peopleByUid: ReadonlyMap<string, ApachePersonNode>,
): Quad[] {
  const quads: Quad[] = []
  const seen = new Set<string>()
  const add = (groupId: string, predicate: string, uid: string) => {
    const person = peopleByUid.get(uid)
    if (!person) return
    const key = `${groupId}\u0000${predicate}\u0000${uid}`
    if (seen.has(key)) return
    seen.add(key)
    quads.push(
      quad(namedNode(groupUri(groupId)), namedNode(predicate), namedNode(person.uri)),
    )
  }

  for (const relation of relations) {
    for (const uid of relation.members) add(relation.groupId, MEMBER, uid)
    for (const uid of relation.committers) add(relation.groupId, COMMITTER, uid)
    for (const uid of relation.chairs) add(relation.groupId, CHAIR, uid)
  }
  return quads
}

export function validateOverlayShape(overlay: unknown): asserts overlay is AsfOverlay {
  if (!overlay || typeof overlay !== 'object' || Array.isArray(overlay)) {
    throw new Error('overlay must be a JSON object')
  }
  const candidate = overlay as AsfOverlay
  if (!Array.isArray(candidate.specs) || !Array.isArray(candidate.implements)) {
    throw new Error('overlay must contain specs[] and implements[]')
  }
  if (candidate.projects !== undefined && (
    typeof candidate.projects !== 'object' ||
    candidate.projects === null ||
    Array.isArray(candidate.projects)
  )) {
    throw new Error('overlay projects must be an object')
  }
  const specUris = new Set<string>()
  for (const spec of candidate.specs) {
    if (!text(spec.uri) || !text(spec.name) || !text(spec.sdo)) {
      throw new Error('every overlay spec needs uri, name and sdo')
    }
    const uri = absoluteUrl(spec.uri)
    if (!uri) throw new Error(`invalid overlay spec URI "${spec.uri}"`)
    if (specUris.has(uri)) throw new Error(`duplicate overlay spec URI "${uri}"`)
    specUris.add(uri)
    const sdo = absoluteUrl(spec.sdo)
    if (!sdo || !ALLOWED_SDOS.has(sdo)) {
      throw new Error(`overlay spec "${uri}" has unsupported sdo "${spec.sdo}"`)
    }
    for (const field of ['editors', 'authors'] as const) {
      const names = spec[field]
      if (names === undefined) continue
      if (!Array.isArray(names) || names.some((name) => !text(name))) {
        throw new Error(
          `overlay spec "${uri}" ${field} must be an array of non-empty names`,
        )
      }
    }
  }
  for (const claim of candidate.implements) {
    if (!text(claim.project) || !text(claim.spec)) {
      throw new Error('every implements claim needs project and spec')
    }
    if (!absoluteUrl(claim.spec)) {
      throw new Error(`invalid implements spec "${claim.spec}"`)
    }
  }
}
