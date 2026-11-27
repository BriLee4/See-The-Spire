import { describe, expect, it } from 'vitest'
import { computeRunStats } from '#shared/utils/runStats'

const run = (character: string, win: boolean, ascension = 0, abandoned = false) =>
  ({ character, win, ascension, abandoned })

describe('computeRunStats', () => {
  it('returns zeros for no runs', () => {
    expect(computeRunStats([])).toEqual({ runs: 0, wins: 0, winRate: 0, byCharacter: [] })
  })

  it('computes win rate overall and per character', () => {
    const stats = computeRunStats([
      run('IRONCLAD', true, 8),
      run('IRONCLAD', false, 9),
      run('IRONCLAD', true, 5),
      run('DEFECT', false, 5)
    ])
    expect(stats.runs).toBe(4)
    expect(stats.wins).toBe(2)
    expect(stats.winRate).toBe(0.5)
    expect(stats.byCharacter).toEqual([
      { character: 'IRONCLAD', runs: 3, wins: 2, winRate: 2 / 3, highestAscensionWon: 8 },
      { character: 'DEFECT', runs: 1, wins: 0, winRate: 0, highestAscensionWon: null }
    ])
  })

  it('leaves abandoned runs out', () => {
    const stats = computeRunStats([run('SILENT', true), run('SILENT', false, 0, true)])
    expect(stats.runs).toBe(1)
    expect(stats.winRate).toBe(1)
  })
})
