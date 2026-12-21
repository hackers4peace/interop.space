// Temporal workflow for Wikidata location descriptions. The catalog already
// identifies locations by Wikidata entity IRIs; this one-stage workflow dumps
// the English labels, country labels and coordinates the UI reads.
import { proxyActivities } from '@temporalio/workflow'
import type * as activities from './activities'
import type { WikidataStepResult } from './activities'

const { storeWikidataLocations } = proxyActivities<typeof activities>({
  // A few SPARQL batches over Wikidata Query Service; HTTP retries live in
  // the activity.
  startToCloseTimeout: '30 minutes',
  retry: { maximumAttempts: 2 },
})

export interface WikidataResult {
  steps: WikidataStepResult[]
}

export async function wikidataWorkflow(): Promise<WikidataResult> {
  const steps: WikidataStepResult[] = [await storeWikidataLocations()]
  return { steps }
}
