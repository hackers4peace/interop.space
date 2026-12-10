// Temporal workflow for the ASF catalog. Stages run in dependency order and
// each one skips when its stage file already exists, so a rerun only executes
// missing or failed stages.
//
// Stage order: groups → people → specs → software.
import { proxyActivities } from '@temporalio/workflow'
import type * as activities from './activities'
import type { ApacheStepResult } from './activities'

const {
  storeApacheGroups,
  storeApachePeople,
  storeApacheSpecs,
  storeApacheSoftware,
} = proxyActivities<typeof activities>({
  // A handful of ASF JSON feeds plus the public LDAP export. No per-project
  // crawl; the slowest part is identity resolution over ~9k committers.
  startToCloseTimeout: '15 minutes',
  retry: { maximumAttempts: 3 },
})

export interface ApacheResult {
  steps: ApacheStepResult[]
}

export async function apacheWorkflow(): Promise<ApacheResult> {
  const steps: ApacheStepResult[] = [
    await storeApacheGroups(),
    await storeApachePeople(),
    await storeApacheSpecs(),
    await storeApacheSoftware(),
  ]
  return { steps }
}
