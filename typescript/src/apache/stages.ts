// Apache stage files. The generated ASF feeds live on projects.apache.org; the
// semantic distinctions come from the committed overlay in data/apache.
import { createStages } from '../catalog/stages.ts'

export const APACHE_SDO = 'https://www.apache.org/'

export const APACHE_PROJECTS_URL =
  'https://projects.apache.org/json/foundation/projects.json'
export const APACHE_COMMITTEES_URL =
  'https://projects.apache.org/json/foundation/committees.json'
export const APACHE_PEOPLE_URL =
  'https://projects.apache.org/json/foundation/people.json'
export const APACHE_GROUPS_URL =
  'https://projects.apache.org/json/foundation/groups.json'
export const APACHE_PODLINGS_URL =
  'https://projects.apache.org/json/foundation/podlings.json'
export const APACHE_REPOSITORIES_URL =
  'https://projects.apache.org/json/foundation/repositories.json'
export const APACHE_LDAP_PEOPLE_URL =
  'https://whimsy.apache.org/public/public_ldap_people.json'

export const APACHE_PROJECT_PAGE = 'https://projects.apache.org/project.html'
export const APACHE_COMMITTEE_PAGE =
  'https://projects.apache.org/committee.html'
export const APACHE_INCUBATOR_PAGE =
  'https://incubator.apache.org/projects'
export const APACHE_COMMITTER_INDEX =
  'https://people.apache.org/committer-index.html'

export const DEFAULT_APACHE_STAGES_DIR = new URL(
  '../../../data/dump/apache',
  import.meta.url,
).pathname

export const DEFAULT_APACHE_OVERLAY_PATH = new URL(
  '../../../data/apache/overlay.json',
  import.meta.url,
).pathname

export const STAGE_FILES = {
  groups: 'groups',
  people: 'people',
  specs: 'specs',
  software: 'software',
} as const

export type StageName = keyof typeof STAGE_FILES

/** Dependency order: group records, people/edges, specs, then software. */
export const STAGE_ORDER: StageName[] = [
  'groups',
  'people',
  'specs',
  'software',
]

export const stagesDir = () =>
  process.env.STAGES_DIR ?? DEFAULT_APACHE_STAGES_DIR

export const overlayPath = () =>
  process.env.APACHE_OVERLAY_PATH ?? DEFAULT_APACHE_OVERLAY_PATH

const stages = createStages({
  files: STAGE_FILES,
  order: STAGE_ORDER,
  dir: stagesDir,
})

export const stageFile = (name: StageName) => stages.stageFile(name)
export const stageLog = (name: StageName) => stages.stageLog(name)
export const hasStage = (name: StageName) => stages.hasStage(name)
export const stageSeedFiles = () => stages.seedFiles()
export const writeStage = (
  name: StageName,
  quads: Parameters<typeof stages.writeStage>[1],
) => stages.writeStage(name, quads)
export const failStage = (
  name: StageName,
  error: unknown,
  details?: unknown,
) => stages.failStage(name, error, details)
