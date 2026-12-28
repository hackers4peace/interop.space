# EU Digital Identity Wallet data

Catalog records for the **EU Digital Identity Wallet (EUDI)** programme: the
Architecture and Reference Framework (ARF) and European Commission technical
specifications, the EWC EUDI Wallet Request for Comments (RFCs) and their
references, the EWC ITB conformance data, the Reference Implementation
repositories, the institutions and Large Scale Pilot consortia, and the people
listed as ARF contributors.

This is a **semi-manual snapshot**, not a Temporal stage. The source sites are
curated pages and GitHub repositories whose shape changes in releases; each
record was reviewed by hand and the files are seeded with the static catalog.

Snapshot: **2026-12-28** (source pages fetched on that date).

## Files

| File | Contents |
| --- | --- |
| `organizations.ttl` | EUDI, European Commission, European Parliament, Council of the European Union, the EUDI GitHub organisation and six Large Scale Pilot consortia |
| `groups.ttl` | European Digital Identity Cooperation Group (EDICG) as an `ex:Group` |
| `specs.ttl` | ARF v3.0.0 and the 14 European Commission technical specifications (TS01–TS14) |
| `software.ttl` | 42 repositories from the EUDI Wallet Reference Implementation repositories list |
| `people.ttl` | 35 GitHub contributors listed as ARF authors by the ARF repository |
| `ewc-specs.ttl` | 13 EWC EUDI Wallet RFCs with authors, reviewers and cross-references |
| `ewc-conformance.ttl` | 18 EWC ITB-compliant wallet/issuer/verifier offerings (EWC 3.0 / Phase 03) |

All seven files are in `EUDI_SEED_FILES` / `STATIC_SEED_FILES` in
`scripts/fuseki.ts`, so `devbox run seed -- static` and `seed -- all` include
them. They also have a named target:

```sh
devbox run seed -- eudi
```

Explicit files work too:

```sh
devbox run seed -- data/eudi/organizations.ttl data/eudi/groups.ttl data/eudi/specs.ttl data/eudi/software.ttl data/eudi/people.ttl data/eudi/ewc-specs.ttl data/eudi/ewc-conformance.ttl
```

## Sources

- Programme home page:
  <https://ec.europa.eu/digital-building-blocks/sites/spaces/EUDIGITALIDENTITYWALLET/pages/694487738/EU+Digital+Identity+Wallet+Home>
- Technical Specifications page:
  <https://ec.europa.eu/digital-building-blocks/sites/display/EUDIGITALIDENTITYWALLET/Technical+Specifications>
- About the initiative:
  <https://ec.europa.eu/digital-building-blocks/sites/display/EUDIGITALIDENTITYWALLET/About+the+initiative>
- Large Scale Pilots:
  <https://ec.europa.eu/digital-building-blocks/sites/display/EUDIGITALIDENTITYWALLET/What+are+the+Large+Scale+Pilot+Projects>
  and the four initial pilot pages (`LSP-DC4EU`, `LSP-EWC`, `LSP-NOBID`,
  `LSP-POTENTIAL`)
- Architecture and Reference Framework: <https://eudi.dev/latest/> and
  <https://github.com/eu-digital-identity-wallet/eudi-doc-architecture-and-reference-framework>
  (release v3.0.0)
- Standards and technical specifications:
  <https://github.com/eu-digital-identity-wallet/eudi-doc-standards-and-technical-specifications>
  (the `docs/technical-specifications/` Markdown files)
- Reference Implementation repositories:
  <https://docs.eudi.dev/latest/reference-implementation/repositories-list/>
- People: GitHub contributors graph linked from the ARF README,
  <https://github.com/eu-digital-identity-wallet/eudi-doc-architecture-and-reference-framework/graphs/contributors>
- EWC RFCs: <https://ewc-consortium.github.io/eudi-wallet-rfcs/> and the
  Markdown sources in
  <https://github.com/EWC-consortium/eudi-wallet-rfcs>
- EWC ITB conformance tables: the README tables at
  <https://github.com/EWC-consortium/eudi-wallet-rfcs/blob/main/README.md>

## Identifier and SDO

The EUDI home page URL is used as the `ex:Organization` subject and as the
`ex:sdo` value everywhere in this directory:

```text
https://ec.europa.eu/digital-building-blocks/sites/spaces/EUDIGITALIDENTITYWALLET/pages/694487738/EU+Digital+Identity+Wallet+Home
```

