import type { Run } from '#shared/types/run'

export const useRunFile = () => {
  return useState<{ name: string, data: Run } | null>('runFile', () => null)
}
