// A run as stored in D1. Mirrors the columns in migrations/0001_users_and_runs.sql.
export interface RunRecord {
  seed: string
  startTime: number // unix seconds, from the .run file
  runTime: number // seconds
  buildId: string | null
  gameMode: string | null
  character: string // e.g. "IRONCLAD"
  ascension: number
  floorReached: number
  win: boolean
  abandoned: boolean
  killedBy: string | null
  deck: { id: string, upgrades: number }[]
  relics: string[]
}
