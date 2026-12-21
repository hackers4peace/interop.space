// Pure Wikidata location helpers: discover Wikidata entity identifiers in the
// RDF catalog, shape the SPARQL queries, select the current country and build
// the RDF properties the UI reads (ex:name, ex:region, coordinates).
import { DataFactory } from 'n3'
import type { Quad } from 'n3'
import {
  WIKIDATA_ENTITY_PREFIX,
  WIKIDATA_PAGE_PREFIX,
} from './stages.ts'

const { literal, namedNode, quad } = DataFactory

export const EX = 'http://example.org#'
export const RDF_TYPE = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type'
export const XSD = 'http://www.w3.org/2001/XMLSchema#'

export const LOCATION_CLASS = `${EX}Location`
export const LOCATION = `${EX}location`
export const AT_LOCATION = `${EX}atLocation`
export const NAME = `${EX}name`
export const REGION = `${EX}region`
export const LATITUDE = `${EX}latitude`
export const LONGITUDE = `${EX}longitude`
export const SOURCE = `${EX}source`

/** Wikidata statement ranks that matter for current-country selection. */
export const HISTORICAL_COUNTRY = 'Q3024240'
export const COUNTRY_CLASS = 'Q6256'
export const SOVEREIGN_STATE_CLASS = 'Q3624078'

const WIKIDATA_ENTITY_IRI = /^https?:\/\/www\.wikidata\.org\/entity\/(Q\d+)$/
const QID = /^Q\d+$/

export interface SparqlValue {
  type?: string
  value: string
  'xml:lang'?: string
}

export type SparqlBinding = Record<string, SparqlValue | undefined>

export interface SparqlResults {
  results?: {
    bindings: SparqlBinding[]
  }
}

export interface CountryStatement {
  countryQid: string
  countryLabel: string
  rank?: string
  end?: string
}

export interface ParentStatement {
  countryQid: string
  rank?: string
  end?: string
}

export interface RawLocation {
  qid: string
  label?: string
  coord?: string
  countries: CountryStatement[]
}

export interface CountryMeta {
  types: string[]
  parents: ParentStatement[]
}

export interface WikidataLocation {
  qid: string
  label: string
  country?: {
    qid: string
    label: string
  }
  latitude?: number
  longitude?: number
}

export const qidFromWikidataIri = (iri: string): string | undefined =>
  WIKIDATA_ENTITY_IRI.exec(iri)?.[1]

export function wikidataEntityIri(qid: string): string {
  if (!QID.test(qid)) {
    throw new Error(`invalid Wikidata entity id "${qid}"`)
  }
  return `${WIKIDATA_ENTITY_PREFIX}${qid}`
}

/** Numeric QID order so stage files are deterministic (Q64 before Q100). */
export const compareQids = (a: string, b: string) =>
  Number(a.slice(1)) - Number(b.slice(1))

/**
 * Every Wikidata entity IRI used as a location identifier in the catalog:
 * objects of ex:location / ex:atLocation and Wikidata subjects typed
 * ex:Location.
 */
export function collectLocationQids(quads: readonly Quad[]): string[] {
  const qids = new Set<string>()
  for (const entry of quads) {
    if (
      (entry.predicate.value === LOCATION ||
        entry.predicate.value === AT_LOCATION) &&
      entry.object.termType === 'NamedNode'
    ) {
      const objectQid = qidFromWikidataIri(entry.object.value)
      if (!objectQid) {
        throw new Error(
          `location identifier must be a Wikidata entity IRI: ${entry.object.value}`,
        )
      }
      qids.add(objectQid)
    }
    if (
      entry.predicate.value === RDF_TYPE &&
      entry.object.value === LOCATION_CLASS
    ) {
      if (entry.subject.termType !== 'NamedNode') {
        throw new Error('ex:Location subject must be a Wikidata entity IRI')
      }
      const subjectQid = qidFromWikidataIri(entry.subject.value)
      if (!subjectQid) {
        throw new Error(
          `location identifier must be a Wikidata entity IRI: ${entry.subject.value}`,
        )
      }
      qids.add(subjectQid)
    }
  }
  return [...qids].sort(compareQids)
}

export function locationsQuery(qids: readonly string[]): string {
  if (qids.length === 0) {
    throw new Error('locationsQuery requires at least one Wikidata entity id')
  }
  const values = qids.map((qid) => `wd:${qid}`).join(' ')
  return `SELECT ?item ?itemLabel ?coord ?country ?countryLabel ?rank ?end WHERE {
  VALUES ?item { ${values} }
  ?item rdfs:label ?itemLabel . FILTER(LANG(?itemLabel)="en")
  OPTIONAL { ?item wdt:P625 ?coord }
  OPTIONAL {
    ?item p:P17 ?st .
    ?st ps:P17 ?country .
    OPTIONAL { ?st wikibase:rank ?rank }
    OPTIONAL { ?st pq:P582 ?end }
    ?country rdfs:label ?countryLabel . FILTER(LANG(?countryLabel)="en")
  }
}`
}

