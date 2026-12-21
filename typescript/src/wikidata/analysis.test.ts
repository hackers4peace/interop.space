import { describe, expect, test } from 'bun:test'
import { Parser } from 'n3'
import {
  AT_LOCATION,
  EX,
  LOCATION,
  LOCATION_CLASS,
  NAME,
  REGION,
  RDF_TYPE,
  SOURCE,
  buildLocationQuads,
  collectLocationQids,
  countryMetaQuery,
  finalizeWikidataLocations,
  locationsQuery,
  parseCountryMetaBindings,
  parseLocationBindings,
  parsePoint,
  selectCountry,
  wikidataEntityIri,
  type CountryMeta,
  type CountryStatement,
  type RawLocation,
} from './analysis.ts'

const objects = (quads: ReturnType<typeof buildLocationQuads>, predicate: string) =>
  quads
    .filter((entry) => entry.predicate.value === predicate)
    .map((entry) => entry.object.value)

describe('collectLocationQids', () => {
  test('finds Wikidata identifiers in location references and Location types', () => {
    const quads = new Parser().parse(`
      @prefix ex: <http://example.org#> .
      <urn:uuid:group-1> ex:location <https://www.wikidata.org/entity/Q64> .
      <urn:uuid:event-1> ex:atLocation <https://www.wikidata.org/entity/Q239> .
      <https://www.wikidata.org/entity/Q84> a ex:Location .
    `)
    expect(collectLocationQids(quads)).toEqual(['Q64', 'Q84', 'Q239'])
  })

  test('accepts http and https entity IRIs and rejects other location identifiers', () => {
    expect(
      collectLocationQids(
        new Parser().parse(`
          @prefix ex: <http://example.org#> .
          <urn:uuid:group-1> ex:location <http://www.wikidata.org/entity/Q90> .
        `),
      ),
    ).toEqual(['Q90'])
    expect(() =>
      collectLocationQids(
        new Parser().parse(`
          @prefix ex: <http://example.org#> .
          <urn:uuid:group-1> ex:location <urn:uuid:not-wikidata> .
        `),
      ),
    ).toThrow('location identifier must be a Wikidata entity IRI')
    expect(() =>
      collectLocationQids(
        new Parser().parse(`
          @prefix ex: <http://example.org#> .
          <urn:uuid:place> a ex:Location .
        `),
      ),
    ).toThrow('location identifier must be a Wikidata entity IRI')
  })
})

describe('SPARQL queries and bindings', () => {
  test('locationsQuery asks for English labels, coordinates and country statements', () => {
    const query = locationsQuery(['Q64', 'Q84'])
    expect(query).toContain('VALUES ?item { wd:Q64 wd:Q84 }')
    expect(query).toContain('?item rdfs:label ?itemLabel')
    expect(query).toContain('LANG(?itemLabel)="en"')
    expect(query).toContain('wdt:P625')
    expect(query).toContain('p:P17')
    expect(query).toContain('pq:P582')
  })

  test('countryMetaQuery reads types and parent countries', () => {
    const query = countryMetaQuery(['Q5785'])
    expect(query).toContain('VALUES ?country { wd:Q5785 }')
    expect(query).toContain('wdt:P31')
    expect(query).toContain('p:P17')
  })

  test('builds location records with all four country statement fields', () => {
    const raw = parseLocationBindings([
      {
        item: { value: 'http://www.wikidata.org/entity/Q64' },
        itemLabel: { value: 'Berlin' },
        coord: { value: 'Point(13.383333333 52.516666666)' },
        country: { value: 'http://www.wikidata.org/entity/Q183' },
        countryLabel: { value: 'Germany' },
        rank: { value: 'http://wikiba.se/ontology#PreferredRank' },
        end: { value: '1945-05-08T00:00:00Z' },
      },
    ])
    expect(raw.get('Q64')).toEqual({
      qid: 'Q64',
      label: 'Berlin',
      coord: 'Point(13.383333333 52.516666666)',
      countries: [
        {
          countryQid: 'Q183',
          countryLabel: 'Germany',
          rank: 'PreferredRank',
          end: '1945-05-08T00:00:00Z',
        },
      ],
    })
  })

  test('parses country metadata types and parents', () => {
    const meta = parseCountryMetaBindings([
      {
        country: { value: 'http://www.wikidata.org/entity/Q5785' },
        type: { value: 'http://www.wikidata.org/entity/Q174193' },
        parent: { value: 'http://www.wikidata.org/entity/Q145' },
        rank: { value: 'http://wikiba.se/ontology#NormalRank' },
      },
    ])
    expect(meta.get('Q5785')).toEqual({
      types: ['Q174193'],
      parents: [{ countryQid: 'Q145', rank: 'NormalRank', end: undefined }],
    })
  })
})

