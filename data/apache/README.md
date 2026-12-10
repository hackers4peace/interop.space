# Apache data

Catalog plan for the **Apache Software Foundation (ASF)**: projects, PMCs,
podlings, people, specifications and implementation claims.

**Status: overlay created; dump implemented and run through Dagger.**
`data/apache/overlay.json` is the reviewed semantic layer for the first ASF
dump (snapshot 2026-12-09: 3 project overrides, 18 specs, 25 `implements`
claims). The generated ASF feeds do
not say which projects are specifications, which projects implement them, or
where the implementation/conformance evidence is; the overlay supplies those
distinctions.

This directory holds the reviewed overlay and its documentation. The generated
stage files stay in `data/dump/apache/` (gitignored), like the W3C and IETF
dumps.

## Current scheme fit

The catalog already has the pieces we need; this import should reuse them
rather than introduce a parallel model.

### Subject policy

- **Projects, PMC/podling groups and people get `urn:uuid:` subjects**
  (UUIDv5 derived by the dump, not written by hand). A future `ex:Conformance`
  node would use the same policy.
- **Public URLs are properties**: `doap:homepage`, `doap:repository`,
  `ex:source`, `dcterms:source`, `ex:evidence`.
- **Specifications keep the public spec URL as their subject.** This is decided
  for v1. The existing W3C/IETF/Matrix/curated spec records use spec URLs, and
  citations, `doap:implements` targets and the UI join on that URL. Introducing
  UUID subjects for Apache specs would make Apache specs behave differently
  from every other spec in the catalog.

### Software

An official ASF project is a `doap:Project`:

```turtle
<urn:uuid:…> a doap:Project ;
  doap:name "Apache Jena" ;
  doap:description "…" ;
  doap:shortdesc "…" ;                    # only when a short form is useful
  doap:homepage <https://jena.apache.org/> ;
  doap:repository <https://github.com/apache/jena> ;
  doap:license "Apache-2.0" ;
  doap:programming-language "Java" ;
  doap:download-page <…> ;
  doap:bug-database <…> ;
  doap:mailing-list <…> ;
  ex:category "library" ;
  ex:sdo <https://www.apache.org/> ;      # official ASF projects only
  ex:siloId "urn:apache:project:jena" ;
  ex:source <https://projects.apache.org/project.html?jena> ;
  dcterms:source <https://projects.apache.org/json/projects/jena.json> .
```

Notes:

- `ex:sdo` is optional in the vocabulary but **present on every official ASF
  project**. Third-party software remains SDO-independent.
- `doap:maintainer` is not used for the PMC mailing list. The current UI
  renders maintainers as people. If the project → PMC relation is wanted, add
  `ex:pmc`/`ex:maintainedBy` and update the software page; do not point
  `doap:maintainer` at a group.
- Project subjects are stable UUIDs keyed by the ASF project id, not homepages
  or names. The feeds contain 998 projects without a homepage and six duplicate
  display names.