export function countryMetaQuery(countryQids: readonly string[]): string {
  if (countryQids.length === 0) {
    throw new Error('countryMetaQuery requires at least one Wikidata entity id')
  }
  const values = countryQids.map((qid) => `wd:${qid}`).join(' ')
  return `SELECT ?country ?type ?parent ?rank ?end WHERE {
  VALUES ?country { ${values} }
  OPTIONAL { ?country wdt:P31 ?type }
  OPTIONAL {
    ?country p:P17 ?st .
    ?st ps:P17 ?parent .
    OPTIONAL { ?st wikibase:rank ?rank }
    OPTIONAL { ?st pq:P582 ?end }
  }
}`
}

const normalizedRank = (value: string | undefined) =>
  value?.split('#').pop()

function addUniqueStatement<T extends { countryQid: string; rank?: string; end?: string }>(
  list: T[],
  statement: T,
): void {
  const duplicate = list.some(
    (item) =>
      item.countryQid === statement.countryQid &&
      item.rank === statement.rank &&
      item.end === statement.end &&
      ('countryLabel' in item
        ? (item as { countryLabel?: string }).countryLabel ===
          (statement as { countryLabel?: string }).countryLabel
        : true),
  )
  if (!duplicate) list.push(statement)
}

/** Group the flat SPARQL result rows by Wikidata item. */
export function parseLocationBindings(
  bindings: readonly SparqlBinding[],
): Map<string, RawLocation> {
  const locations = new Map<string, RawLocation>()
  for (const binding of bindings) {
    const item = binding.item?.value
    const qid = item ? qidFromWikidataIri(item) : undefined
    if (!qid) continue
    let location = locations.get(qid)
    if (!location) {
      location = { qid, countries: [] }
      locations.set(qid, location)
    }
    const label = binding.itemLabel?.value
    if (label && !location.label) location.label = label
    const coord = binding.coord?.value
    if (coord && !location.coord) location.coord = coord
    const country = binding.country?.value
    const countryQid = country ? qidFromWikidataIri(country) : undefined
    const countryLabel = binding.countryLabel?.value
    if (countryQid && countryLabel) {
      addUniqueStatement(location.countries, {
        countryQid,
        countryLabel,
        rank: normalizedRank(binding.rank?.value),
        end: binding.end?.value,
      })
    }
  }
  return locations
}

export function parseCountryMetaBindings(
  bindings: readonly SparqlBinding[],
): Map<string, CountryMeta> {
  const result = new Map<string, CountryMeta>()
  for (const binding of bindings) {
    const country = binding.country?.value
    const qid = country ? qidFromWikidataIri(country) : undefined
    if (!qid) continue
    let meta = result.get(qid)
    if (!meta) {
      meta = { types: [], parents: [] }
      result.set(qid, meta)
    }
    const type = binding.type?.value
    const typeQid = type ? qidFromWikidataIri(type) : undefined
    if (typeQid && !meta.types.includes(typeQid)) meta.types.push(typeQid)
    const parent = binding.parent?.value
    const parentQid = parent ? qidFromWikidataIri(parent) : undefined
    if (parentQid) {
      addUniqueStatement(meta.parents, {
        countryQid: parentQid,
        rank: normalizedRank(binding.rank?.value),
        end: binding.end?.value,
      })
    }
  }
  return result
}

/**
 * Current country statements: exclude deprecated/ended statements and the
 * item itself, then honour preferred rank when Wikidata publishes one.
 */
export function countryCandidates(
  itemQid: string,
  statements: readonly CountryStatement[],
): CountryStatement[] {
  const byCountry = new Map<string, CountryStatement>()
  for (const statement of statements) {
    if (statement.countryQid === itemQid) continue
    if (statement.rank === 'DeprecatedRank') continue
    if (statement.end) continue
    const existing = byCountry.get(statement.countryQid)
    if (!existing || statement.rank === 'PreferredRank') {
      byCountry.set(statement.countryQid, statement)
    }
  }
  const candidates = [...byCountry.values()]
  const preferred = candidates.filter(
    (statement) => statement.rank === 'PreferredRank',
  )
  return preferred.length > 0 ? preferred : candidates
}

function currentParentQids(countryQid: string, meta: CountryMeta): Set<string> {
  const byCountry = new Map<string, ParentStatement>()
  for (const parent of meta.parents) {
    if (parent.countryQid === countryQid) continue
    if (parent.rank === 'DeprecatedRank') continue
    if (parent.end) continue
    const existing = byCountry.get(parent.countryQid)
    if (!existing || parent.rank === 'PreferredRank') {
      byCountry.set(parent.countryQid, parent)
    }
  }
  const candidates = [...byCountry.values()]
  const preferred = candidates.filter(
    (parent) => parent.rank === 'PreferredRank',
  )
  return new Set((preferred.length > 0 ? preferred : candidates).map((p) => p.countryQid))
}

