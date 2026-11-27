// Stats over a list of stored runs. Pure, so it is unit-tested and reusable by the API.
import type { RunRecord } from '../types/runRecord'

export interface CharacterStats {
  character: string
  runs: number
  wins: number
  winRate: number // 0..1
  highestAscensionWon: number | null
}

export interface RunStats {
  runs: number
  wins: number
  winRate: number // 0..1
  byCharacter: CharacterStats[] // most played first
}

type StatsInput = Pick<RunRecord, 'character' | 'win' | 'ascension' | 'abandoned'>

function rate(wins: number, runs: number): number {
  return runs === 0 ? 0 : wins / runs
}

/** Abandoned runs are left out: they are not real wins or losses. */
export function computeRunStats(records: StatsInput[]): RunStats {
  const counted = records.filter(r => !r.abandoned)
  const groups = new Map<string, CharacterStats>()

  for (const r of counted) {
    const group = groups.get(r.character)
      ?? { character: r.character, runs: 0, wins: 0, winRate: 0, highestAscensionWon: null }
    group.runs += 1
    if (r.win) {
      group.wins += 1
      group.highestAscensionWon = Math.max(group.highestAscensionWon ?? -1, r.ascension)
    }
    groups.set(r.character, group)
  }

  const byCharacter = [...groups.values()]
    .map(g => ({ ...g, winRate: rate(g.wins, g.runs) }))
    .sort((a, b) => b.runs - a.runs || a.character.localeCompare(b.character))

  const wins = counted.filter(r => r.win).length
  return { runs: counted.length, wins, winRate: rate(wins, counted.length), byCharacter }
}