This is the same URL the user's source page and the ARF repository link to. The
organization record carries `ex:shortname "EUDI"`, `ex:logo "/logos/eudi.svg"`
and `ex:source` pointing at the home page. The SDO entry in
`ui/src/data/sdos.json` uses the same id with the display name **EU Digital
Identity Wallet (EUDI)**; `ui/src/lib/sdos.ts` accepts `?sdo=eudi`,
`?sdo=eu-digital-identity-wallet` and `?sdo=eudi-wallet`.

## Specifications

| Spec | Subject | Version | Date |
| --- | --- | --- | --- |
| Architecture and Reference Framework | <https://eudi.dev/latest/> | v3.0.0 | 23 July 2026 |
| TS01 EUDI Wallet Trust Mark | <https://eudi.dev/latest/technical-specifications/ts1-eudi-wallet-trust-mark/> | 1.2 | 3 June 2026 |
| TS02 Notification and publication of Provider information | <https://eudi.dev/latest/technical-specifications/ts2-notification-publication-provider-information/> | 1.0.1 | 30 January 2026 |
| TS03 Wallet Unit Attestations (WUA) | <https://eudi.dev/latest/technical-specifications/ts3-wallet-unit-attestation/> | 1.5.2 | 26 May 2026 |
| TS04 ZKP implementation in EUDI Wallet | <https://eudi.dev/latest/technical-specifications/ts4-zkp/> | 1.0.1 | 30 January 2026 |
| TS05 Relying Party Registration formats and API | <https://eudi.dev/latest/technical-specifications/ts5-common-formats-and-api-for-rp-registration-information/> | 1.2.1 | 30 January 2026 |
| TS06 Common set of Relying Party information | <https://eudi.dev/latest/technical-specifications/ts6-common-set-of-rp-information-to-be-registered/> | 1.2.2 | 20 August 2026 |
| TS07 Data deletion requests to Relying Parties | <https://eudi.dev/latest/technical-specifications/ts7-common-interface-for-data-deletion-request/> | 1.0 | 12 July 2026 |
| TS08 Reporting Relying Parties to DPAs | <https://eudi.dev/latest/technical-specifications/ts8-common-interface-for-reporting-of-wrp-to-dpa/> | 1.0 | 12 August 2026 |
| TS09 Wallet-to-Wallet interactions | <https://eudi.dev/latest/technical-specifications/ts9-wallet-to-wallet-interactions/> | 1.1 | 28 May 2026 |
| TS10 Data Portability and Download (Export) | <https://eudi.dev/latest/technical-specifications/ts10-data-portability-and-download-%28export%29/> | 1.2 | 4 February 2026 |
| TS11 Catalogue of attributes and attestations | <https://eudi.dev/latest/technical-specifications/ts11-interfaces-and-formats-for-catalogue-of-attributes-and-catalogue-of-schemes/> | 1.0.1 | 30 January 2026 |
| TS12 Strong Customer Authentication (SCA) | <https://eudi.dev/latest/technical-specifications/ts12-electronic-payments-SCA-implementation-with-wallet/> | 1.0.1 | 30 January 2026 |
| TS13 ZKP based on arithmetic circuits | <https://eudi.dev/latest/technical-specifications/ts13-zksnarks/> | 1.0.1 | 30 January 2026 |
| TS14 ZKP based on multi-message signatures | <https://eudi.dev/latest/technical-specifications/ts14-zkps-from-mms/> | 1.0 | 27 February 2026 |

The ARF subject is the versionless `latest` rendering; `bibo:status` is the
release tag and `dcterms:date` is the release publication date. Each TS subject
is its ARF technical-specification page; `dcterms:source` points at the
corresponding Markdown file in the standards and technical specifications
repository, where the versioning table supplies `bibo:status` and
`dcterms:date`. Both are CC BY 4.0.

EDICG links all 15 specifications through `ex:specification`, so each
specification page has a published-by group. The external standards tracked by
the standardisation roadmap (ISO, ETSI, IETF, OIDF, ENISA, CSC, …) are not
imported here: the tracker is a roadmap, not a list of Commission
specifications, and W3C/IETF catalog records already cover their own specs.

## EWC RFCs and references

Source: <https://ewc-consortium.github.io/eudi-wallet-rfcs/> and the Markdown
files in <https://github.com/EWC-consortium/eudi-wallet-rfcs>. Snapshot
2026-12-28.