describe('selectCountry', () => {
  const statement = (
    countryQid: string,
    countryLabel: string,
    extra: Partial<CountryStatement> = {},
  ): CountryStatement => ({ countryQid, countryLabel, ...extra })

  test('prefers preferred rank over historical statements without an end', () => {
    expect(
      selectCountry('Q1524', [
        statement('Q41', 'Greece', { rank: 'PreferredRank' }),
        statement('Q17765809', 'Third Hellenic Republic', { rank: 'NormalRank' }),
      ]),
    ).toEqual({ qid: 'Q41', label: 'Greece' })
  })

  test('ignores deprecated and ended statements', () => {
    expect(
      selectCountry('Q64', [
        statement('Q183', 'Germany', { rank: 'DeprecatedRank' }),
        statement('Q7318', 'Nazi Germany', {
          rank: 'NormalRank',
          end: '1945-05-08T00:00:00Z',
        }),
        statement('Q183', 'Germany', { rank: 'NormalRank' }),
      ]),
    ).toEqual({ qid: 'Q183', label: 'Germany' })
  })

  test('filters historical countries by their type', () => {
    const meta = new Map<string, CountryMeta>([
      ['Q869', { types: ['Q6256'], parents: [] }],
      ['Q1062422', { types: ['Q3024240'], parents: [] }],
    ])
    expect(
      selectCountry(
        'Q1861',
        [
          statement('Q869', 'Thailand'),
          statement('Q1062422', 'Konbaung dynasty'),
        ],
        meta,
      ),
    ).toEqual({ qid: 'Q869', label: 'Thailand' })
  })

  test('resolves dependent territories to the territory over the sovereign state', () => {
    const meta = new Map<string, CountryMeta>([
      [
        'Q145',
        { types: ['Q6256'], parents: [{ countryQid: 'Q145', rank: 'NormalRank' }] },
      ],
      [
        'Q5785',
        { types: ['Q174193'], parents: [{ countryQid: 'Q145', rank: 'NormalRank' }] },
      ],
    ])
    expect(
      selectCountry(
        'Q737765',
        [statement('Q145', 'United Kingdom'), statement('Q5785', 'Cayman Islands')],
        meta,
      ),
    ).toEqual({ qid: 'Q5785', label: 'Cayman Islands' })
  })

  test('ambiguous countries fail instead of guessing', () => {
    expect(() =>
      selectCountry('Q1', [
        statement('Q2', 'Alpha'),
        statement('Q3', 'Beta'),
      ]),
    ).toThrow('ambiguous Wikidata country for Q1')
  })
})

describe('parsePoint and finalizeWikidataLocations', () => {
  test('reads WKT Point longitude/latitude in the right order', () => {
    expect(parsePoint('Point(13.383333333 52.516666666)')).toEqual({
      longitude: 13.383333333,
      latitude: 52.516666666,
    })
    expect(parsePoint(undefined)).toBeUndefined()
    expect(() => parsePoint('not a point')).toThrow('unsupported Wikidata coordinate')
  })

  test('requires an English label for every requested identifier', () => {
    const raw = new Map<string, RawLocation>([
      ['Q64', { qid: 'Q64', label: 'Berlin', countries: [] }],
    ])
    expect(() => finalizeWikidataLocations(['Q64', 'Q84'], raw)).toThrow(
      'Wikidata entity Q84 has no English label',
    )
  })

  test('builds location records with country and optional coordinates', () => {
    const raw = new Map<string, RawLocation>([
      [
        'Q64',
        {
          qid: 'Q64',
          label: 'Berlin',
          coord: 'Point(13.383333333 52.516666666)',
          countries: [
            {
              countryQid: 'Q183',
              countryLabel: 'Germany',
              rank: 'PreferredRank',
            },
          ],
        },
      ],
      [
        'Q2003162',
        {
          qid: 'Q2003162',
          label: 'InfoPark',
          countries: [],
        },
      ],
    ])
    expect(finalizeWikidataLocations(['Q2003162', 'Q64'], raw)).toEqual([
      {
        qid: 'Q64',
        label: 'Berlin',
        country: { qid: 'Q183', label: 'Germany' },
        latitude: 52.516666666,
        longitude: 13.383333333,
      },
      {
        qid: 'Q2003162',
        label: 'InfoPark',
      },
    ])
  })
})

describe('buildLocationQuads', () => {
  test('emits the UI properties and Wikidata page as source', () => {
    const quads = buildLocationQuads([
      {
        qid: 'Q64',
        label: 'Berlin',
        country: { qid: 'Q183', label: 'Germany' },
        latitude: 52.516666666,
        longitude: 13.383333333,
      },
      { qid: 'Q2003162', label: 'InfoPark' },
    ])
    expect(objects(quads, RDF_TYPE)).toEqual([
      LOCATION_CLASS,
      LOCATION_CLASS,
    ])
    expect(objects(quads, NAME)).toEqual(['Berlin', 'InfoPark'])
    expect(objects(quads, REGION)).toEqual(['Germany'])
    expect(objects(quads, SOURCE)).toEqual([
      'https://www.wikidata.org/wiki/Q64',
      'https://www.wikidata.org/wiki/Q2003162',
    ])
    expect(
      quads.every(
        (entry) =>
          entry.subject.termType === 'NamedNode' &&
          entry.subject.value.startsWith('https://www.wikidata.org/entity/Q'),
      ),
    ).toBe(true)
    expect(
      quads.some(
        (entry) =>
          entry.predicate.value === `${EX}latitude` &&
          entry.object.value === '52.516666666',
      ),
    ).toBe(true)
  })

  test('uses a stable wikidata entity IRI helper', () => {
    expect(wikidataEntityIri('Q64')).toBe(
      'https://www.wikidata.org/entity/Q64',
    )
    expect(() => wikidataEntityIri('64')).toThrow('invalid Wikidata entity id')
  })

  test('recognises both location reference predicates', () => {
    expect([LOCATION, AT_LOCATION]).toEqual([
      'http://example.org#location',
      'http://example.org#atLocation',
    ])
  })
})
