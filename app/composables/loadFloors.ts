import type { Run } from '#shared/types/run'
import type { FloorSummary } from '#shared/types/floorSummary'
import { parseFloors } from '#shared/utils/runParser'

export function useFloors() {
  const floors = ref<FloorSummary[]>([])

  function loadFloors(raw: Run) {
    floors.value = parseFloors(raw)
  }

  return { floors, loadFloors }
}