`ewc-specs.ttl` adds the 13 approved EWC RFCs listed on the EWC RFC site as
`ex:Specification` records under the EUDI SDO. They are published by the EU
Digital Wallet Consortium (EWC) and linked from the new EWC RFC `ex:Group` in
`groups.ttl`, so their specification pages show a published-by group.

| RFC | Version | Status | References |
| --- | --- | --- | --- |
| RFC001 Issue Verifiable Credential | v3.0 | Approved | RFC012, ARF |
| RFC002 Present Verifiable Credentials | v3.0 | Approved | RFC012, ARF |
| RFC003 Issue Person Identification Data (PID) | v2.1 | Approved | RFC001, RFC004, ARF, TS02; PID schema |
| RFC004 Individual Wallet Unit Attestation | v1.0 | Approved | RFC001, ARF |
| RFC005 Issue Legal Person Identification Data (LPID) | v1.0 | Approved | ARF |
| RFC006 Organisational Wallet Unit Attestation | v1.0 | Approved, but not mandatory | RFC001, RFC002, ARF |
| RFC007 Payment Wallet Attestation | v1.1 | Approved | RFC001, RFC002, RFC004 |
| RFC008 Payment Data Confirmation | v1.0 | Approved | RFC002, RFC004, RFC007 |
| RFC010 Document Signing using Long-Term Certificates | v1.1 | Approved | RFC001, ARF |
| RFC011 Payments With Verifiable Receipts | v1.0 | Approved | RFC001, RFC002, RFC007, RFC008; vReceipt schema |
| RFC012 Trust Mechanism | v1.0 | Approved | RFC001, RFC002, RFC004 |
| RFC013 Issue Photo ID | v2.0 | Approved | RFC001, RFC002; Photo ID schema |
| RFC100 Interoperability Profile Towards ITB | v2.0 | Ready for review | RFC001, RFC002 |

The subjects are the rendered HTML pages on the EWC RFC site (RFC100 is only
published as Markdown on GitHub). `dcterms:source` points at the Markdown file
and `ex:source` at the RFC index. `bibo:status` combines the RFC version and
approval state; the documents do not publish a date.

References are captured in RDF:

- Every EWC-to-EWC reference is an `ex:normativeRef` to the corresponding RFC
  specification node, so `References` and `Referenced by specifications`
  sections show the links in both directions. RFC011's four references —
  RFC001, RFC002, RFC007 and RFC008 — are all captured, plus its vReceipt
  schema link.
- RFCs whose reference list cites the Architecture and Reference Framework
  also point `ex:normativeRef` at the ARF subject
  `<https://eudi.dev/latest/>`. RFC003's mention of the provider-information
  TS points at the commissioned TS02 record.
- The JSON schemas in `eudi-wallet-rulebooks-and-schemas` used by RFC003,
  RFC011 (`ds007-vReceipt.json`, branch `wp2-schemas`) and RFC013 are recorded
  as `dcterms:references`.
- Authors are `dcterms:creator` literals (names as printed, honorifics
  removed) and reviewers are `dcterms:contributor` literals; no local person
  identities are invented because the RFCs publish no GitHub/W3C identifiers.
- RFC007, RFC008 and RFC013 state CC BY 4.0 in the document; the other RFCs
  follow the repository's Apache-2.0 license.

All 13 rendered RFC links returned HTTP 200 at the snapshot.

## Organizations and group

- **EU Digital Identity Wallet** — the SDO organization / programme record.
- **European Commission** — proposed the regulation and develops the Reference
  Implementation; credited with the ARF and TS documents.
- **European Parliament** and **Council of the European Union** — the
  co-legislators named on the About page. The page calls the second actor
  "The European Council"; the record uses the institution that actually
  negotiates in trilogue and keeps a comment about the label.
- **EUDI Wallet Reference Implementation (GitHub)** — the GitHub organisation
  hosting the ARF, standards tracker and implementation repositories.
- **APTITUDE**, **WE BUILD Consortium**, **POTENTIAL**, **Digital Credentials
  for Europe (DC4EU)**, **NOBID Consortium** and **EU Digital Wallet Consortium
  (EWC)** — the six Large Scale Pilots. APTITUDE and WE BUILD started in 2025;
  the other four ran from 2023 to 2025. EWC had no external consortium site
  linked from its Commission page at the snapshot, so its Commission LSP page
  is recorded as homepage and source. Pilot logos are hotlinked from the
  Commission's attachment URLs.
