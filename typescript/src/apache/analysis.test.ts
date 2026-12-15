import { describe, expect, test } from 'bun:test'
import type { Quad } from 'n3'
import {
  DOAP,
  EX,
  groupUri,
  githubUsernameFromUrls,
  projectUri,
  selectedProjects,
  buildGroupQuads,
  buildSpecQuads,
  buildSoftwareQuads,
  validateOverlayShape,
  type AsfCommittee,
  type AsfOverlay,
  type AsfProject,
} from './analysis.ts'

const objects = (quads: Quad[], predicate: string) =>
  quads
    .filter((entry) => entry.predicate.value === predicate)
    .map((entry) => entry.object.value)

const baseProject = (over: Partial<AsfProject> = {}): AsfProject => ({
  name: 'Apache Example',
  description: 'An example project',
  homepage: 'https://example.apache.org/',
  repository: ['https://github.com/apache/example'],
  license: 'https://www.apache.org/licenses/LICENSE-2.0.txt',
  'programming-language': ['Java'],
  category: ['library'],
  created: '2020-01-02',
  pmc: 'example',
  status: 'active',
  ...over,
})

const overlay = (over: Partial<AsfOverlay> = {}): AsfOverlay => ({
  snapshot: '2026-12-09',
  projects: {},
  specs: [
    {
      uri: 'https://example.apache.org/spec/',
      name: 'Example Specification',
      shortname: 'example',
      sdo: 'https://www.apache.org/',
      group: 'example',
      specProject: 'example',
      landingPage: 'https://example.apache.org/spec/',
      source: 'https://github.com/apache/example',
    },
  ],
  implements: [
    {
      project: 'example',
      spec: 'https://example.apache.org/spec/',
    },
  ],
  ...over,
})

describe('Apache ids', () => {
  test('uses stable UUIDv5 subjects for groups and projects', () => {
    expect(groupUri('jena')).toBe(
      'urn:uuid:eb65acd1-4f5e-551c-891c-a460ecb746a2',
    )
    expect(projectUri('incubator-ossie')).toBe(
      'urn:uuid:2f7244c2-d9fa-53b8-b7b0-a5e4ae5104ad',
    )
  })
})

describe('LDAP identity bridges', () => {
  test('reads only GitHub profile URLs', () => {
    expect(
      githubUsernameFromUrls([
        'https://github.com/acoburn',
        'https://github.com/apache/jena',
      ]),
    ).toBe('acoburn')
    expect(githubUsernameFromUrls(['https://github.com/orgs/apache'])).toBeUndefined()
    expect(githubUsernameFromUrls([])).toBeUndefined()
  })
})

describe('project selection', () => {
  test('keeps active metadata projects and overlay-referenced bare projects', () => {
    const projects: Record<string, AsfProject> = {
      rich: baseProject(),
      bare: baseProject({
        name: 'Apache Bare',
        description: undefined,
        homepage: undefined,
        repository: undefined,
      }),
      retired: baseProject({ status: 'retired' }),
      spec: baseProject({
        name: 'Apache Spec',
        description: undefined,
        homepage: undefined,
        repository: undefined,
      }),
    }
    const selected = selectedProjects(
      projects,
      overlay({
        specs: [
          {
            uri: 'https://example.apache.org/spec/',
            name: 'Example Specification',
            sdo: 'https://www.apache.org/',
            specProject: 'spec',
          },
        ],
        implements: [],
      }),
    )
    expect(selected.map((entry) => entry.id)).toEqual(['rich', 'spec'])
  })

  test('rejects an overlay reference to an unselected project', () => {
    expect(() =>
      selectedProjects(
        { rich: baseProject(), retired: baseProject({ status: 'retired' }) },
        overlay({
          implements: [
            { project: 'retired', spec: 'https://example.apache.org/spec/' },
          ],
        }),
      ),
    ).toThrow('not an included active project')
  })
})

describe('Apache RDF', () => {
  test('emits ASF software with SDO, license and implements edges', () => {
    const quads = buildSoftwareQuads(
      [{ id: 'example', project: baseProject() }],
      overlay(),
      {},
    )
    expect(objects(quads, `${DOAP}name`)).toEqual(['Apache Example'])
    expect(objects(quads, `${EX}sdo`)).toEqual(['https://www.apache.org/'])
    expect(objects(quads, `${DOAP}license`)).toEqual(['Apache-2.0'])
    expect(objects(quads, `${DOAP}implements`)).toEqual([
      'https://example.apache.org/spec/',
    ])
    expect(objects(quads, `${EX}siloId`)).toEqual([
      'urn:apache:project:example',
    ])
  })

  test('emits reviewed spec editors and authors', () => {
    const quads = buildSpecQuads(
      overlay({
        specs: [
          {
            uri: 'https://example.apache.org/spec/',
            name: 'Example Specification',
            sdo: 'https://www.apache.org/',
            editors: ['Editor One'],
            authors: ['Author One', 'Author Two'],
          },
        ],
        implements: [],
      }),
      new Set(['example']),
      new Set(['example']),
    )
    expect(objects(quads, 'http://purl.org/ontology/bibo/editor')).toEqual([
      'Editor One',
    ])
    expect(
      objects(quads, 'http://purl.org/dc/terms/creator'),
    ).toEqual(['Author One', 'Author Two'])
  })

  test('applies overlay project overrides', () => {
    const quads = buildSoftwareQuads(
      [
        {
          id: 'example',
          project: baseProject({ repository: undefined, homepage: undefined }),
          override: {
            homepage: 'https://overlay.example/',
            repository: ['https://github.com/apache/overlay'],
          },
        },
      ],
      overlay(),
      {},
    )
    expect(objects(quads, `${DOAP}homepage`)).toEqual([
      'https://overlay.example/',
    ])
    expect(objects(quads, `${DOAP}repository`)).toEqual([
      'https://github.com/apache/overlay',
    ])
  })

  test('links podlings to the Incubator group', () => {
    const committees: AsfCommittee[] = [
      { id: 'incubator', name: 'Apache Incubator', roster: {} },
    ]
    const quads = buildGroupQuads(committees, {
      ossie: {
        name: 'Apache Ossie (Incubating)',
        description: 'A specification effort',
        homepage: 'https://ossie.apache.org/',
        started: '2026-06',
      },
    })
    expect(objects(quads, `${EX}parent`)).toEqual([groupUri('incubator')])
    expect(objects(quads, `${EX}type`)).toContain('Podling PPMC')
  })
})

describe('overlay validation', () => {
  test('rejects duplicate spec URIs', () => {
    const candidate = overlay()
    candidate.specs = [
      candidate.specs![0]!,
      { ...candidate.specs![0]!, name: 'Duplicate' },
    ]
    expect(() => validateOverlayShape(candidate)).toThrow('duplicate')
  })

  test('rejects an unsupported SDO', () => {
    expect(() =>
      validateOverlayShape(
        overlay({
          specs: [
            {
              uri: 'https://example.org/spec',
              name: 'Example',
              sdo: 'https://example.org/',
            },
          ],
        }),
      ),
    ).toThrow('unsupported sdo')
  })
})
