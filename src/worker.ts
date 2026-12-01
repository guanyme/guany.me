import { serve } from './server'
import { servePublicHtml } from '#/server/public-html-cache.server'

// Bindings and vars come from `wrangler types`. Secrets are optional locally, so declare them here.
type WorkerEnv = Env & { GITHUB_TOKEN?: string; SITE_CONFIG_URL?: string }

export default {
  fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext) {
    const runtime = { ...env, waitUntil: (task: Promise<unknown>) => ctx.waitUntil(task) }
    return servePublicHtml(request, env.WORKER_VERSION.id, runtime, serve)
  },
}
