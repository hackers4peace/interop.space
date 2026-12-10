// Standalone ASF runner (no Temporal). Runs the same activities as the
// workflow, writing data/dump/apache/*.nq.
//
// Usage (from typescript/):
//   STAGES_DIR=../data/dump/apache bun run src/apache/run.ts
//   STAGES_DIR=../data/dump/apache bun run src/apache/run.ts groups people
//   APACHE_OVERLAY_PATH=../data/apache/overlay.json bun run src/apache/run.ts
import {
  storeApacheGroups,
  storeApachePeople,
  storeApacheSoftware,
  storeApacheSpecs,
} from './activities.ts'
import { STAGE_ORDER, type StageName } from './stages.ts'

const runners: Record<StageName, () => Promise<unknown>> = {
  groups: storeApacheGroups,
  people: storeApachePeople,
  specs: storeApacheSpecs,
  software: storeApacheSoftware,
}

const requested = process.argv.slice(2).filter((arg) => !arg.startsWith('-'))
const unknown = requested.filter(
  (stage) => !(STAGE_ORDER as string[]).includes(stage),
)
if (unknown.length > 0) {
  console.error(
    `unknown Apache stage(s): ${unknown.join(', ')}; known: ${STAGE_ORDER.join(', ')}`,
  )
  process.exit(1)
}

export async function main(): Promise<void> {
  const stages =
    requested.length > 0 ? (requested as StageName[]) : STAGE_ORDER
  for (const stage of stages) {
    console.log(JSON.stringify(await runners[stage](), null, 2))
  }
}

if (import.meta.main) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  })
}
