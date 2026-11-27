// Pure functions for turning a Slay the Spire 2 `.run` file into the shapes the app uses.
// Nothing here touches Vue, Nuxt or the database, so the browser, the server API and
// the unit tests can all import it and get exactly the same behaviour.
import type { Run, MapPointHistory } from '../types/run'
import type { RunSummary } from '../types/runSummary'
import type { FloorSummary } from '../types/floorSummary'
import type { RunRecord } from '../types/runRecord'

export class RunParseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RunParseError'
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Checks that an unknown value has the fields the app relies on and returns it typed as a Run.
 * Throws RunParseError with a message that is safe to show to the user.
 */
export function validateRun(raw: unknown): Run {
  if (!isObject(raw)) throw new RunParseError("That file doesn't look like a Slay the Spire 2 run.")

  const players = raw.players
  if (!Array.isArray(players) || players.length === 0 || !isObject(players[0])) {
    throw new RunParseError("That file doesn't look like a Slay the Spire 2 run.")
  }
  if (!Array.isArray(raw.map_point_history)) {
    throw new RunParseError("That file doesn't look like a Slay the Spire 2 run.")
  }

  const player = players[0]
  if (typeof player.character !== 'string') throw new RunParseError('Run is missing the character.')
  if (!Array.isArray(player.deck)) throw new RunParseError('Run is missing the deck.')
  if (!Array.isArray(player.relics)) throw new RunParseError('Run is missing the relics.')
  if (typeof raw.ascension !== 'number') throw new RunParseError('Run is missing the ascension level.')
  if (typeof raw.win !== 'boolean') throw new RunParseError('Run is missing the result.')
  if (typeof raw.start_time !== 'number') throw new RunParseError('Run is missing the start time.')

  return raw as unknown as Run
}

/** Parses the text of a `.run` file. Throws RunParseError on bad JSON or a bad shape. */
export function parseRunText(text: string): Run {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new RunParseError("Couldn't read that file. Is it a valid .run file?")
  }
  return validateRun(parsed)
}

export function stripPrefix(id: string): string {
  return id.replace(/^[A-Z_]+\./, '')
}

export function countFloors(run: Run): number {
  return run.map_point_history.reduce((sum, act) => sum + act.length, 0)
}

export function calculateDamageTaken(run: Run): number {
  return run.map_point_history
    .flat()
    .flatMap(floor => floor.player_stats ?? [])
    .reduce((sum, stats) => sum + (stats.damage_taken ?? 0), 0)
}

/** What killed the player, e.g. "PHANTASMAL_GARDENERS_ELITE", or null for a win or abandon. */
export function killedBy(run: Run): string | null {
  for (const id of [run.killed_by_encounter, run.killed_by_event]) {
    if (id && id !== 'NONE.NONE') return stripPrefix(id)
  }
  return null
}

export function summarizeRun(fileName: string, run: Run): RunSummary {
  const player = run.players[0]
  if (!player) throw new RunParseError('Run has no players')

  return {
    id: fileName.replace(/\.run$/, ''),
    character: stripPrefix(player.character),
    ascension: run.ascension,
    floorReached: countFloors(run),
    deckSize: player.deck.length,
    relicCount: player.relics.length,
    win: run.win,
    damageTaken: calculateDamageTaken(run)
  }
}

/** The row we store in the D1 `runs` table (owner columns are added by the server). */
export function toRunRecord(run: Run): RunRecord {
  const player = run.players[0]
  if (!player) throw new RunParseError('Run has no players')

  return {
    seed: run.seed,
    startTime: run.start_time,
    runTime: run.run_time ?? 0,
    buildId: run.build_id ?? null,
    gameMode: run.game_mode ?? null,
    character: stripPrefix(player.character),
    ascension: run.ascension,
    floorReached: countFloors(run),
    win: run.win,
    abandoned: run.was_abandoned ?? false,
    killedBy: killedBy(run),
    deck: player.deck.map(card => ({ id: card.id, upgrades: card.current_upgrade_level ?? 0 })),
    relics: player.relics.map(relic => relic.id)
  }
}

function parseFloor(
  floor: MapPointHistory,
  actIndex: number,
  floorIndexInAct: number,
  actName: string,
  floorNumber: number
): FloorSummary {
  const stats = floor.player_stats[0]
  const room = floor.rooms[0]

  return {
    floorNumber,
    actIndex,
    actName,
    floorIndexInAct,
    mapPointType: floor.map_point_type,
    roomType: room?.room_type ?? 'unknown',
    encounterId: room?.model_id,
    monsterIds: room?.monster_ids,
    turnsTaken: room?.turns_taken ?? 0,
    currentHp: stats?.current_hp ?? 0,
    maxHp: stats?.max_hp ?? 0,
    damageTaken: stats?.damage_taken ?? 0,
    hpHealed: stats?.hp_healed ?? 0,
    currentGold: stats?.current_gold ?? 0,
    goldGained: stats?.gold_gained ?? 0,
    goldLost: stats?.gold_lost ?? 0,
    goldSpent: stats?.gold_spent ?? 0,
    goldStolen: stats?.gold_stolen ?? 0,
    cardChoices: stats?.card_choices?.map(c => ({ cardId: c.card.id, wasPicked: c.was_picked })),
    cardsGained: stats?.cards_gained?.map(c => c.id),
    cardsRemoved: stats?.cards_removed?.map(c => c.id),
    upgradedCards: stats?.upgraded_cards,
    relicChoice: stats?.relic_choices?.find(c => c.was_picked),
    potionChoices: stats?.potion_choices,
    eventChoice: stats?.event_choices?.[0]
      ? { key: stats.event_choices[0].title.key, table: stats.event_choices[0].title.table }
      : undefined,
    ancientChoice: stats?.ancient_choice?.map(a => ({ textKey: a.TextKey, wasChosen: a.was_chosen })),
    restSiteChoices: stats?.rest_site_choices
  }
}

export function parseFloors(run: Run): FloorSummary[] {
  const floors: FloorSummary[] = []
  run.map_point_history.forEach((floorsInAct, actIndex) => {
    const actName = run.acts[actIndex]?.replace(/^ACT\./, '') ?? `Act ${actIndex + 1}`
    floorsInAct.forEach((floor, floorIndexInAct) => {
      floors.push(parseFloor(floor, actIndex, floorIndexInAct, actName, floors.length + 1))
    })
  })
  return floors
}
