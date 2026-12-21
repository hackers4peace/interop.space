// Standalone Wikidata location runner (no Temporal). Runs the same activity
// as the workflow, writing data/dump/wikidata/locations.nq.
//
// Usage (from typescript/):
//   STAGES_DIR=../data/dump/wikidata bun run src/wikidata/run.ts
import { storeWikidataLocations } from './activities.ts'

export async function main(): Promise<void> {
  console.log(JSON.stringify(await storeWikidataLocations(), null, 2))
}

if (import.meta.main) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  })
}
