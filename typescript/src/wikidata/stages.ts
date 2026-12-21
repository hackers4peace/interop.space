// Wikidata location enrichment. Locations are identified by Wikidata entity
// IRIs in the catalog; this workflow harvests the English labels, country
// labels and coordinates the UI reads for those identifiers.
import { createStages } from '../catalog/stages.ts'

export const WIKIDATA_SDO = 'https://www.wikidata.org/'
export const WIKIDATA_ENTITY_PREFIX = 'https://www.wikidata.org/entity/'
export const WIKIDATA_PAGE_PREFIX = 'https://www.wikidata.org/wiki/'
export const WIKIDATA_SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql'

/** Stage files live under data/dump/ like the crawl stages. */
export const DEFAULT_WIKIDATA_DIR = new URL(
  '../../../data/dump/wikidata',
  import.meta.url,
).pathname

/** Catalog data scanned to discover every location identifier in use. */
export const DEFAULT_CATALOG_DATA_DIR = new URL(
  '../../../data',
  import.meta.url,
).pathname

export const STAGE_FILES = {
  locations: 'locations',
} as const

export type StageName = keyof typeof STAGE_FILES

export const STAGE_ORDER: StageName[] = ['locations']

export const stagesDir = () =>
  process.env.STAGES_DIR ?? DEFAULT_WIKIDATA_DIR

export const catalogDataDir = () =>
  process.env.CATALOG_DATA_DIR ?? DEFAULT_CATALOG_DATA_DIR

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