/**
 * Pick the current country for a location. Most items have a single current
 * P17. Historical countries without end dates (for example Konbaung dynasty
 * on Bangkok) are filtered by their type; dependent territories that also
 * list the sovereign state (Grand Cayman -> Cayman Islands / United Kingdom)
 * resolve to the territory by its own current P17.
 */
export function selectCountry(
  itemQid: string,
  statements: readonly CountryStatement[],
  metaByCountry: ReadonlyMap<string, CountryMeta> = new Map(),
): { qid: string; label: string } | undefined {
  let candidates = countryCandidates(itemQid, statements)
  if (candidates.length === 0) return undefined
  if (candidates.length > 1) {
    const nonHistorical = candidates.filter(
      (candidate) =>
        !metaByCountry
          .get(candidate.countryQid)
          ?.types.includes(HISTORICAL_COUNTRY),
    )
    if (nonHistorical.length > 0) candidates = nonHistorical
  }
  if (candidates.length > 1) {
    const children = candidates.filter((candidate) => {
      const meta = metaByCountry.get(candidate.countryQid)
      if (!meta) return false
      const parents = currentParentQids(candidate.countryQid, meta)
      return candidates.some(
        (other) =>
          other.countryQid !== candidate.countryQid &&
          parents.has(other.countryQid),
      )
    })
    if (children.length > 0) candidates = children
  }
  if (candidates.length > 1) {
    const countries = candidates.filter((candidate) => {
      const types = metaByCountry.get(candidate.countryQid)?.types ?? []
      return (
        types.includes(COUNTRY_CLASS) ||
        types.includes(SOVEREIGN_STATE_CLASS)
      )
    })
    if (countries.length > 0) candidates = countries
  }
  if (candidates.length !== 1) {
    throw new Error(
      `ambiguous Wikidata country for ${itemQid}: ${candidates
        .map((candidate) => `${candidate.countryQid} (${candidate.countryLabel})`)
        .join(', ')}`,
    )
  }
  const selected = candidates[0]!
  return { qid: selected.countryQid, label: selected.countryLabel }
}

export function parsePoint(
  value: string | undefined,
): { latitude: number; longitude: number } | undefined {
  if (!value) return undefined
  const match = /^Point\(\s*([-+0-9.eE]+)\s+([-+0-9.eE]+)\s*\)$/.exec(value)
  if (!match) {
    throw new Error(`unsupported Wikidata coordinate "${value}"`)
  }
  const longitude = Number(match[1])
  const latitude = Number(match[2])
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error(`invalid Wikidata coordinate "${value}"`)
  }
  return { latitude, longitude }
}

export function finalizeWikidataLocations(
  qids: readonly string[],
  rawByQid: ReadonlyMap<string, RawLocation>,
  metaByCountry: ReadonlyMap<string, CountryMeta> = new Map(),
): WikidataLocation[] {
  return [...qids].sort(compareQids).map((qid) => {
    const raw = rawByQid.get(qid)
    if (!raw?.label) {
      throw new Error(`Wikidata entity ${qid} has no English label`)
    }
    const country = selectCountry(qid, raw.countries, metaByCountry)
    const point = parsePoint(raw.coord)
    return {
      qid,
      label: raw.label,
      ...(country ? { country } : {}),
      ...(point ? point : {}),
    }
  })
}

const decimalLiteral = (value: number): string => {
  const plain = String(value)
  if (!/[eE]/.test(plain)) return plain
  return value
    .toFixed(12)
    .replace(/0+$/, '')
    .replace(/\.$/, '')
}

/** RDF properties read by the UI: type, English label, country label, coords. */
export function buildLocationQuads(
  locations: readonly WikidataLocation[],
): Quad[] {
  const quads: Quad[] = []
  for (const location of [...locations].sort((a, b) => compareQids(a.qid, b.qid))) {
    const node = namedNode(wikidataEntityIri(location.qid))
    quads.push(
      quad(node, namedNode(RDF_TYPE), namedNode(LOCATION_CLASS)),
      quad(node, namedNode(NAME), literal(location.label)),
    )
    if (location.country) {
      quads.push(
        quad(node, namedNode(REGION), literal(location.country.label)),
      )
    }
    if (
      location.latitude !== undefined &&
      location.longitude !== undefined
    ) {
      quads.push(
        quad(
          node,
          namedNode(LATITUDE),
          literal(decimalLiteral(location.latitude), namedNode(`${XSD}decimal`)),
        ),
        quad(
          node,
          namedNode(LONGITUDE),
          literal(
            decimalLiteral(location.longitude),
            namedNode(`${XSD}decimal`),
          ),
        ),
      )
    }
    quads.push(
      quad(
        node,
        namedNode(SOURCE),
        namedNode(`${WIKIDATA_PAGE_PREFIX}${location.qid}`),
      ),
    )
  }
  return quads
}
