# LinkML data

Catalog records for **LinkML** (<https://linkml.io/>), the Linked Data Modeling
Language, and its two public specifications. Curated only: there is no LinkML
workflow or dump, and the files are small enough to review as data.

Snapshot: **2026-12-10**.

## Files

| File | Contents |
| --- | --- |
| `organizations.ttl` | `<https://linkml.io/>` as an `ex:Organization`, also the `ex:sdo` identifier |
| `specs.ttl` | LinkML Specification and LinkML-Map as `ex:Specification` records |
| `events.ttl` | Virtual LinkML Symposium 2026 as an `ex:Event` |
| `software.ttl` | 18 ecosystem tools as `doap:Project` records |

All four files are in `STATIC_SEED_FILES` in `scripts/fuseki.ts`, so
`devbox run seed -- static` and `seed -- all` include them. They are also
listed as `LINKML_SEED_FILES`, so the named target seeds exactly this directory
(a directory path would select only `.nq` files):

```sh
devbox run seed -- linkml
```

Explicit files work too:

```sh
devbox run seed -- data/linkml/organizations.ttl data/linkml/specs.ttl data/linkml/events.ttl data/linkml/software.ttl
```

## Specifications

| Spec | Subject | Version at snapshot |
| --- | --- | --- |
| LinkML | <https://linkml.io/linkml-model/latest/docs/specification/> | linkml-model 1.12.0 (2026-10-08) |
| LinkML-Map | <https://linkml.io/linkml-map/> | linkml-map 0.6.2 (2026-12-04) |

- Spec subjects are the public renderings, matching the W3C / IETF / Apache
  policy: the versionless `latest` docs URL for LinkML, and the fragment-less
  single-page URL for LinkML-Map (the ecosystem pages link
  `https://linkml.io/linkml-map/#`).
- `bibo:status` prints the package release, not a separate version of the
  language; `dcterms:date` is that release's date. `dcterms:source` is the
  repository, `ex:source` the rendered page.
- `dcterms:publisher` is “LinkML”: the project publishes both documents and
  there is no separate standards body to name.
- The LinkML Specification preamble names Chris Mungall (Lawrence Berkeley
  National Laboratory) and Harold Solbrig (Johns Hopkins University) as
  authors. The LinkML-Map specification pages carry no author list; its
  `dcterms:creator` is Chris Mungall from the `linkml-map` package metadata.
  Chris Mungall links to his catalog person, Harold Solbrig stays a literal.
- LinkML is an open modeling framework rather than a formal standards body.
  The catalog treats its project site as the `ex:sdo`, as it does for the Solid
  Project and Local-First.

## Events

| Event | Dates (UTC) | Location |
| --- | --- | --- |
| Virtual LinkML Symposium 2026 | 2026-12-02 15:00 → 2026-12-03 19:00 | Online |

- Source: <https://linkml.io/linkml/get-involved/symposium-2026.html>
  (schedule and abstracts pages are linked from the file header).
- The page publishes exact times in UTC (15:00–19:00 on both days), so the
  record uses them instead of the calendar-day-boundary convention. Both
  afternoons are one event, as the page presents them as one symposium.
- Online events carry no `ex:atLocation`; `ex:location "Online"` matches the
  FediForum and SEMIC records. The Zoom link, the registration window (closed
  2026-12-01) and the YouTube recordings are described in the file header, not
  in RDF.
- `ex:sdo` and `ex:organizer` both point at `<https://linkml.io/>`, so the
  event page links to the LinkML organization and carries the LinkML SDO.
- The symposium ran before the snapshot date, so it is a recent past event
  (the catalog keeps those; see `data/matrix/events.ttl`).

## Software

The ecosystem page lists “Tools that build off or enhance LinkML”.
`software.ttl` has one `doap:Project` per linked tool (18):

| Tool | Link | `ex:sdo` |
| --- | --- | --- |
| DataHarmonizer | `Public-Health-Bioinformatics/DataHarmonizer` | — |
| Koza | `monarch-initiative/koza` | — |
| Schemasheets | `linkml/schemasheets` | LinkML |
| schema-automator | `linkml/schema-automator` | LinkML |
| linkml-owl | `linkml/linkml-owl` | LinkML |
| OntoGPT | `monarch-initiative/ontogpt` | — |
| Valve | `ontodev/valve.rs` | — |
| Nanobot | `ontodev/nanobot.rs` | — |
| valve2linkml | `tmprd/valve-linkml` | — |
| linkml-datalog | `linkml/linkml-datalog` | LinkML |
| linkml-transformer | `linkml/linkml-transformer` | LinkML |
| linkml-renderer | `linkml/linkml-renderer` | LinkML |
| plugin-link | `plugin-healthcare/plugin-link` | — |
| semdsl | `linkml/semantic-dsl` | LinkML |
| linkml-solr | `linkml/linkml-solr` | LinkML |
| sparqlfun | `linkml/sparqlfun` | LinkML |
| OAK | <https://incatools.github.io/ontology-access-kit/> | — |
| sssom-py | `mapping-commons/sssom-py` | — |

Rules:

- Every record declares `doap:implements` on the LinkML specification — the
  same binary shortcut used for the Ossie ecosystem in
  `data/apache/software.ttl`. The page says these tools “build off or enhance
  LinkML”; the relation does not claim conformance, and no record implements
  LinkML-Map.
- Tools published by the LinkML project itself (`github.com/linkml/…`) carry
  `ex:sdo <https://linkml.io/>`, the way official ASF projects carry the
  Apache SDO, so `/software?sdo=https://linkml.io/` lists the project's own
  tools. Third-party tools carry no `ex:sdo`: there is no vendor
  `ex:Organization` node to point at, and the catalog does not invent one.
- The docs' generator list (JSON Schema, ProtoBuf, GraphQL, OpenAPI, Ossie,
  JSON-LD, SHACL, OWL, YARRRML, …) is part of the `linkml` reference package,
  not separate software, so it is not imported. The `linkml` package itself
  would be the reference implementation; it is not a linked ecosystem tool, so
  it has no record yet.