- Releases are intentionally skipped for now. `projects.json` has a `release[]`
  array and `releases.json` is a separate release map; see [Releases](#releases)
  below.

### Specifications

An ASF-published spec is an `ex:Specification` with the public spec URL as
subject:

```turtle
<https://parquet.apache.org/docs/file-format/> a ex:Specification ;
  ex:sdo <https://www.apache.org/> ;
  ex:name "Apache Parquet File Format" ;
  ex:shortname "parquet-format" ;
  ex:landingPage <https://parquet.apache.org/docs/file-format/> ;
  dcterms:publisher "Apache Parquet PMC" ;
  bibo:status "parquet-format 2.14.0" ;
  dcterms:source <https://github.com/apache/parquet-format> ;
  ex:source <https://parquet.apache.org/docs/file-format/> .
```

The overlay may also link the spec to the ASF project that owns it:

```turtle
<spec> ex:specProject <project> .
```

`ex:specification` still goes from the PMC/podling group to the spec, so the
existing specification page shows the publishing group.

### Software → specification

v1 emits only the binary relation:

```turtle
<project> doap:implements <spec> .
```

The overlay’s `implements` entries may carry `status`, `evidence` and `note` for
review, but the first dump does **not** emit those as RDF. They preserve the
conformance research for a later extension and keep the first dump compatible
with the current UI.

Today `data/software.ttl` only carries conformance distinctions in comments
(“conformant”, “not conformant”). They are not queryable RDF. A future
`ex:Conformance` qualified relation can carry status, conformance class and
evidence; do not add it until the overlay has been reviewed and the UI can show
it. `doap:implements` remains the binary shortcut.

An implementation remains `doap:implements` even when the overlay note says
“not conformant” or “partial”: the binary relation says it implements the spec,
not that it passes conformance.

### PMCs, podlings and people

Committees and podlings are `ex:Group` records:

```turtle
<urn:uuid:…> a ex:Group ;
  ex:sdo <https://www.apache.org/> ;
  ex:name "Apache Jena" ;
  ex:shortname "jena" ;
  ex:homepage <https://jena.apache.org/> ;
  ex:description "Java framework for building Semantic Web applications" ;
  ex:charter "The mission of Jena is …" ;
  ex:type "PMC" ;                          # "Podling PPMC" for podlings
  ex:state "active" ;                      # "current" for podlings
  ex:established "2012-04" ;
  ex:chair <person> ;
  ex:member <person>, … ;                  # PMC/PPMC roster
  ex:committer <person>, … ;               # all committers, optional
  ex:siloId "urn:apache:group:jena" ;
  ex:source <https://projects.apache.org/committee.html?jena> ;
  dcterms:source <https://projects.apache.org/json/foundation/committees.json> .
```

- `ex:member` is the PMC/Podling PPMC roster, matching the committee page.
- `ex:committer` is the larger `groups.json` roster; it lets us reconcile all
  9,162 people without showing 9,162 participants on a PMC page.
- Podlings get `ex:parent` pointing at the Incubator PMC group.
- `ex:chair` is the committee chair from `committees.json`.
- ASF membership (`people.json` `member: true`, 825 people) is not a group
  membership. Do not map it to `ex:member`; if useful, add a separate
  `ex:asfMember true` property later.
- `groups.json` contains administrative groups such as `incubator` and `attic`
  as well as project groups; `ex:committer` reflects the published groups.
- People are `ex:Person` records with `urn:uuid:` subjects, `ex:name`,
  `ex:siloId "urn:apache:person:<uid>"`, and optional GitHub/ORCID identifiers.
  The ASF committer page URL is a `url:` identifier, not the subject.

### ASF organization and SDO

The UI already has the Apache SDO config in `ui/src/data/sdos.json`. The RDF
side can add the organization record:

```turtle
<https://www.apache.org/> a ex:Organization ;
  ex:name "The Apache Software Foundation" ;
  ex:homepage <https://www.apache.org/> ;
  ex:logo "/logos/apache-software-foundation.svg" .
```

`ex:sdo <https://www.apache.org/>` is used on Apache groups, specs and official
software.

Because the software relation is also intended to work in the UI, the planned
UI change is:

- add `'software'` to `SDO_LISTINGS` in `ui/src/worker/catalog.ts`;
- pass the `?sdo=` value in `ui/src/routes/Software.tsx` via
  `createListingSearch('software', () => sdo())`;
- show the `SdoPanel` on the Software page like Specifications and Groups.

Without those three changes, `?sdo=` is ignored on `/software` and the relation
is data-only.

## Current overlay

`overlay.json` (snapshot **2026-12-09**):

| Section | Count | Contents |
| --- | --- | --- |
| `projects` | 3 | `parquet-format`, `jena`, `orc-format` overrides |
| `specs` | 18 | Ossie, Arrow Columnar, Parquet, ORC, GeoSPARQL, ShEx, and 12 W3C RDF 1.1 / SPARQL 1.1 / OWL 2 Recommendations |
| `implements` | 25 | Jena 16, Ossie 1, Arrow 6, Parquet 1, ORC 1 |

Notes:

- The W3C dump currently exposes only the RDF 1.2 / SPARQL 1.2 series. The
  overlay therefore carries the 12 RDF 1.1 / SPARQL 1.1 / OWL 2 Recommendations
  that Jena actually claims, with W3C metadata and no `group`/`specProject`.
- Jena’s review statuses: SPARQL 1.1 Query `conformant`; Update, Protocol and
  Graph Store `implements`; SHACL `implements` (SHACL Core + SPARQL
  Constraints); RDF syntaxes and RDF Concepts/RDFS `implements`; OWL 2
  `partial`; GeoSPARQL `conformant` (six classes); ShEx `partial`; JSON-LD 1.1
  `implements`.
- Omitted after review: Jena → SPARQL 1.1 Query Results JSON (only generic
  link-list evidence), `arrow-adbc` (no columnar-format support statement),
  `parquet-cpp` (no implementation-status evidence), and `parquet-format` as an
  implementation (it is the spec project).
- All overlay URLs returned 200 at crawl time. `orc.apache.org/specification/`
  has no single document version; the overlay records the `orc-format` release
  and the ORC v0/v1/v2 caveat in the note.

The standalone dry run and `devbox run dump:apache` (Dagger/Temporal, engine
`v0.21.12`) produced the same result:

| Stage | Quads | Detail |
| --- | --- | --- |
| `groups` | 3,094 | 215 PMCs, 23 podlings |
| `people` | 58,597 | 9,162 people, 238 groups, 6,090 member edges, 14,580 committer edges, 215 chairs |
| `specs` | 153 | 18 specs, 4 group/spec-project links |
| `software` | 7,348 | 441 active projects, 25 `doap:implements` edges |

`people.nq` also writes `people-report.json` with roster mismatches and skipped
group references. The current only committee/group roster mismatch is the known
stale `ofbiz` entry.

## Sources

These are generated feeds, not independent schemas. Use them as the
authoritative ASF snapshot and do not scrape the HTML listings for data that is
already in JSON.

### Public JSON

| Dataset | Use |
| --- | --- |
| [`projects.json`](https://projects.apache.org/json/foundation/projects.json) | Project metadata: name, description, homepage, repositories, language, category, status, releases, PMC |
| [`releases.json`](https://projects.apache.org/json/foundation/releases.json) | Release names → dates per project; kept for the future release stage |
| [`committees.json`](https://projects.apache.org/json/foundation/committees.json) | 215 PMCs: chair, roster, charter, homepage, established date, RDF source |
| [`people.json`](https://projects.apache.org/json/foundation/people.json) | 9,162 people: name, groups array, ASF `member` flag |
| [`groups.json`](https://projects.apache.org/json/foundation/groups.json) | 475 groups → UID lists; `foo` is committers, `foo-pmc` is the PMC |
| [`podlings.json`](https://projects.apache.org/json/foundation/podlings.json) | 23 current podlings: name, description, homepage, `podling: true`, `pmc: incubator` |
| [`repositories.json`](https://projects.apache.org/json/foundation/repositories.json) | 3,227 repository keys → GitBox/SVN URLs; fallback when `projects.json` has no repository |

`people_name.json` is redundant with `people.json` for our purposes; use
`people.json` so the `groups` and `member` fields travel together.

### Upstream pipeline

- Source repository:
  <https://github.com/apache/comdev-projects>
- Layout:
  <https://github.com/apache/comdev-projects/blob/trunk/STRUCTURE.txt>
- Nightly generators:
  <https://github.com/apache/comdev-projects/tree/trunk/scripts/cronjobs>
- Input data:
  <https://github.com/apache/comdev-projects/tree/trunk/data>
- Pipeline documentation:
  <https://projects.apache.org/about.html>

The about page records the authoritative sources:

- projects, descriptions, repositories, categories, languages and releases:
  the ASF release catalog / Apache Trusted Releases
- committees: Whimsy `committee-info.json` plus `data/committees/*.rdf`
- committers and groups: Whimsy public LDAP data
- podlings: the Incubator `podlings.xml`
- repositories: GitBox and ASF Subversion

### Snapshot counts

Current snapshot of the public feeds:

- 1,498 projects: 1,045 active, 451 retired, 2 without a status
- 1,460 projects with release arrays; 24,894 release entries
- 215 committees; 226 `-pmc` groups; 11 extra `-pmc` groups not in the
  committees feed
- 23 current podlings
- 9,162 people; 825 `member: true`; every person has a `groups` array
- 475 groups; 20,565 group membership edges
- 3,227 repository entries

Known data-quality limits:

- `committees.json` and `groups.json` rosters match except one stale `ofbiz`
  PMC entry; report it rather than silently choosing a side.
- `projects.json` has 611 active projects with only a name and releases and no
  description, homepage or repository. With releases skipped, the default
  project filter should skip those unless the overlay references them.
- `jena-fuseki` is marked retired in the project feed even though Jena Fuseki
  is documented as active. Do not create a separate active project without an
  overlay correction.
- Some repositories in `projects.json` are stale (`jena` still has
  `git://git.apache.org/jena.git`); use `repositories.json` or the overlay to
  correct them.
- The feeds contain six duplicate display names; project ids are unique and
  must drive the UUID.

## Overlay

Create **`data/apache/overlay.json`** before running the dump. The dump reads it
as the missing semantic layer; it must not invent specs or implementation
claims from names or descriptions.

The overlay is committed and reviewed like `data/publications.ttl`. It contains
no UUIDs: the dump derives them from stable keys.

### Schema

```json
{
  "snapshot": "2026-12-09",
  "projects": {
    "<project id>": {
      "homepage": "https://…",
      "repository": ["https://…"],
      "description": "…",
      "category": ["…"],
      "note": "why this override exists"
    }
  },
  "specs": [
    {
      "id": "parquet-file-format",
      "uri": "https://parquet.apache.org/docs/file-format/",
      "name": "Apache Parquet File Format",
      "shortname": "parquet-format",
      "sdo": "https://www.apache.org/",
      "group": "parquet",
      "specProject": "parquet-format",
      "landingPage": "https://parquet.apache.org/docs/file-format/",
      "editorDraft": "https://…",
      "publisher": "Apache Parquet PMC",
      "status": "parquet-format 2.14.0",
      "source": "https://github.com/apache/parquet-format",
      "note": "release version is not FileMetadata.version"
    }
  ],
  "implements": [
    {
      "project": "jena",
      "spec": "https://www.w3.org/TR/sparql11-query/",
      "status": "conformant",
      "conformanceClass": "SPARQL 1.1 Query",
      "evidence": "https://jena.apache.org/documentation/query/index.html",
      "date": "2026-12-09",
      "note": "Review metadata only; v1 emits doap:implements."
    }
  ]
}
```

Rules:

- `projects` keys must exist in `projects.json` (or be a podling id mapped from
  `incubator-<id>`). The overlay wins over harvested fields; log every override.
- `specs[].uri` is the spec subject and must be unique. `specs[].sdo` is
  required (`https://www.apache.org/`, `https://www.w3.org/` or
  `https://www.ogc.org/`). `group` must be a committee id or current podling
  id. `specProject` must be a project id.
- `implements[].project` must be in the included project set.
  `implements[].spec` must be a spec URI in `specs` or an existing catalog
  spec (W3C/IETF/curated). Report unknown targets; do not silently invent a
  target.
- Every `implements` entry needs an `evidence` URL and a short `note`. An entry
  without evidence is not ready for the overlay.
- `status` is review metadata for the future conformance extension, not RDF in
  v1. Use `implements` by default; use `conformant` only when the source says
  “compliant”, “conformant”, “implements all conformance classes”, etc.
- `conformanceClass` is optional review metadata, e.g. “SHACL Core” or
  “GeoSPARQL conformance class 1”. It is not RDF in v1.
- `specs[].status` is different: it is the published specification status and
  is emitted as `bibo:status`.
- Do not include an `implements` entry when the evidence is only a generic link
  to the spec or a name coincidence.

### Included specs — initial overlay candidates

These are starting points, not final claims. The AI crawl must verify the page,
record the exact evidence URL and choose a status.

**Ossie**

- Project: `incubator-ossie`
- Spec: `https://ossie.apache.org/spec/`
- Source/editor draft:
  `https://github.com/apache/ossie/blob/main/core-spec/spec.md`
- Version: `0.3.0.dev0`, marked DRAFT
- The `/spec/` page is currently a placeholder; keep it as `landingPage` and
  use the GitHub Markdown as `editorDraft`/`source`.
- The umbrella project includes the spec, SDK, validation and converters, so
  an `implements` entry for `incubator-ossie` is reasonable once the evidence
  is recorded.

**Arrow**

- Project: `arrow`
- Spec: `https://arrow.apache.org/docs/format/Columnar.html`
- The page says **Version: 1.5**; the docs header says Arrow `26.0.1`, which is
  the library documentation version, not the format version.
- Source: `https://github.com/apache/arrow`
- Start with the Columnar Format only. IPC, Flight, Flight SQL, ADBC and C Data
  Interface can be added as separate `specs` entries later.
- Candidate implementations: `arrow`, `arrow-rs`, `arrow-go`, `arrow-java`,
  `arrow-adbc`, `arrow-nanoarrow`, `arrow-swift`, …; only add `implements`
  entries whose docs explicitly support the format.

**Parquet**

- Spec project: `parquet-format` (active, name **Apache Parquet Format**)
- Spec: `https://parquet.apache.org/docs/file-format/`
- Source: `https://github.com/apache/parquet-format`
- Latest `parquet-format` release in the feed: `2.14.0`
- `parquet-format` is the format project; `parquet` and `parquet-cpp` are
  implementations. `parquet-mr` is retired in the feed.
- The `parquet-format` release version is **not** the `FileMetadata.version`
  field. Say `parquet-format 2.14.0` in the status or note, not “format version
  2.14.0”.
- `parquet-format` has no description/homepage/repository in `projects.json`;
  the overlay must supply them and force-include it.

**GeoSPARQL (OGC)**

- Spec: `https://www.ogc.org/standards/geosparql/`
- `ex:sdo <https://www.ogc.org/>` (`"sdo": "https://www.ogc.org/"`)
- Version 1.0 document: `https://docs.ogc.org/is/11-052r4/11-052r4/pdf`
- The OGC standard page is the landing page; the 1.0 document is the source for
  the version Jena implements.
- Add a `specs` entry, not an external/ignored target. The OGC SDO entry is now
  in `ui/src/data/sdos.json` with `/logos/ogc.png` (from
  `https://www.ogc.org/wp-content/uploads/2026/02/OGC-Logo-Blue.png`).

**ShEx (W3C Community Group)**

- Spec: `https://shex.io/shex-semantics/`
- `ex:sdo <https://www.w3.org/>` (`"sdo": "https://www.w3.org/"`)
- Publisher: `W3C Shape Expressions Community Group`
- Status: `Final Community Group Report 2.1`
- Source: `https://shexspec.github.io/spec/`
- Add a `specs` entry; the spec is a W3C Community Group report, so it reuses
  the existing W3C SDO.

**ORC (later)**

- `orc-format` is another spec project, and `https://orc.apache.org/specification/`
  is the specification page.
- Add it when the crawl covers it; do not auto-classify `*-format` projects.

**Arrow granularity**

- v1 uses one spec node for the Columnar Format.
- Re-evaluate after the first dump whether IPC, Flight, Flight SQL, ADBC and the
  C Data Interface need separate spec nodes. Do not block the first overlay on
  that decision.

## AI agent crawl brief

The agent’s job is to produce `data/apache/overlay.json`, not to modify the
catalog or run the dump.

### Inputs

1. ASF project and committee feeds:
   - `projects.json`
   - `committees.json`
   - `groups.json`
   - `people.json`
   - `podlings.json`
   - `repositories.json`
   - `releases.json` (read-only context; releases are not modeled yet)
2. The project and committee pages:
   - `https://projects.apache.org/project.html?<id>`
   - `https://projects.apache.org/committee.html?<id>`
3. The project’s own homepage, documentation, repository README and spec pages.
4. Existing catalog specs (`W3C`/`IETF`) to prefer canonical spec URLs instead
   of inventing duplicates.
5. The project’s conformance/implementation statements, if any. Prefer the
   project’s own documentation over third-party summaries.

### Steps

1. **Identify the entities.**
   - Project id from `projects.json`.
   - PMC id from `project.pmc`; for podlings, strip `incubator-` to get the
     podling group id.
   - Verify the committee/group rosters: `committees.json` roster should match
     `groups.json["<pmc>-pmc"]`; podling `groups.json[<podling>]` is the PPMC.
2. **Decide whether the project is a spec project, an implementation, or both.**
   - A spec project usually owns a format/spec document (`parquet-format`,
     `orc-format`).
   - A project can be both (`arrow`, `incubator-ossie`).
   - A `*-format` name is a candidate hint, not a decision.
3. **Find the canonical spec URL and metadata.**
   - Prefer a public rendered spec page over a repository blob.
   - Record `name`, `shortname`, `landingPage`, `editorDraft`, `publisher`,
     `status`, `source`.
   - Do not copy a library release number into the format version field.
4. **Find implementation and conformance statements.**
   - Search the project docs for “compliant”, “conformance”, “implements”,
     “supports”, “standard”, “specification”.
   - Record the exact evidence page.
   - Record a review `status` (`conformant`, `implements`, `partial`,
     `non-conformant` or `unknown`) and a short note; v1 emits only
     `doap:implements`, so status/evidence stay in the overlay.
   - Do not infer from a link to a spec or from the project name.
5. **Resolve spec targets against the catalog.**
   - Reuse existing W3C/IETF spec URIs.
   - Add OGC GeoSPARQL and W3C ShEx as reviewed `specs` entries; they are not
     ignored external targets.
   - Do not invent a spec URI or create a duplicate of an existing catalog spec.
6. **Add project overrides only when necessary.**
   - Missing homepage/repository for a spec project.
   - Stale repository (e.g. `jena`).
   - A spec project with no description.
7. **Validate and review.**
   - Every `project`/`group` id exists.
   - Every spec URI is unique and is either in `specs` or a known catalog spec.
   - Every `implements` entry has evidence and a note.
   - No person is linked by name only.
8. **Only then run the dump.**
   - The dump is not implemented yet; this README is the contract for it.

### Overlay review checklist

- [ ] No spec invented from a project name or description.
- [ ] No `conformant` status without an explicit source statement.
- [ ] Every `implements` entry has a specific evidence URL; v1 emits only
      `doap:implements`, so the evidence stays in the overlay.
- [ ] Spec URL is the public rendered document, not a raw repository URL,
      unless no rendered URL exists.
- [ ] Spec project and implementation project are distinct where the source
      makes that distinction.
- [ ] Project/group ids validated against the ASF feeds.
- [ ] Evidence URL is live and specific to the claim.
- [ ] Snapshot date recorded.

## Jena crawl brief

Jena is the first non-trivial implementation example. The ASF feeds already
give us the project and committee; the overlay must add the `doap:implements`
claims and the evidence notes. v1 does not emit `ex:Conformance` nodes.

### ASF facts

- Project id: `jena`
- Project: **Apache Jena**, active, `pmc: jena`
- Committee: **Apache Jena**, chair `andy` (Andy Seaborne), established
  `2012-04`
- Committee roster: 15 PMC members
- `groups.json` `jena-pmc`: 15; `groups.json` `jena`: 21 committers
- Project metadata: Java, library, homepage `https://jena.apache.org/`,
  description says it complies with relevant W3C RDF recommendations
- The `projects.json` repository is stale (`git://git.apache.org/jena.git`);
  `repositories.json["jena"]` is
  `https://gitbox.apache.org/repos/asf/jena.git`, and
  `https://github.com/apache/jena` is the GitHub mirror.
- `jena-fuseki` is marked retired in `projects.json` but is documented as
  active; do not create a second active project without an overlay correction.

### Candidate implements claims

The agent must verify each page and may change the review status. This table is
the crawl target list, not final RDF. v1 emits only `doap:implements`; the
status and evidence stay in the overlay for the future conformance extension.

| Candidate spec | Spec URI | Evidence page | Likely status |
| --- | --- | --- | --- |
| SPARQL 1.1 Query | `https://www.w3.org/TR/sparql11-query/` | `https://jena.apache.org/documentation/query/index.html` | `conformant` (homepage calls ARQ a SPARQL 1.1 compliant engine) |
| SPARQL 1.1 Update | `https://www.w3.org/TR/sparql11-update/` | `https://jena.apache.org/documentation/query/index.html` / `.../query/update.html` | `implements` (“ARQ supports the W3C standard SPARQL Update language”) |
| SPARQL 1.1 Protocol | `https://www.w3.org/TR/sparql11-protocol/` | `https://jena.apache.org/documentation/fuseki2/` | `implements` (Fuseki provides the SPARQL 1.1 protocols) |
| SPARQL 1.1 Graph Store HTTP Protocol | `https://www.w3.org/TR/sparql11-http-rdf-update/` | `https://jena.apache.org/documentation/fuseki2/` | `implements` |
| SPARQL 1.1 Query Results JSON | `https://www.w3.org/TR/sparql11-results-json/` | `https://jena.apache.org/documentation/query/index.html` | `implements` |
| SHACL | `https://www.w3.org/TR/shacl/` | `https://jena.apache.org/documentation/shacl/` | `implements`; classes “SHACL Core”, “SHACL SPARQL Constraints” |
| RDF 1.1 Turtle | `https://www.w3.org/TR/turtle/` | `https://jena.apache.org/documentation/io/` | `implements` |
| RDF 1.1 N-Triples | `https://www.w3.org/TR/n-triples/` | `https://jena.apache.org/documentation/io/` | `implements` |
| RDF 1.1 N-Quads | `https://www.w3.org/TR/n-quads/` | `https://jena.apache.org/documentation/io/` | `implements` |
| RDF 1.1 TriG | `https://www.w3.org/TR/trig/` | `https://jena.apache.org/documentation/io/` | `implements` |
| RDF 1.1 XML Syntax | `https://www.w3.org/TR/rdf-syntax-grammar/` | `https://jena.apache.org/documentation/io/` | `implements` |
| RDF 1.1 Concepts | `https://www.w3.org/TR/rdf11-concepts/` | `https://jena.apache.org/documentation/rdf/` | `implements` |
| RDF Schema 1.1 | `https://www.w3.org/TR/rdf-schema/` | `https://jena.apache.org/documentation/rdfs/` | `implements` |
| OWL 2 | `https://www.w3.org/TR/owl2-syntax/` | `https://jena.apache.org/documentation/ontology/` | `implements` or `partial`; verify the exact reasoner/profile claim |
| GeoSPARQL 1.0 | `https://www.ogc.org/standards/geosparql/` | `https://jena.apache.org/documentation/geosparql/` | `conformant`; six conformance classes; add as an OGC `ex:Specification` |
| ShEx | `https://shex.io/shex-semantics/` | `https://jena.apache.org/documentation/shex/` | `implements`; add as a W3C Community Group `ex:Specification` |

Jena also documents JSON-LD support in `documentation/io/`; verify whether the
claim is JSON-LD 1.1 (`https://www.w3.org/TR/json-ld11/`) before adding it.

### Jena project override

```json
"jena": {
  "repository": ["https://github.com/apache/jena"],
  "note": "projects.json has outdated git://git.apache.org/jena.git; repositories.json has gitbox and GitHub mirror"
}
```

## What to do first

1. **Review `data/apache/overlay.json`** against the checklist above, especially
   the `implements` evidence and the 12 added W3C 1.1 Recommendations.
2. **Run the ASF dump:**
   ```sh
   devbox run dump:apache
   ```
   This uses the Dagger module in `dagger.json` (engine `v0.21.12`) and the
   `apache` Temporal task queue. Keep the `dagger.json` module name
   `dcent-quest`; renaming it broke module function exposure in this setup.
   Stages: `groups → people → specs → software`; no `releases` stage.
3. **Merge the identity delta** after the people stage:
   ```sh
   STAGES_DIR=data/dump/apache devbox run identities:write
   ```
4. **Seed** normally; `data/dump/*/*.nq` is picked up automatically.

## Releases

Releases are deliberately skipped in v1. Documented for a later stage:

- `projects.json` carries `release[]` per project (name, revision, created).
- `releases.json` is a smaller project → `{release name: date}` map.
- Current snapshot: 1,460 projects with release arrays and 24,894 release
  entries; `releases.json` has 228 project keys.
- A future `releases` stage can emit `doap:Release`/`doap:Version` nodes with
  UUID subjects and `doap:created` dates. Do not block the first dump on it.

## Decisions

- UUID subjects for ASF projects, groups, people and future conformance nodes;
  public URLs are properties.
- Specifications keep the public spec URL as subject, matching W3C/IETF and the
  existing citation/`doap:implements` joins.
- Only `doap:implements` is emitted; `status`, `conformanceClass` and
  `evidence` stay in the overlay for a later `ex:Conformance` extension.
- Import all 9,162 committers; `ex:member` is the PMC/PPMC roster and
  `ex:committer` is the full committer roster.
- Add OGC GeoSPARQL and W3C ShEx as `ex:Specification` records.
- Add the OGC SDO to `ui/src/data/sdos.json` with `/logos/ogc.png`.
- Add `ex:sdo <https://www.apache.org/>` to official ASF software and wire the
  Software page to the SDO filter.
- One Arrow spec for the Columnar Format; re-evaluate IPC/Flight/etc. after the
  first dump.
- The 12 W3C RDF 1.1 / SPARQL 1.1 / OWL 2 Recommendations are reviewed specs in
  the Apache overlay because the W3C dump only carries the 1.2 series; they are
  not duplicates of current catalog specs.

No open questions for v1. `data/apache/overlay.json` is ready for review; the
next step is implementing the dump.
