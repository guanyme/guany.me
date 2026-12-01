import { serve } from './server'
import { servePublicHtml } from '#/server/public-html-cache.server'
import { withRuntimeEnvironment } from '#/server/runtime-environment.server'

// Bindings and vars come from `wrangler types`. Secrets are optional locally, so declare them here.
type WorkerEnv = Env & { GITHUB_TOKEN?: string; SITE_CONFIG_URL?: string }

export default {
  async scheduled(_controller: ScheduledController, env: WorkerEnv) {
    const { getFeaturedProjects, getUser } = await import('#/server/github.server')
    await withRuntimeEnvironment(env, async () => {
      const [user, projects] = await Promise.all([getUser(), getFeaturedProjects('en')])
      if (!user || !projects.length) throw new Error('Could not refresh homepage GitHub data')
      await getFeaturedProjects('zh')
    })
  },

  fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext) {
    if (new URL(request.url).pathname.startsWith('/__prerender/')) {
      return new Response(null, { status: 404 })
    }
    const runtime = { ...env, waitUntil: (task: Promise<unknown>) => ctx.waitUntil(task) }
    return servePublicHtml(request, env.WORKER_VERSION.id, runtime, serve, env.ASSETS)
  },
}
