import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import { readBuildOutput } from '@cloudflare/build-output-utils'
import { Miniflare } from 'miniflare'

const { workers } = await readBuildOutput(process.cwd())
const { config, bundleDir, assetsDir } = workers.default
const { manifest, env, assets, ...settings } = config
if (!bundleDir || !manifest || !assetsDir) throw new Error('Missing Worker bundle or assets')

const modules = await Promise.all(
  Object.entries(manifest.modules).map(async ([name, { type }]) => {
    const contents = await readFile(join(bundleDir, name))
    return [
      name,
      { type, contents: type === 'wasm' || type === 'data' ? contents : contents.toString() },
    ]
  }),
)
const varsFile = await readFile('.dev.vars', 'utf8').catch((error) => {
  if (error.code !== 'ENOENT') throw error
  return ''
})
const localVars = parseEnv(varsFile)
for (const name of ['GITHUB_TOKEN', 'SITE_CONFIG_URL']) {
  const value = process.env[name] ?? localVars[name]
  if (value) env[name] = { type: 'text', value }
}

const worker = new Miniflare({
  host: '127.0.0.1',
  port: 0,
  workers: [
    {
      config: {
        ...settings,
        env,
        manifest: {
          mainModule: manifest.mainModule,
          modulesRoot: bundleDir,
          modules: Object.fromEntries(modules),
        },
        assets: { ...assets, directory: assetsDir, hasUserWorker: true },
      },
    },
  ],
})

try {
  const url = await worker.ready
  // Use the native HTTP listener so Vite's proxy cannot decode gzip before the tests see it.
  const tests = spawn('pnpm', ['test:routes'], {
    stdio: 'inherit',
    env: { ...process.env, WORKER_PREVIEW_URL: url.href },
  })
  const [status] = await once(tests, 'exit')
  process.exitCode = status ?? 1
} finally {
  await worker.dispose()
}
