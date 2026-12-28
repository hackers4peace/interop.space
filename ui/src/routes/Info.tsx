import type { Component } from 'solid-js'
import { Github } from 'lucide-solid'
import { useSdoNav } from '../lib/sdoNav'

const linkClass =
  'font-medium text-indigo-600 hover:underline dark:text-indigo-400'

const AttributionLink: Component<{ href: string; label?: string }> = (props) => (
  <a
    href={props.href}
    target="_blank"
    rel="noreferrer"
    class={linkClass}
  >
    {props.label ?? props.href}
  </a>
)

const InfoPage: Component = () => {
  const { href } = useSdoNav()

  return (
    <section class="space-y-8">
      <div class="space-y-2">
        <h1 class="text-3xl font-bold tracking-tight">About interop.space</h1>
        <p class="max-w-prose text-slate-600 dark:text-slate-400">
          A shared catalog of the people, groups, specifications, software,
          events and local communities behind interoperable technology.
        </p>
      </div>

      <div class="space-y-3">
        <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Source code
        </h2>
        <a
          href="https://github.com/hackers4peace/interop.space"
          target="_blank"
          rel="noreferrer"
          class="inline-flex items-center gap-2 rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Github size={16} aria-hidden="true" />
          github.com/hackers4peace/interop.space
        </a>
      </div>

      <div class="space-y-3">
        <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Attributions
        </h2>
        <ul class="list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-400">
          <li>
            Data from W3C API (
            <AttributionLink href="https://www.w3.org/api/" />)
          </li>
          <li>
            Data from Specref (
            <AttributionLink href="https://www.specref.org/" />)
          </li>
          <li>
            Data from IETF Datatracker (
            <AttributionLink href="https://datatracker.ietf.org/" />)
          </li>
          <li>
            Data from RFC Editor (
            <AttributionLink href="https://www.rfc-editor.org/" />)
          </li>
          <li>
            Data from W3C Technical Reports (
            <AttributionLink href="https://www.w3.org/TR/" />)
          </li>
          <li>
            Data from Solid Technical Reports (
            <AttributionLink href="https://solidproject.org/TR/" />)
          </li>
          <li>
            Use cases from the W3C Linked Web Storage use case catalog (
            <AttributionLink href="https://w3c.github.io/lws-ucs/spec/" />)
          </li>
          <li>
            Software and hosting data from the Matrix ecosystem (
            <AttributionLink href="https://matrix.org/ecosystem/" />)
            {' '}
            and Matrix Conference details (
            <AttributionLink href="https://conference.matrix.org/" />)
          </li>
          <li>
            Organization, location and event data from the Gaia-X member
            directory (
            <AttributionLink href="https://gaia-x.eu/community/members-directory/" />
            ) and events calendar (
            <AttributionLink href="https://gaia-x.eu/events/" />)
          </li>
          <li>
            Data from IDSA (
            <AttributionLink href="https://internationaldataspaces.org/" />)
            {' '}
            and the Eclipse Dataspace Working Group (
            <AttributionLink href="https://dataspace.eclipse.org/" />),
            including the Data Spaces Symposium
          </li>
          <li>
            Organization and event data from Interoperable Europe, its SEMIC
            Support Centre and OSOR (
            <AttributionLink href="https://interoperable-europe.ec.europa.eu/" />)
          </li>
          <li>
            EU Digital Identity Wallet specifications, Large Scale Pilot and
            Reference Implementation data from the European Commission (
            <AttributionLink href="https://ec.europa.eu/digital-building-blocks/sites/spaces/EUDIGITALIDENTITYWALLET/pages/694487738/EU+Digital+Identity+Wallet+Home" />
            ), the Architecture and Reference Framework (
            <AttributionLink href="https://eudi.dev/latest/" />
            ), the standards and technical specifications repository (
            <AttributionLink href="https://github.com/eu-digital-identity-wallet/eudi-doc-standards-and-technical-specifications" />
            ), the Reference Implementation repositories list (
            <AttributionLink href="https://docs.eudi.dev/latest/reference-implementation/repositories-list/" />
            ), the GitHub contributors graph (
            <AttributionLink href="https://github.com/eu-digital-identity-wallet/eudi-doc-architecture-and-reference-framework/graphs/contributors" />
            ) and the EWC EUDI Wallet RFCs and ITB conformance tables (
            <AttributionLink href="https://ewc-consortium.github.io/eudi-wallet-rfcs/" />
            ), CC BY 4.0 and Apache-2.0
          </li>
          <li>
            Project, committee and committer data from Apache projects (
            <AttributionLink href="https://projects.apache.org/" />)
          </li>
          <li>
            Ossie specification and ecosystem software from Apache Ossie (
            <AttributionLink href="https://ossie.apache.org/spec/" />
            ,{' '}
            <AttributionLink href="https://ossie.apache.org/ecosystem/" />)
          </li>
          <li>
            Community Over Code event details from Apache (
            <AttributionLink href="https://communityovercode.apache.org/events/" />)
          </li>
          <li>
            LinkML specification and ecosystem tools from LinkML (
            <AttributionLink href="https://linkml.io/linkml-model/latest/docs/specification/" />
            ,{' '}
            <AttributionLink href="https://linkml.io/linkml/ecosystem.html" />
            ), and Virtual LinkML Symposium details (
            <AttributionLink href="https://linkml.io/linkml/get-involved/symposium-2026.html" />
            )
          </li>
          <li>
            Data-space ODRL profile links from the Gaia-X TechX26 talk (
            <AttributionLink href="https://www.youtube.com/watch?v=ysykboeFPs8" />)
          </li>
          <li>
            Data from Atmosphere Community (
            <AttributionLink href="https://atmosphere.community/" />)
          </li>
          <li>
            Data from Mozilla Community Portal (
            <AttributionLink href="https://community.mozilla.org/" />)
          </li>
          <li>
            Data from IndieWeb wiki (
            <AttributionLink href="https://indieweb.org/" />)
          </li>
          <li>
            Event details from the linked event pages:{' '}
            <AttributionLink
              href="https://www.w3.org/news-events/tpac/2026/"
              label="W3C TPAC"
            />
            ,{' '}
            <AttributionLink
              href="https://www.ietf.org/meeting/127/"
              label="IETF 127"
            />
            ,{' '}
            <AttributionLink
              href="https://internetidentityworkshop.com/upcoming-events/"
              label="IIW"
            />
            , <AttributionLink href="https://fosdem.org/2027/" label="FOSDEM" />
            ,{' '}
            <AttributionLink
              href="https://events.ccc.de/congress/2026/infos/startpage.html"
              label="CCC"
            />
            ,{' '}
            <AttributionLink
              href="https://atmosphereconf.org/"
              label="AtmosphereConf"
            />
            ,{' '}
            <AttributionLink
              href="https://openid.net/events/"
              label="OpenID Foundation"
            />
            , <AttributionLink href="https://fediforum.org/events/" label="FediForum" />
            , <AttributionLink href="https://sosy2027.org/" label="Solid Symposium" />
          </li>
          <li>
            Data from Touchstone LWS conformance reports (
            <AttributionLink href="https://ebremer.com/lws/conformance" />)
          </li>
          <li>
            Grant and project data from NLnet project pages (
            <AttributionLink href="https://nlnet.nl/project/" />)
          </li>
          <li>
            Project metadata from software repositories and package manifests
            (GitHub, package.json, Cargo.toml, composer.json)
          </li>
          <li>
            Software catalog data from Solid Efforts Core (
            <AttributionLink href="https://github.com/elf-pavlik/solid-efforts-core" />)
          </li>
          <li>
            Data from FediDB (
            <AttributionLink href="https://fedidb.com/datasets" />), CC BY 4.0
          </li>
          <li>
            Fediverse Enhancement Proposals from the FEP repository (
            <AttributionLink href="https://codeberg.org/fediverse/fep" />), CC0
            {' '}
            — also the source of the Fediverse migration stories in FEP-73cd (
            <AttributionLink href="https://codeberg.org/fediverse/fep/src/branch/main/fep/73cd/fep-73cd.md" />)
          </li>
          <li>
            Publication metadata from the SDS 2026 paper (
            <AttributionLink
              href="https://drive.google.com/file/d/1-PfRwyZwbStpAq5HCWVeoIHdYInHtMMk/view"
              label="DCAT-based Data Discovery in Solid-based Dataspaces"
            />
            ), CC BY 4.0
          </li>
          <li>
            Local-First conference details from Local-First Conf (
            <AttributionLink href="https://www.localfirstconf.com/" />)
          </li>
          <li>
            Local-first software landscape from localfirst.fm (
            <AttributionLink href="https://www.localfirst.fm/landscape" />)
          </li>
        </ul>
      </div>

      <a
        href={href('/')}
        class="text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        ← Back to interop.space
      </a>
    </section>
  )
}

export default InfoPage
