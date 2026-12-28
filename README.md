# interop.space

W3C / IETF / Specref / FediDB / FEP / software catalogs crawled by Temporal workflows
(TypeScript and .NET workers) into an Apache Fuseki dataset, plus a Solid UI that
queries it over SPARQL.

## Requirements

- [devbox](https://www.jetify.com/devbox) — provides `bun`, `dagger`,
  `dotnet`, `xh`, `grpcurl` and the local Apache Jena Fuseki
- Docker — the Dagger engine runs in a container
- SSH access to the Fuseki VPS (`root@5.75.154.192`) for production `seed` / `wipe`

## devbox scripts

Run from the repository root with `devbox run <script>`:

| Script | Description |
| --- | --- |
| `up` | Starts Temporal, both workers and the Temporal UI on :8080 |
| `dump` | Runs the W3C staged crawl (alias for `dump:w3c`) |
| `dump:w3c` | Runs W3C stages; writes `data/dump/w3c/*.nq` and per-stage logs |
| `dump:ietf` | Runs IETF stages; writes `data/dump/ietf/*.nq` and per-stage logs |
| `dump:apache` | Runs ASF stages; reads `data/apache/overlay.json` and writes `data/dump/apache/*.nq` |
| `dump:w3c-references` | Crawls rendered W3C specs and records every reference URL (`data/dump/w3c/references.json`); resumable |
| `dump:ietf-references` | Same for RFCs via `datatracker.ietf.org/doc/html` (`data/dump/ietf/references.json`); ~25 min, resumable |
| `dump:cross` | Links both reference files into `data/dump/cross/refs.nq` + `cross-report.json`; no network |
| `dump:fedidb` | Downloads the weekly FediDB exports and FEP data into `data/fedidb/*.nq` |
| `dump:localfirst` | Imports the Local-First Conf page and the landscape software into `data/localfirst/*.nq` |
| `dump:wikidata` | Harvests English labels, current country labels and coordinates from Wikidata for every Wikidata location identifier in the catalog (`data/dump/wikidata/locations.nq`) |
| `stages` | Checks completed stage files and prints any stage logs |
| `identities` | Dry-runs the merge of `data/dump/<sdo>/identities.json` into `data/identities.json` and reports collisions (`STAGES_DIR` selects the SDO, default W3C) |
| `identities:write` | Same merge, writing `data/identities.json` |
| `identities:remap` | Applies `DUPLICATE_W3C_IDS` to `data/identities.json` (dry run adds `--pair=<dup>=<canonical>`) |
| `identities:verify` | Checks identity-map and stage-graph invariants |
| `identities:duplicates` | Lists same-name W3C account pairs with api.w3.org evidence |
| `seed` | Loads `data/dump/*/*.nq`, `data/fedidb/*.nq`, `data/localfirst/*.nq` + `data/**/*.ttl`, or only the given files/groups; defaults to development |
| `seed:publications` | Seeds `data/publications.ttl` plus its Solid specification records; pass `-- production` for the VPS |
| `wipe` | Clears every graph; defaults to development |
| `fuseki:dev` | Starts the local development Fuseki on `127.0.0.1:3031` with TDB2 data in `tmp/fuseki-dev/`; subcommands `stop`, `status`, `run`, `restart` |
| `tunnel` | Keeps `127.0.0.1:3030` forwarded to the VPS Fuseki (production only) |
| `generate` | Regenerates TypeScript, UI and C# types from `schema/*.json` |
| `build` | `generate` + builds `dotnet/Worker/Worker.csproj` |

`seed` and `wipe` default to the **local development** Fuseki. Start it in
another terminal first:

```sh
devbox run fuseki:dev
```

The local TDB2 database lives in `tmp/fuseki-dev/catalog`, so it survives
restarts. Pass production explicitly:

```sh
devbox run seed -- production
devbox run wipe -- production
```

`seed` also takes targets after the environment, so a single file or a stage
group can be seeded without touching the rest:

```sh
devbox run seed -- production w3c          # only data/dump/w3c/*.nq
devbox run seed -- fedidb                  # only data/fedidb/*.nq
devbox run seed -- localfirst              # only data/localfirst/*.nq
devbox run seed -- wikidata                # only data/dump/wikidata/locations.nq
devbox run seed -- linkml                  # only the curated data/linkml/*.ttl
devbox run seed -- eudi                    # only the curated data/eudi/*.ttl
devbox run seed -- apache                  # curated data/apache/*.ttl + Apache dump + Wikidata locations when dumped
devbox run seed -- publications            # data/publications.ttl + data/solid
devbox run seed -- ietf data/nlnet.ttl     # a stage group plus one curated file
devbox run seed -- data/nlnet.ttl          # one file, local development Fuseki
devbox run seed -- static                  # every curated data/**/*.ttl
devbox run seed -- static wikidata         # curated files + Wikidata location descriptions
```

The targets are `all` (default), `static`, `fedidb`, `localfirst`, `wikidata`,
`linkml`, `eudi`, `apache`, `publications`, a stage group under `data/dump/`
(`w3c`, `ietf`, `cross`, …), or a `.ttl`/`.nq` file or directory path. `apache` keeps
its stage-group meaning and adds the curated `data/apache` files and, when
dumped, `data/dump/wikidata/locations.nq` (Wikidata labels for its locations).
`all` includes the generated exports and the curated files. `seed` only
inserts, so a selective run leaves the other graphs alone; `wipe` still clears
everything.

### Curated files vs generated stage dumps

A one-time manual scrape goes to a committed `.ttl` file; a workflow dump goes
to a gitignored `.nq` stage file. Nothing in the graph marks the difference.

| | Curated (one-time scrape) | Workflow dump |
| --- | --- | --- |
| File | `data/**/*.ttl` (`data/events.ttl`, `data/apache/events.ttl`, …) | `data/dump/<sdo>/*.nq`, `data/fedidb/`, `data/localfirst/` |
| Git | committed and reviewed | gitignored stage output |
| Producer | a person or an agent following the directory README | Temporal workflow, `devbox run dump:<sdo>` |
| Seed target | `static` | a stage group (`w3c`, `apache`, `fedidb`, …) |
| Resume | n/a | `.nq` = done, `<stage>.log` = failed, a rerun skips done stages |
| Provenance | file header (sources + snapshot) and the directory README | per-record `ex:source`/`dcterms:source` from the upstream feed, plus per-stage `*-report.json` and `identities.json` |

Everything is inserted into the default graph, so SPARQL cannot tell the two
apart: there is no named graph per source and no `prov:` triple. Read the repo
layout, the `seed` target and the per-record source properties instead.

Devbox passes everything after `--` as positional parameters to the script
file, not to the command inside it. Scripts that take arguments therefore end
with `"$@"` in `devbox.json` (e.g. `bun run scripts/fuseki.ts seed "$@"`);
without it `devbox run seed -- production` silently seeds development. The
same applies to `identities:remap -- --pair=…`.

The local development Fuseki is writable without credentials and listens on
`127.0.0.1` only. Production writes use the SSH tunnel and the existing writer
credentials.

`dump:w3c` (or another generated source such as `dump:fedidb`,
`dump:localfirst` or `dump:wikidata`) must run before `seed` on a fresh
checkout. The stage files
live under `data/dump/` (gitignored) and are the resume seed:

```
data/dump/w3c/
  groups.nq
  people.nq
  specs.nq
  spec-people.nq
  citations.nq
  identities.json   # identity entries touched by this crawl (merge below)
```

The `specs` stage unions the specifications delivered by each group with the
global `GET /specifications` list, so retired and historical W3C specs (for
example `sparql11-query` and `rdf-schema`) are catalogued with their latest
version editors and Specref authors. The global list carries no group links;
the per-group crawl still supplies `ex:specification` edges.

A stage writes its `.nq` only after every fetch and store write succeeded. A
failure writes `<stage>.log` instead, and the next run retries that stage. To
rerun a completed stage, delete its `.nq` file.

## FediDB exports

`dump:fedidb` downloads the weekly datasets advertised on
<https://fedidb.com/datasets> and the Fediverse Enhancement Proposals from
<https://codeberg.org/fediverse/fep>. For FediDB it reads
<https://api.fedidb.org/v1.1/datasets>, downloads the latest NDJSON file for
each dataset and verifies its SHA-256. The FEP stage downloads the repository
archive once and reads `index.json` plus each FEP Markdown document from it.
Everything is written as stage files under `data/fedidb/`:

```
data/fedidb/
  datasets.nq            # FediDB catalog, periods, checksums, CC BY 4.0
  fep.nq                 # 154 FEPs, summaries + implementations, CC0
  software.nq            # doap:Project + ex:Software network totals
  server-domains.nq      # every listed server domain
  servers.nq             # servers with software/version/usage/location
  open-servers.nq        # subset with open registrations
  software-versions.nq   # server/account counts per version
  countries.nq           # country aggregates per software
  feature-questions.nq   # feature matrix questions + canonical FEP links
  feature-support.nq     # per-software feature answers
  manifest.json          # source period + checksum per dataset
```

A rerun skips datasets whose checksum is already in `manifest.json`, so the
regular weekly command only downloads new exports. The FediDB data is CC BY
4.0; the generated `datasets.nq` carries the attribution. FEPs use the
persistent `https://w3id.org/fep/<slug>` identifiers; `fep.nq` carries title,
status, authors, dates, related FEPs, summaries and implementation nodes, and
FediDB's feature questions link to the same identifiers. FEP data is CC0.
FediDB's software dataset has no protocol/conformance column and includes
bridges, relays, bots and plugins; the import does not infer ActivityPub
implementation from membership (explicit `doap:implements` claims remain in
the curated `data/software.ttl`).

`seed` includes this directory in `all`, and `devbox run seed -- fedidb` seeds
only these files. See `data/fedidb/README.md` for the RDF mapping.

## Wikidata locations

Locations use **Wikidata entity IRIs** as identifiers everywhere in the
catalog (`https://www.wikidata.org/entity/Q64` for Berlin, for example).
Curated event, organization and local-group records reference those IRIs with
`ex:atLocation` / `ex:location`; there are no per-file `ex:Location` UUID
nodes and shared cities collapse to the same identifier.

`dump:wikidata` runs the `wikidata` Temporal workflow. The activity scans the
curated `data/**/*.ttl` files and small generated exports such as
`data/localfirst/*.nq`, collects every Wikidata entity IRI used as a location
identifier, queries Wikidata Query Service in batches, and writes:

```
data/dump/wikidata/
  locations.nq   # ex:Location + ex:name (English label) + ex:region (current
                 # country label) + ex:latitude / ex:longitude (P625) + source
```

Those are the properties the UI reads on location cards and pages. A missing
English label fails the stage instead of publishing an incomplete node; current
countries are selected from the P17 statements (preferred rank first, historical
end dates and historical-country types ignored, dependent territories resolved
over their sovereign state). The stage file is skipped when already present;
delete `data/dump/wikidata/locations.nq` to refresh it.

Locations in `data/localfirst/` are semi-manual for now: the city/country pair
from the conference page is resolved through `LOCATION_URIS` in
`typescript/src/localfirst/stages.ts` (currently Berlin → Q64), with no location
harvesting workflow. Its label, country and coordinates still come from
`dump:wikidata`. Seed the dump with `devbox run seed -- wikidata` (or
`seed -- all`; `seed -- static` alone only seeds the curated references).

## Gaia-X data

`data/gaia-x/` holds the Gaia-X organization, its public member directory
(organizations and events linked to Wikidata location entities), and the
upcoming events from the Gaia-X calendar. The files are curated from public
endpoints; `data/gaia-x/README.md` records the sources, the snapshot date and
the RDF mapping. They are part of `seed -- static` and `seed -- all`.

## Eclipse data

`data/eclipse/` adds the **Eclipse Dataspace Working Group**
(`https://dataspace.eclipse.org/`), the **Dataspace Protocol 2025-1**
(`https://eclipse-dataspace-protocol-base.github.io/DataspaceProtocol/`), the
**International Data Spaces Association (IDSA)** and the **Data Spaces
Symposium 2027**. The Eclipse Foundation organization itself is not duplicated:
the existing Gaia-X member record `<https://eclipse.org/>` is reused as the
`ex:sdo`, and the Eclipse entry in `ui/src/data/sdos.json` supplies the catalog
name, website and logo. See `data/eclipse/README.md` for sources and the RDF
mapping. The files are part of `seed -- static` and `seed -- all`.

## Interoperable Europe data

`data/semic/` holds the Interoperable Europe SDO, its SEMIC Support Centre and
OSOR sub-bodies, and the 2026 SEMIC/OSOR events linked to Wikidata city
entities. The directory is named after SEMIC, the first collection added; it
covers both sub-bodies. See `data/semic/README.md` for sources, event dates
and the RDF mapping. The files are part of `seed -- static` and `seed -- all`.

## EU Digital Identity Wallet data

`data/eudi/` holds a semi-manual snapshot of the **EU Digital Identity
Wallet (EUDI)** programme: the Architecture and Reference Framework (ARF
v3.0.0), the 14 European Commission technical specifications (TS01–TS14), the
13 EWC EUDI Wallet RFCs with their cross-references and JSON schema links, the
EWC ITB conformance tables for 18 implementer offerings, the 42 repositories
of the Reference Implementation, the European institutions and Large Scale
Pilot consortia, and the 35 GitHub contributors listed as ARF authors. The
EDICG and the EWC RFC group are `ex:Group` records linking their
specifications. Unlike the W3C and IETF dumps, this is a curated snapshot: the
Commission pages, EWC RFC repository and GitHub metadata were reviewed by
hand, with sources and counts documented in `data/eudi/README.md`.

The EUDI home page
(<https://ec.europa.eu/digital-building-blocks/sites/spaces/EUDIGITALIDENTITYWALLET/pages/694487738/EU+Digital+Identity+Wallet+Home>)
is the `ex:sdo` and organization identifier. The SDO card in
`ui/src/data/sdos.json` uses the display name **EU Digital Identity Wallet
(EUDI)** and `ui/public/logos/eudi.svg`; `?sdo=eudi` is accepted as a legacy
id. The files are part of `seed -- static` and `seed -- all`, or seed just this
directory with:

```sh
devbox run seed -- eudi
```

See `data/eudi/README.md` for the specification versions, repository list,
identity matches and refresh steps.

## LinkML data

`data/linkml/` adds **LinkML** (<https://linkml.io/>) as a standards body plus
its two public specifications: the **LinkML Specification**
(<https://linkml.io/linkml-model/latest/docs/specification/>, linkml-model
1.12.0) and **LinkML-Map** (<https://linkml.io/linkml-map/>, linkml-map 0.6.2).
The files are curated — there is no LinkML dump — and seeded with
`seed -- static`; the SDO entry and logo are in `ui/src/data/sdos.json` and
`ui/public/logos/linkml.png`. The directory also carries the **Virtual LinkML
Symposium 2026** (2–3 December, online, 15:00–19:00 UTC) and the 18 ecosystem
tools from <https://linkml.io/linkml/ecosystem.html> (`software.ttl`); the nine
published by the LinkML project itself carry `ex:sdo <https://linkml.io/>`, so
`/software?sdo=https://linkml.io/` lists them. `ohi` in
`data/apache/software.ttl` declares `doap:implements` on the LinkML spec (not
LinkML-Map). See `data/linkml/README.md` for sources, versions and refresh
steps.

## Matrix data

`data/matrix/` holds Matrix.org Foundation, the Matrix Specification, the
servers/clients/SDKs from the ecosystem directories, the 2026 conference (in
Malmö, Wikidata Q2211), and the managed-hosting providers as deployments. See
`data/matrix/README.md` for sources, counts and the deployment mapping. The
files are part of `seed -- static` and `seed -- all`; the Deployments view
combines these `ex:Server` records with the FediDB server exports.

## Solid data

`data/solid/` adds the **Solid Project** SDO. Its URL
`https://solidproject.org/` is the `ex:sdo` of the Solid Community Group's 26
Technical Reports from <https://solidproject.org/TR/>. The Solid Community
Group is a common group with W3C: the generated W3C dump supplies the group and
its members, and `data/solid/groups.ttl` only adds the solid `ex:sdo` value and
the specification links, so the same group appears under both SDO scopes. The
specs are not in the W3C API; editors are linked to the existing W3C person
identities whenever a match exists. See `data/solid/README.md` for the spec
list and the W3C identity matches.

The Solid Symposium 2027 event in `data/events.ttl` uses
`ex:sdo <https://solidproject.org/>`. The files are part of `seed -- static`
and `seed -- all`.

## Publications

`data/publications.ttl` holds publications that cite catalog records. The first
entry is the SDS 2026 paper *DCAT-based Data Discovery in Solid-based
Dataspaces* (`https://drive.google.com/file/d/1-PfRwyZwbStpAq5HCWVeoIHdYInHtMMk`).
It links its authors to catalog people (five W3C accounts plus Tobias Meisen's
ORCID record), cites fourteen W3C and Solid Community Group specifications
plus the Eclipse Dataspace Protocol, and references the paper's reference
implementation.

The publication page shows its authors plus the specifications and software it
references. Every cited specification page shows the publication in a
**Referenced by publications** section, next to the existing specification
citation backlinks. The citation predicate is `dcterms:references`, so the
same file can hold papers, reports and other documents without new predicates.

The W3C crawl fetches both the per-group specifications and the global
`/specifications` list, so current and historical W3C Recommendations (DCAT 3,
Architecture of the World Wide Web, SHACL, LDP, RDF Schema, SKOS) come from the
dump. WebID is an older W3C Incubator report that predates the API set and is
added in the same file. The living Solid Community Group documents live in
`data/solid/specs.ttl`; the publication cites their canonical TR URLs
(`/TR/protocol`, `/TR/oidc`, `/TR/wac`, `/TR/acp`). The file is part of
`seed -- static` and `seed -- all`; seed the publication data together with its
Solid specification records in either environment with:

```sh
devbox run seed:publications
devbox run seed:publications -- production
```

`publications` is also a normal seed target (`devbox run seed -- production
publications`) and the source can be seeded as a single file (`devbox run seed
-- data/publications.ttl`) when the catalog already contains the Solid specs.

## Local-First data

`dump:localfirst` runs the `localfirst` Temporal workflow against the next
Local-First Conf page and the local-first landscape. It writes the
organization, the event and the landscape software as stage files under
`data/localfirst/`:

```
data/localfirst/
  organizations.nq   # Local-First umbrella organization
  events.nq          # Local-First Conf (next edition), linked to Berlin Q64
  software.nq        # doap:Project records from the landscape
```

The conference city is mapped to its Wikidata entity IRI semi-manually in
`typescript/src/localfirst/stages.ts`; the workflow no longer harvests or
writes a location record. The landscape stage reads `repos.ts` for the
technology list and then one generated `data.json` per technology, so it
follows the same snapshot the landscape site displays. A missing snapshot file
fails the stage instead of publishing a partial list. `seed` includes this
directory in `all`, and `devbox run seed -- localfirst` seeds only these files
(use `seed -- wikidata localfirst` for the location labels). See
`data/localfirst/README.md` for sources, the RDF mapping and refresh steps.

## Apache data

`dump:apache` runs the ASF staged import on its own `apache` Temporal task
queue. It reads the reviewed overlay in `data/apache/overlay.json` and writes
`data/dump/apache/groups.nq`, `people.nq`, `specs.nq` and `software.nq`.

The Dagger module name in `dagger.json` is `dcent-quest`; keep it when changing
the engine version. Renaming the module broke function exposure with the
generated TypeScript bindings. The engine is pinned to `v0.21.12` in both
`dagger.json` and `_EXPERIMENTAL_DAGGER_RUNNER_HOST`.

At the current snapshot it emits 238 groups (215 PMCs + 23 podlings), 9,162
committers with PMC/PPMC and committer edges, 18 specifications, and 441 active
projects with `ex:sdo <https://www.apache.org/>` plus curated
`doap:implements` claims. Releases are not imported yet; see
`data/apache/README.md` for the overlay contract, Jena conformance evidence and
the release follow-up.

`data/apache/events.ttl` is separate from the dump: the three Community Over
Code 2026 events are a **one-time manual scrape** of
<https://communityovercode.apache.org/events/> (snapshot 2026-12-10, no
upcoming events at the time), committed like the other curated `.ttl` files and
seeded with `seed -- static`. The ASF calendar is a static HTML site that
changes a few times a year, so it gets no workflow stage; the three event
cities are Wikidata entity IRIs (Sydney Q3130, Glasgow Q4093, Beijing Q956)
whose labels come from `dump:wikidata`.

`data/apache/software.ttl` is the second curated file: 28 third-party software
records from the Ossie ecosystem page
(<https://ossie.apache.org/ecosystem/>). They are not ASF projects, so they
carry no `ex:sdo`; each one `doap:implements <https://ossie.apache.org/spec/>`,
which is what lists them as implementations on the Ossie specification page.
`ohi` additionally implements LinkML, OWL 2, RDFS 1.1 and SHACL, so it also
appears on those specification pages.

See `data/apache/README.md` for the selection rules of both files, the URI
keys, the refresh steps and how curated files differ from stage dumps.

Merge the Apache identity delta after the people stage:

```sh
STAGES_DIR=data/dump/apache devbox run identities:write
```

## IETF crawl

`dump:ietf` runs the same stage-file model against the IETF Datatracker, on its
own Temporal task queue (`ietf`). It writes no SPARQL: the stage files are the
product, so a rerun that deleted a `.nq` simply recomputes it.

```
data/dump/ietf/
  areas.nq          # 17 areas, typed ex:Group + ex:Area
  series.nq         # 367 BCP/STD/FYI subseries + 450 member RFCs
  groups.nq         # 1,315 groups (every state, sdo/nomcom excluded), ex:parent
  specs.nq          # 9,854 RFCs, group links, subseries, obsoletes/updates
  spec-people.nq    # authors/editors (person IRIs only) + Specref metadata
  citations.nq      # normative/informative references between RFCs
  citations-report.json   # per-RFC counts + out-of-catalog targets
  authors-report.json     # the 1,255 RFCs without person-linked authors
  identities.json         # pending person identities (merge below)
```

Stage order matters only for the directory it reads back: `areas` → `series` →
`groups` → `specs` → `spec-people` → `citations`. Each stage skips when its file
exists and leaves `<stage>.log` on failure, exactly like W3C.

Notes worth knowing:

- **Authors are never literals.** 1,255 RFCs (mostly pre-1990) have authorship
  only as names in the RFC index, so they get no author edges at all;
  `authors-report.json` lists them for a semi-manual resolution pass.
- **Subseries fan out**: a citation to BCP 14 produces edges to the series node
  *and* to RFC 2119 / RFC 8174.
- **Merge the pending identities** before cross-SDO people joins can happen:

  ```sh
  STAGES_DIR=data/dump/ietf devbox run identities        # dry run
  STAGES_DIR=data/dump/ietf devbox run identities:write   # apply
  ```

- Datatracker paging needs `order_by=id`; without it a 64k-row sweep silently
  loses a third of its rows. This is built into `fetchIetfList`.

## Cross-SDO references

`dump:w3c-references` and `dump:ietf-references` crawl the rendered documents and
record every reference URL the documents point at (they are separate from the
citation stages because they are slow and resumable). `dump:cross` then joins
both files through the catalog:

```sh
devbox run dump:w3c              # catalog
devbox run dump:ietf             # catalog
devbox run dump:w3c-references   # ~5 min, W3C answers 429 above ~2 req/s
devbox run dump:ietf-references  # ~25 min, 9.8k RFC renderings
devbox run dump:cross            # ~3 s, no network
```

```
data/dump/w3c/references.json      # 12,110 URLs
data/dump/ietf/references.json     # 30,262 URLs
data/dump/cross/refs.nq            # 2,011 ex:normativeRef/ex:informativeRef edges
data/dump/cross/cross-report.json  # per-direction counts, unmatched targets
```

Both crawls keep a `references.jsonl` checkpoint in their stage directory: an
interrupted run resumes, and a rerun only retries the documents that failed
(429s are retried with backoff; `REFERENCES_RATE_LIMIT` and
`REFERENCES_CONCURRENCY` override the defaults).

Limits, both recorded in `cross-report.json`: only 1,370 of 9,854 RFCs have
structured reference sections (XML-derived renderings), so IETF→W3C is sparse
(60 edges); and `w3.org/TR/xml` is not in the W3C catalog, so 38 references to
it stay unmatched.

`seed` picks `data/dump/*/*.nq` up automatically, so `cross` needs no extra
step:

```sh
devbox run seed -- production
```

## NLnet funding

`data/nlnet.ttl` records NLnet Foundation grants for ActivityPub work. The
NLnet project page is the grant id (`ex:Funding`), `ex:funder` points at
`https://nlnet.nl/` and `ex:recipient` at the software record in
`data/software.ttl`; `ex:fund`, `ex:startDate` and `ex:endDate` qualify the
grant. That is the qualified-relation pattern
(<https://patterns.dataincubator.org/book/qualified-relation.html>), so a
project funded several times keeps one `ex:Funding` per grant. The binary
shortcut `<https://nlnet.nl/> ex:funds <software>` is stated once per
funder/software pair, for consumers that do not want to traverse the relation
node.

The software side is a `doap:Project` with
`doap:implements <https://www.w3.org/TR/activitypub/>`. The canonical
ActivityPub Recommendation record is curated in `data/specs.ttl` (the W3C API
now carries the `activitypub10`/`activitypub11` series shortlinks), so the UI
joins the two.

The UI reads the relation in both directions: a software page has a Funding
section grouped by funder, and the funder's organization page
(`/orgs/nlnet.nl`) has a Funds section grouped by funded software. Each grant
links to its NLnet project page; grants have no catalog detail pages. NLnet is
an `ex:Organization`, not an SDO.

The grants were collected from <https://nlnet.nl/project/> with the page's own
ActivityPub keyword filter. Four results have no single codebase to point at
(community stewardship, trust and safety services, the ForgeFed protocol, and a
not-yet-summarised Solid/ActivityPub bridge); they are listed at the end of the
file instead of getting an invented recipient.

The funding file only holds the grants, so seed it together with the software
records it points at (`devbox run seed -- static`, or
`devbox run seed -- data/software.ttl data/nlnet.ttl`). Seeding
`data/nlnet.ttl` alone leaves `ex:recipient` pointing at records that are not
in the dataset yet.

## Identities

`data/identities.json` is the committed identity map for people and
organizations. It is the only durable copy: `data/dump/` is gitignored, so a
fresh checkout that re-crawls before merging assigns new `urn:uuid:`s and the
`people.nq` / `spec-people.nq` subjects change.

The `urn:uuid:` is the **local identity** and stays the node subject, because
it is the only key that can join a W3C account with a GitHub account or an IETF
person. Silo ids are provenance, stored both as `ex:siloId` literals and as
identity-map identifiers, and since the identity rework they are URNs:

| silo | literal / identifier |
| --- | --- |
| W3C person | `urn:w3c:person:<id>` |
| W3C group | `urn:w3c:group:<id>` |
| W3C affiliation (organization) | `urn:w3c:affiliation:<id>` |
| Apache person | `urn:apache:person:<uid>` |
| Apache group / project | `urn:apache:group:<id>` / `urn:apache:project:<id>` |
| GitHub account | `github:<numeric>` / `github-user:<login>` |

Creators of the edges keep using the local identity, so membership is
`<group> ex:member <urn:uuid:…>` in `people.nq` and authorship is
`<spec> bibo:editor <urn:uuid:…>` / `dcterms:creator <urn:uuid:…>` in
`spec-people.nq` — those edges are untouched by a silo-id migration. Readers
accept the pre-migration `w3c:<id>` spelling so a crawl resumed from an old dump
still resolves; writers only emit the URN form. The one-off rewrite lives in
git history (commit that introduced `silo-ids.ts`), not in `scripts/`: if a
`data/dump/` predates it, delete the affected stage files and re-crawl rather
than keeping a migration tool around.

Each dump writes the entries it touched to `data/dump/<sdo>/identities.json`;
some of those are copies of committed entries (same `urn:uuid:`), the rest are
new. Merge them by `urn:uuid:`, never by appending, for whichever SDO you just
dumped:

```sh
devbox run identities                       # W3C dry run: counts, collisions, review
devbox run identities:write                 # W3C: rewrite data/identities.json
STAGES_DIR=data/dump/ietf devbox run identities        # IETF dry run
STAGES_DIR=data/dump/ietf devbox run identities:write  # IETF: apply
STAGES_DIR=data/dump/apache devbox run identities        # Apache dry run
STAGES_DIR=data/dump/apache devbox run identities:write  # Apache: apply
```

The merge keeps committed order, appends new entries sorted by `id`, unions
identifiers of shared `urn:uuid:`s, and refuses to write if one external
identifier would belong to two `urn:uuid:`s (the `assertUnique` rule in
`typescript/src/w3c-api/identity.ts`). It never merges different `urn:uuid:`s
that merely share a name: `data/dump/w3c/identities-report.json` lists those
same-name groups for manual review. After a merge the stage file only holds
the next delta: the worker writes an entry only when it is new or learned a new
identifier, and removes the file when nothing is pending.

### One person with two W3C accounts

`DUPLICATE_W3C_IDS` in `typescript/src/w3c-api/person-ids.ts` maps a duplicate
W3C account to the maintained one. Only pairs whose account data on
api.w3.org agrees belong there (same given/family name plus shared
affiliation, or the same city and country division) — a matching display name
is not enough. `devbox run identities:duplicates` prints the candidate queue
grouped by that evidence and caches the api.w3.org responses under
`data/dump/w3c/duplicate-review/`.

Adding a pair only affects future crawls, so the entries that already exist
must be collapsed too:

```sh
devbox run identities:remap -- --pair=47171=106988   # try a pair first
devbox run identities:remap -- --write --prune-stage # then apply
devbox run identities:verify                         # invariants
```

The script keeps the canonical entry, moves every identifier (including the
duplicate `w3c:` id) onto it, drops the other entry, and lists the files that
embed the dropped `urn:uuid:`. Only two stage files ever do: `people.nq` and
`spec-people.nq` — `groups.nq`, `specs.nq` and `citations.nq` hold no person
subjects. `--patch-stage` rewrites the dropped uuid in those two files so the
dataset stays consistent, but that is a stopgap: the stages must still be
rebuilt to get crawler-produced files. Rebuild just those two, then republish:

```sh
rm data/dump/w3c/people.nq data/dump/w3c/spec-people.nq
devbox run dump:w3c                 # re-seeds groups/specs/citations, reruns the two stages
devbox run identities:write        # merge the delta the rerun produced
devbox run identities:verify
devbox run wipe -- production && devbox run seed -- production
```

The wipe is required: `seed` only inserts, so the dropped `urn:uuid:` nodes
would otherwise stay in the published dataset.

## Fuseki

### Development

`devbox run fuseki:dev` starts Apache Jena Fuseki 5.1.0 from the devbox
environment. The service shape mirrors the production VPS: the dataset is
`/catalog` with `sparql`, `update` and read-only `data` endpoints. The config
is generated under `tmp/fuseki-dev/`; the TDB2 database is at
`tmp/fuseki-dev/catalog`.

```sh
devbox run fuseki:dev              # start in the background
devbox run fuseki:dev -- status
devbox run fuseki:dev -- stop
devbox run fuseki:dev -- restart
devbox run fuseki:dev -- run       # foreground, logs on the terminal
```

Local endpoints:

- queries: `http://127.0.0.1:3031/catalog/sparql`
- graph store: `http://127.0.0.1:3031/catalog/data`
- updates: `http://127.0.0.1:3031/catalog/update`

`FUSEKI_DEV_PORT` and `FUSEKI_DEV_BASE` override the port and state directory.
The default port `3031` stays clear of the production tunnel on `3030`. The
Vite dev server proxies `/catalog` to this instance, so the browser does not
need CORS. The production config is from
[hackers4peace/vps](https://github.com/hackers4peace/vps).

For ad-hoc writes against the local development instance:

```sh
curl -X POST http://127.0.0.1:3031/catalog/update \
  -H 'Content-Type: application/sparql-update' \
  --data 'INSERT DATA { <urn:example:s> <urn:example:p> "hello" }'
```

### Production

Public, read-only (proxied by Caddy):

- queries: https://sparql.hackers4peace.net/catalog/sparql
- graph store: https://sparql.hackers4peace.net/catalog/data

Writes are not exposed on production. Fuseki listens on the VPS loopback only,
so production `seed` / `wipe` open an SSH tunnel on demand and authenticate as
`writer` against `/catalog/update`. The production password is read from the
VPS age secret; set `FUSEKI_PASSWORD` to use a different one, `FUSEKI_SSH_HOST`
to use another host. The graph store endpoint is read-only, so seeding converts
the RDF files to `INSERT DATA` updates (see `scripts/fuseki.ts`).

For production, keep the tunnel open in one terminal:

```sh
devbox run tunnel
```

and use it from another:

```sh
curl -u writer -X POST http://127.0.0.1:3030/catalog/update \
  -H 'Content-Type: application/sparql-update' \
  --data 'INSERT DATA { <urn:example:s> <urn:example:p> "hello" }'
```

## UI

Start the local Fuseki first, then the Vite dev server:

```sh
devbox run fuseki:dev
cd ui
bun install
bun run dev     # local Fuseki through the Vite proxy, http://localhost:5173
bun run prod    # production endpoint, http://localhost:5173
bun run build   # production/build default: production
bun run preview
```

`bun run dev` uses `/catalog/sparql` and Vite proxies it to
`127.0.0.1:3031`. `bun run prod` uses the public production query endpoint. The
fallback for builds is production; override it with `VITE_SPARQL_ENDPOINT`.

Pushes to `main` that touch `ui/` deploy the build to GitHub Pages via
`.github/workflows/deploy-ui.yml`, serving the custom domain `interop.space`
(`ui/public/CNAME`). The build emits `404.html` as an SPA fallback for deep
links.
