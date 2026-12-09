import { configDefaults, defineConfig } from 'vitest/config'

const workerTest = 'tests/worker-routes.test.mjs'

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['tests/**/*.test.{mjs,ts}'],
          exclude: [...configDefaults.exclude, workerTest],
        },
      },
      {
        test: {
          name: 'worker',
          include: [workerTest],
          testTimeout: 60_000,
        },
      },
    ],
  },
})
