import { configDefaults, defineConfig } from 'vitest/config'

const workerTest = 'test/worker-routes.test.mjs'

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['test/**/*.test.{mjs,ts}'],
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
