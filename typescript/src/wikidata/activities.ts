// Temporal activities for the Wikidata location labels. Catalog RDF files are
// scanned for Wikidata location identifiers, one SPARQL query per batch loads
// the English labels / countries / coordinates, and the completed stage is
// published as data/dump/wikidata/locations.nq.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { Parser, type Quad } from 'n3'
import {
  buildLocationQuads,
  collectLocationQids,
  countryCandidates,
  countryMetaQuery,
  finalizeWikidataLocations,
  locationsQuery,
  parseCountryMetaBindings,
  parseLocationBindings,
  type CountryMeta,
  type RawLocation,
  type SparqlBinding,
  type SparqlResults,
} from './analysis.ts'
import {
  WIKIDATA_SPARQL_ENDPOINT,
  catalogDataDir,
  failStage,
  hasStage,
  writeStage,
  type StageName,
} from './stages.ts'

const USER_AGENT = 'interop.space wikidata import (+https://interop.space)'
const MAX_ATTEMPTS = 4
const REQUEST_TIMEOUT_MS = 120_000
const QUERY_CHUNK_SIZE = 80

export interface WikidataStepResult {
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

function skippedStep(step: StageName, reason: string): WikidataStepResult {
  return { step, skipped: true, reason }
}

/** Curated .ttl files plus small generated exports such as data/localfirst. */
export function catalogRdfFiles(root: string): string[] {
  const files: string[] = []
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue
      if (entry.isDirectory()) {
        if (
          entry.name === 'node_modules' ||
          entry.name === 'dump' ||
          entry.name === 'fedidb'
        ) {
          continue
        }
        walk(join(dir, entry.name))
      } else if (
        entry.isFile() &&
        (entry.name.endsWith('.ttl') || entry.name.endsWith('.nq'))
      ) {
        files.push(join(dir, entry.name))
      }
    }
  }
  walk(root)
  return files.sort()
}

/** Parse every catalog RDF file and collect the Wikidata location ids. */
export function collectCatalogLocationQids(root: string): string[] {
  const files = catalogRdfFiles(root)
  const quads: Quad[] = []
  for (const file of files) {
    const format = file.endsWith('.nq') ? 'N-Quads' : 'Turtle'
    try {
      quads.push(
        ...new Parser({ format }).parse(readFileSync(file, 'utf8')),
      )
    } catch (error) {
      throw new Error(
        `could not parse ${relative(root, file)}: ${errorMessage(error)}`,
      )
    }
  }
  const qids = collectLocationQids(quads)
  if (qids.length === 0) {
    throw new Error(`no Wikidata location identifiers found under ${root}`)
  }
  return qids
}

async function sparql(query: string): Promise<SparqlBinding[]> {
  let lastError: unknown
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(WIKIDATA_SPARQL_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/sparql-results+json',
          'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8',
          'User-Agent': USER_AGENT,
        },
        body: new URLSearchParams({ query }).toString(),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
      if (response.status === 429 || response.status >= 500) {
        const retryAfter = Number(response.headers.get('retry-after') ?? '')
        const delay =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 60_000)
            : 2000 * attempt
        lastError = new Error(`Wikidata SPARQL: HTTP ${response.status}`)
        if (attempt < MAX_ATTEMPTS) {
          await sleep(delay)
          continue
        }
      }
      if (!response.ok) {
        throw new Error(
          `Wikidata SPARQL: HTTP ${response.status} ${response.statusText}: ${(await response.text()).slice(0, 300)}`,
        )
      }
      const result = (await response.json()) as SparqlResults
      return result.results?.bindings ?? []
    } catch (error) {
      lastError = error
      if (attempt < MAX_ATTEMPTS) {
        await sleep(2000 * attempt)
        continue
      }
    }
  }
  throw new Error(`Wikidata SPARQL failed: ${errorMessage(lastError)}`)
}

const chunks = <T>(items: readonly T[], size: number): T[][] => {
  const result: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size))
  }
  return result
}

async function fetchRawLocations(
  qids: readonly string[],
): Promise<Map<string, RawLocation>> {
  const raw = new Map<string, RawLocation>()
  for (const chunk of chunks(qids, QUERY_CHUNK_SIZE)) {
    const parsed = parseLocationBindings(await sparql(locationsQuery(chunk)))
    for (const [qid, location] of parsed) raw.set(qid, location)
  }
  return raw
}

async function fetchCountryMeta(
  countryQids: readonly string[],
): Promise<Map<string, CountryMeta>> {
  const meta = new Map<string, CountryMeta>()
  for (const chunk of chunks(countryQids, QUERY_CHUNK_SIZE)) {
    const parsed = parseCountryMetaBindings(await sparql(countryMetaQuery(chunk)))
    for (const [qid, entry] of parsed) meta.set(qid, entry)
  }
  return meta
}

export async function storeWikidataLocations(): Promise<WikidataStepResult> {
  if (hasStage('locations')) {
    return skippedStep('locations', 'locations.nq already exists')
  }
  try {
    const root = catalogDataDir()
    const qids = collectCatalogLocationQids(root)
    const raw = await fetchRawLocations(qids)

    const ambiguousCountries = new Set<string>()
    for (const location of raw.values()) {
      const candidates = countryCandidates(location.qid, location.countries)
      if (candidates.length > 1) {
        for (const candidate of candidates) ambiguousCountries.add(candidate.countryQid)
      }
    }
    const meta = ambiguousCountries.size
      ? await fetchCountryMeta([...ambiguousCountries].sort())
      : new Map<string, CountryMeta>()

    const locations = finalizeWikidataLocations(qids, raw, meta)
    const quads = buildLocationQuads(locations)
    const file = await writeStage('locations', quads)
    return {
      step: 'locations',
      skipped: false,
      stored: quads.length,
      detail: `${qids.length} Wikidata identifiers, ${locations.filter((location) => location.country).length} country labels`,
      file,
    }
  } catch (error) {
    failStage('locations', error)
    throw error
  }
}
