// @ts-check
// Uses the config that @nuxt/eslint generates in .nuxt/ (run `npm run postinstall` if it is missing).
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  {
    ignores: ['worker-configuration.d.ts', 'seed.sql']
  }
)
