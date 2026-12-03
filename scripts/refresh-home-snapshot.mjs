import { rename, readFile, writeFile } from 'node:fs/promises'
import { getProjectCards, getRepos, getUser } from '../src/server/github.server.ts'
import { withRuntimeEnvironment } from '../src/server/runtime-environment.server.ts'
import { getHeroBackground } from '../src/server/wallpaper.server.ts'
import { homeSnapshotSchema } from '../src/types/home-snapshot.ts'

const seed = new URL('../content/home-snapshot.json', import.meta.url)
const generated = new URL('../content/home-snapshot.generated.json', import.meta.url)
const target = process.argv.includes('--save') ? seed : generated
const temp = new URL(target.href + '.' + process.pid + '.tmp')

async function readSnapshot(path) {
  return homeSnapshotSchema.parse(JSON.parse(await readFile(path, 'utf8')))
}

async function refreshSnapshot() {
  let available = true
  return withRuntimeEnvironment(
    {
      GITHUB_TOKEN: process.env.GITHUB_TOKEN,
      SITE_CONFIG_URL: process.env.SITE_CONFIG_URL,
      markPublicDataFallback: () => {
        available = false
      },
    },
    async () => {
      const repos = await getRepos()
      const [profile, en, zh, englishBackground, chineseBackground] = await Promise.all([
        getUser(),
        getProjectCards(repos, 'en'),
        getProjectCards(repos, 'zh'),
        getHeroBackground('en'),
        getHeroBackground('zh'),
      ])
      if (!available) throw new Error('Could not refresh GitHub homepage data')
      return homeSnapshotSchema.parse({
        profile,
        en,
        zh,
        backgrounds: { en: englishBackground, zh: chineseBackground },
      })
    },
  )
}

let snapshot
try {
  snapshot = await refreshSnapshot()
} catch (error) {
  if (target === seed) throw error
  snapshot = await readSnapshot(generated).catch(() => readSnapshot(seed))
  console.warn('GitHub homepage data unavailable; using the last successful snapshot.')
}
await writeFile(temp, JSON.stringify(snapshot, null, 2) + '\n')
await rename(temp, target)
