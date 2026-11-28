import { serve } from './server'

// Bindings and vars come from `wrangler types`. Secrets are optional locally, so declare them here.
type WorkerEnv = Env & { GITHUB_TOKEN?: string; SITE_CONFIG_URL?: string }

export default {
  fetch(request: Request, env: WorkerEnv) {
    return serve(request, env)
  },
}
