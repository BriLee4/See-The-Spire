import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  RunParseError,
  calculateDamageTaken,
  killedBy,
  parseFloors,
  parseRunText,
  summarizeRun,
  toRunRecord,
  validateRun
} from '#shared/utils/runParser'

// Two real runs that ship with the site as examples: a win and a loss.
const winText = readFileSync('public/data/1788790424.run', 'utf8')
const lossText = readFileSync('public/data/1788449961.run', 'utf8')

describe('parseRunText', () => {
  it('parses a real winning run', () => {
    const run = parseRunText(winText)
    expect(run.win).toBe(true)
    expect(run.players[0]?.character).toBe('CHARACTER.IRONCLAD')
  })

  it('rejects text that is not JSON', () => {
    expect(() => parseRunText('not json')).toThrow(RunParseError)
  })

  it('rejects JSON that is not a run', () => {
    expect(() => parseRunText('{"hello": "world"}')).toThrow("doesn't look like a Slay the Spire 2 run")
  })
})

describe('validateRun', () => {
  const valid = JSON.parse(winText)

  it.each([
    ['null', null],
    ['an array', []],
    ['no players', { ...valid, players: [] }],
    ['no map history', { ...valid, map_point_history: undefined }],
    ['no ascension', { ...valid, ascension: '8' }],
    ['no result', { ...valid, win: undefined }],
    ['no start time', { ...valid, start_time: undefined }],
    ['no deck', { ...valid, players: [{ ...valid.players[0], deck: undefined }] }]
  ])('rejects a run with %s', (_label, input) => {
    expect(() => validateRun(input)).toThrow(RunParseError)
  })
})

describe('summarizeRun', () => {
  it('summarizes the winning run', () => {
    const summary = summarizeRun('1788790424.run', parseRunText(winText))
    expect(summary).toMatchObject({
      id: '1788790424',
      character: 'IRONCLAD',
      ascension: 8,
      floorReached: 48,
      deckSize: 77,
      relicCount: 20,
      win: true
    })
    expect(summary.damageTaken).toBeGreaterThan(0)
  })
})

describe('toRunRecord', () => {
  it('builds the database row for a loss', () => {
    const record = toRunRecord(parseRunText(lossText))
    expect(record).toMatchObject({
      seed: 'XRMCZCEYJ8',
      startTime: 1788449961,
      character: 'DEFECT',
      ascension: 5,
      floorReached: 8,
      win: false,
      abandoned: false,
      killedBy: 'PHANTASMAL_GARDENERS_ELITE'
    })
    expect(record.deck).toHaveLength(15)
    expect(record.relics).toHaveLength(3)
  })
})

describe('killedBy', () => {
  it('is null for a win', () => {
    expect(killedBy(parseRunText(winText))).toBeNull()
  })

  it('falls back to the event when no encounter killed the player', () => {
    const run = { ...parseRunText(lossText), killed_by_encounter: 'NONE.NONE', killed_by_event: 'EVENT.SPIKES' }
    expect(killedBy(run)).toBe('SPIKES')
  })
})

describe('parseFloors', () => {
  it('numbers floors across acts and names each act', () => {
    const floors = parseFloors(parseRunText(winText))
    expect(floors).toHaveLength(48)
    expect(floors[0]).toMatchObject({ floorNumber: 1, actIndex: 0, actName: 'OVERGROWTH' })
    expect(floors.map(f => f.floorNumber)).toEqual(Array.from({ length: 48 }, (_, i) => i + 1))
  })

  it('adds up to the same damage as calculateDamageTaken', () => {
    const run = parseRunText(winText)
    const total = parseFloors(run).reduce((sum, f) => sum + f.damageTaken, 0)
    expect(total).toBe(calculateDamageTaken(run))
  })
})
