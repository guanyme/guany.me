import { withMarkdown } from './server/markdown-response'
import { staticRenderHeader } from '#/lib/public-documents'
import { withSecurityHeaders } from '#/lib/security-headers'
import { servePublicHtml } from '#/server/public-html-cache.server'
import { withRuntimeEnvironment } from '#/server/runtime-environment.server'

// Bindings and vars come from `cf workers types`. Secrets are optional locally, so declare them here.
type WorkerEnv = Env & { GITHUB_TOKEN?: string; SITE_CONFIG_URL?: string }

async function serveWebsite(request: Request, env: WorkerEnv, ctx: ExecutionContext) {
  const url = new URL(request.url)
  if (url.pathname.startsWith('/__prerender/')) {
    return new Response(null, { status: 404 })
  }
  const runtime = { ...env, waitUntil: (task: Promise<unknown>) => ctx.waitUntil(task) }
  // Only the local Vite preview used by TanStack prerender sends this header.
  if (url.hostname === 'localhost' && request.headers.get(staticRenderHeader) === '1') {
    const [{ serve }, { homeSnapshot }] = await Promise.all([
      import('./server'),
      import('#/lib/home-snapshot'),
    ])
    return serve(request, { ...runtime, projectSnapshot: homeSnapshot })
  }
  return servePublicHtml(
    request,
    env.WORKER_VERSION.id,
    runtime,
    async (request, runtime) => (await import('./server')).serve(request, runtime),
    env.ASSETS,
  )
}

export default {
  async scheduled(_controller: ScheduledController, env: WorkerEnv) {
    const { getFeaturedProjects, getUser } = await import('#/server/github.server')
    let failed = false
    const runtime = {
      ...env,
      reportRefreshFailure: () => {
        failed = true
      },
    }
    await withRuntimeEnvironment(runtime, async () => {
      await Promise.all([getUser(), getFeaturedProjects('en')])
      await getFeaturedProjects('zh')
    })
    if (failed) throw new Error('Public data refresh failed')
  },

  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext) {
    const response = await withMarkdown(
      request,
      (document) => serveWebsite(document, env, ctx),
      /^\/zh(?:\/|$)/.test(new URL(request.url).pathname),
    )
    return withSecurityHeaders(response)
  },
}