- **European Digital Identity Cooperation Group (EDICG)** — an `ex:Group` with
  `ex:sdo` EUDI and `ex:specification` links to the ARF and TS records.
- **EWC EUDI Wallet Request for Comments (RFCs)** — an `ex:Group` for the EWC
  RFC work group at <https://ewc-consortium.github.io/eudi-wallet-rfcs/> with
  `ex:specification` links to the 13 EWC RFCs.

## Reference Implementation software

`software.ttl` contains the **42 repositories** listed in the published EUDI
Wallet Reference Implementation repositories list (snapshot 2026-12-28):

- **Libraries** (25): Wallet Core/Kit, mDoc/proximity, OpenID4VP, SD-JWT,
  OpenID4VCI, storage, revocation and rQES libraries;
- **EUDI Wallet mobile native applications** (2): Wallet UI app for Android and
  iOS;
- **Verifier Apps and Services** (5): web verifier, verifier endpoint, relying
  party registration, proximity verifier UI and core;
- **Issuing Apps and Services** (4): OpenID4VCI issuer backends/frontend and
  status list API;
- **Signing Apps and Services** (5): TrustProvider Signer, rQES QTSP/SCA
  services and the PoDoFo PDF library;
- **Other Demo Apps** (1): recruitment service demo.

Every record:

- has a stable `urn:uuid:` subject (UUIDv5 URL namespace,
  `eudi:software:<repository name>`);
- carries `doap:name`, `doap:shortdesc`, `doap:repository` and, when published,
  `doap:homepage` / `doap:documentation`;
- takes `doap:programming-language` and `doap:license` from the GitHub
  repository metadata (SPDX ids; `NOASSERTION` is omitted);
- declares `doap:implements <https://eudi.dev/latest/>` and
  `ex:sdo` `<EUDI home>`, so the ARF page lists the implementations and
  `/software?sdo=…` shows the project's own repositories;
- carries `ex:state "archived"` for the five repositories archived upstream at
  the snapshot.

The repositories list still links
`eudi-srv-web-verifier-endpoint-23220-4-kt`; GitHub redirects that name to the
active `eudi-srv-verifier-endpoint` repository, so the canonical target is
stored as `doap:repository`. No `doap:maintainer` claims are made: the
repositories list names repositories and organisations, not individuals.
`doap:implements` is the binary implementation/builds-on relation, not a
conformance statement.

## EWC ITB conformance data

