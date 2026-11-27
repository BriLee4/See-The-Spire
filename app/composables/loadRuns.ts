import { useRunFile } from './useRunFile'
import type { Run } from '#shared/types/run'
import type { RunSummary } from '#shared/types/runSummary'
import { summarizeRun } from '#shared/utils/runParser'

export function useRuns() {
  const runs = ref<RunSummary[]>([])

  async function loadRuns() {
    const runFile = useRunFile()
    if (runFile.value === null) {
      throw new Error('No runfile Found')
    }
    runs.value = [summarizeRun(runFile.value.name, runFile.value.data as Run)]
  }

  return { runs, loadRuns }
}
