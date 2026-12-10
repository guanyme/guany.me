import { bindings, defineConfig, triggers } from 'cf/config'

export default defineConfig(({ isPreview }) => ({
  worker: {
    name: 'guany-me',
    compatibilityDate: '2026-11-30',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: './src/worker.ts',
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
      redactQueryString: true,
      logs: { enabled: true, invocationLogs: false },
      traces: { enabled: true },
    },
    assets: {
      htmlHandling: 'none',
      runWorkerFirst: ['/__prerender/*'],
    },
    domains: ['guany.me'],
    triggers: [triggers.scheduled({ schedule: '23 * * * *' })],
    env: {
      GITHUB_OWNER: bindings.text('guanyme'),
      WORKER_VERSION: bindings.versionMetadata(),
      ASSETS: bindings.assets(),
      ...(isPreview
        ? {}
        : { PUBLIC_DATA_CACHE: bindings.kv({ id: 'da43633fbc8549658e1fe913700dc23e' }) }),
    },
  },
}))
