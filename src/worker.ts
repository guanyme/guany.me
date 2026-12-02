import { siteUrl } from '#/lib/site'
import { locales, localizeUrl } from '#/paraglide/runtime.js'
import { serve } from './server'
import { servePublicHtml } from '#/server/public-html-cache.server'
import { withRuntimeEnvironment } from '#/server/runtime-environment.server'

// Bindings and vars come from `wrangler types`. Secrets are optional locally, so declare them here.
type WorkerEnv = Env & { GITHUB_TOKEN?: string; SITE_CONFIG_URL?: string }

function serveWebsite(request: Request, env: WorkerEnv, ctx: ExecutionContext) {
  if (new URL(request.url).pathname.startsWith('/__prerender/')) {
    return new Response(null, { status: 404 })
  }
  const runtime = { ...env, waitUntil: (task: Promise<unknown>) => ctx.waitUntil(task) }
  return servePublicHtml(request, env.WORKER_VERSION.id, runtime, serve, env.ASSETS)
}

export default {
  async scheduled(_controller: ScheduledController, env: WorkerEnv, ctx: ExecutionContext) {
    const { getFeaturedProjects, getUser } = await import('#/server/github.server')
    await withRuntimeEnvironment(env, async () => {
      await Promise.all([getUser(), getFeaturedProjects('en')])
      await getFeaturedProjects('zh')
    })

    for (const locale of locales) {
      const url = localizeUrl(new URL('/', siteUrl), { locale })
      url.pathname = url.pathname.replace(/(.)\/$/, '$1')
      const request = new Request(url, { headers: { 'Accept-Language': locale } })
      const response = await serveWebsite(request, env, ctx)
      await response.body?.pipeTo(new WritableStream())
    }
  },

  fetch: serveWebsite,
}
