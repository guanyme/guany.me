import { withMarkdown } from './server/markdown-response'
import handler from '@tanstack/react-start/server-entry'
import { documentNonce, noncePolicy, withSecurityHeaders } from '#/lib/security-headers'
import { paraglideMiddleware } from '#/paraglide/server.js'

import {
  withRuntimeEnvironment,
  type RuntimeEnvironment,
} from '#/server/runtime-environment.server'

export async function serve(request: Request, runtime: RuntimeEnvironment): Promise<Response> {
  const response = await withRuntimeEnvironment(runtime, () =>
    paraglideMiddleware(request, () => handler.fetch(request)),
  )
  const nonce = documentNonce(request)
  if (!nonce || !response.headers.get('content-type')?.startsWith('text/html')) return response
  const headers = new Headers(response.headers)
  headers.set('Content-Security-Policy', noncePolicy(nonce))
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

export default {
  async fetch(request: Request): Promise<Response> {
    const runtime = {
      GITHUB_OWNER: process.env.GITHUB_OWNER,
      GITHUB_TOKEN: process.env.GITHUB_TOKEN,
      SITE_CONFIG_URL: process.env.SITE_CONFIG_URL,
    }
    return withSecurityHeaders(
      await withMarkdown(
        request,
        (document) => serve(document, runtime),
        /^\/zh(?:\/|$)/.test(new URL(request.url).pathname),
      ),
    )
  },
}