Source: the **EWC Wallet Implementers (ITB - Compliant to EWC 3.0)** tables in
<https://github.com/EWC-consortium/eudi-wallet-rfcs/blob/main/README.md>
(published at <https://ewc-consortium.github.io/eudi-wallet-rfcs/>). Snapshot
2026-12-28.

`ewc-conformance.ttl` turns the three conformance tables into 18
`doap:Project` records:

- **Individual Wallets** (7 rows): iGrant.io Data Wallet, Lissi ID-Wallet,
  Validated ID, Digidentity, E-Group MyD, SE - DIGG, Identity Consortium;
- **Organisational Wallets** (2): iGrant.io Organisation Wallet Suite,
  Mini-Wallet;
- **Issuer and/or Verifier Only** (10 rows): VIDidentity Studio, Lissi EUDI
  Wallet Connector, University of Aegean, SICPA Digital Trust Suite, CZ.NIC,
  Digidentity, Amadeus, Robert Bosch GmbH, Infocert, Signicat.

Digidentity appears in both the Individual and Issuer/Verifier tables with the
same RFC coverage, so it is recorded once with both `ex:category` values
(19 published rows -> 18 offerings). Each offering carries:

- `doap:name`, `ex:vendor` where the row names a vendor, and `ex:category` for
  each table it appears in;
- `doap:homepage` for the row's URL link and `doap:download-page` for the iOS
  and Android app links published in the Individual Wallets table;
- `doap:implements` for every RFC column with a check mark, targeting the EWC
  RFC specification nodes in `ewc-specs.ttl` (this is what puts the ITB
  implementers on each RFC page);
- `ex:conformance "EWC Interoperability Test Bed (ITB) compliant — EWC 3.0 (Phase 03)"`
  for the table's conformance context;
- `ex:source` pointing at the EWC RFC index and `dcterms:source` at the
  README tables.

No `ex:sdo` is set on these offerings: they are third-party implementations,
not European Commission software, matching the catalog rule for LinkML's
third-party ecosystem tools. The binary `doap:implements` relation records
the checked RFCs; it does not itself claim conformance beyond the EWC table's
contextual `ex:conformance` value. No maintainers are recorded.

## People

The ARF repository README points readers to its GitHub contributors graph for
its authors. The snapshot records the 35 contributor accounts (excluding the
`github-actions` bot) with their public names, `ex:siloUsername`
`github:<login>`, `ex:siloId` `github:<numeric id>`, GitHub avatar and personal
website when published. Where a GitHub profile names an organisation with a
catalog record, `ex:affiliation` links to it (two European Commission accounts
and the EUDI GitHub organisation). Everyone is linked as `dcterms:creator` of
the ARF — contribution credit, not an editorial byline.

Four accounts already had identities in `data/identities.json` and keep their
existing `urn:uuid:`:

- **Paolo De Rosa** (`github:paolo-de-rosa`, W3C person 144124)
- **Emil Lundberg** (`github:emlun`, W3C person 102508)
- **Oliver Terbu** (`github:awoie`, W3C person 110059)
- **Nikos Fotiou** (`github:nikosft`): matched manually using the exact name,
  the Athens University of Economics and Business affiliation in his W3C
  record and the same AUEB role in his GitHub bio. His W3C identity entry in
  `data/identities.json` was extended with the GitHub identifiers and personal
  site at the same time.

The other 31 people are new catalog identities using UUIDv5 (URL namespace) of
`eudi:person:<login lowercased>` and were appended to `data/identities.json`
with their `github:<numeric id>`, `github-user:<login>`, GitHub URL and
personal homepage identifiers. `data/identities.json` remains valid: no
identifier is owned by two `urn:uuid:`s.

## UI and seeding

- `ui/src/data/sdos.json`: the SDO card with id `<EUDI home>`, display name
  **EU Digital Identity Wallet (EUDI)**, website, `/logos/eudi.svg`, Focus chips
  and a **Large Scale Pilots** card section.
- `ui/src/lib/sdos.ts`: legacy ids `eudi`, `eu-digital-identity-wallet` and
  `eudi-wallet`.
- `ui/public/logos/eudi.svg`: the official EU Digital Identity Wallet logo
  downloaded from the Commission page
  (`logo-eu-digital-indentity-wallet.svg`, attachment 694487759); the official
  mark is unchanged.
- `ui/src/routes/Info.tsx`: attribution entry for the Commission pages, ARF,
  standards tracker, repositories list and contributors graph.
- `scripts/fuseki.ts`: `EUDI_SEED_FILES` and the `eudi` seed target.

## Limits

- The eIDAS Dashboard certified-wallet and candidate-wallet lists linked from
  "What is the wallet" are dynamic applications, not static published lists;
  they are not imported into this snapshot. The Reference Implementation
  repositories are the software records here.
- Large Scale Pilots are recorded as organizations. The EWC RFCs and ITB
  conformance tables are included in `ewc-specs.ttl` and
  `ewc-conformance.ttl`; other pilot deliverables (PDF reports, use case
  manuals and the public use-case catalogue) are outside this snapshot.
- No events or news items from the Commission space are included; the directory
  focuses on specs, implementations, organizations and people.
- The ARF and technical specifications are published in releases. The subjects
  stay stable (`https://eudi.dev/latest/` and the TS landing pages); refresh the
  version/date fields from the release and versioning tables rather than
  changing subjects.

## Refreshing

1. Fetch the Commission pages and update `organizations.ttl` if pilot
   participants or institutional links change; keep the EUDI SDO id stable.
2. Check <https://eudi.dev/latest/> and the ARF releases; update
   `bibo:status`, `dcterms:date` and the creator list from the GitHub
   contributors graph.
3. Check the standards and technical specifications README and each TS
   versioning table for new versions/dates.
4. Re-read <https://docs.eudi.dev/latest/reference-implementation/repositories-list/>
   and the GitHub org metadata (`language`, `license`, `archived`, homepage).
   Re-read <https://ewc-consortium.github.io/eudi-wallet-rfcs/> and its
   README for new EWC RFCs, versions, references and ITB conformance rows.
5. Update `people.ttl` and merge new identities into `data/identities.json`
   using the same identifier conventions; keep the three W3C and one Nikos
   Fotiou matches.
6. Re-seed with `devbox run seed -- eudi` (or `seed -- static`).