- Links are the page's own links, classified as `doap:repository` (GitHub) or
  `doap:homepage` (OAK's docs site). All 18 returned 200 at the snapshot.
- Descriptions are the page's section sentences, lightly edited for grammar
  (the page calls DataHarmonizer a tool “being adapted to LinkML”).
- Subjects are UUIDv5 (URL namespace) of `linkml:software:<tool slug>`.

`ohi` in `data/apache/software.ttl` also declares the LinkML specification,
so the LinkML spec page lists it next to these 18 tools.

## UI

The SDO entry lives in `ui/src/data/sdos.json` (id `https://linkml.io/`, the
project website, `/logos/linkml.png`, four Focus chips), and
`ui/src/lib/sdos.ts` accepts `?sdo=linkml` as a legacy id. The logo is the
project's transparent PNG from
<https://linkml.io/uploads/linkml-logo_color.png>; no SVG version is published
(the site is WordPress and serves only `uploads/linkml-logo_color.png`).

### Short route ids

The spec route uses the last path segment, and three catalog specs now end in
`specification`: Apache ORC (`https://orc.apache.org/specification/`), Shape
Trees (`https://shapetrees.github.io/specification/`) and LinkML. The detail
lookup accepts the `?sdo=` scope, so the LinkML page is unambiguous as
`/specifications/specification?sdo=https://linkml.io/`. `SpecificationCard`
adds the spec's own `ex:sdo` to the link when no SDO is pinned, so the
unfiltered `/specifications` list opens the right record; a pinned SDO keeps
its page-level scope. Software chips already link with the spec SDO
(`withSdo(…, spec.sdo)`), so `ohi` points at the LinkML spec page even though
the short id is shared.

## Refreshing

1. Check the LinkML specification page and the LinkML-Map page.
2. Update `bibo:status` and `dcterms:date` from the newest releases in
   <https://github.com/linkml/linkml-model/releases> and
   <https://github.com/linkml/linkml-map/releases>.
3. Keep the subjects stable so the `doap:implements` links from software keep
   resolving; `seed` is insert-only, so changing a subject needs a wipe.
4. `devbox run seed -- data/linkml/specs.ttl`.
