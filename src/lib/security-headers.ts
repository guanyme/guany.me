const basePolicy = "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'"
const beacon = 'https://static.cloudflareinsights.com/beacon.min.js'

export const securityHeaders = {
  'Content-Security-Policy': basePolicy,
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
}

const nonces = new WeakMap<Request, string>()

export function documentNonce(request: Request) {
  if (import.meta.env.DEV) return undefined
  const existing = nonces.get(request)
  if (existing) return existing
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))))
  nonces.set(request, nonce)
  return nonce
}

function scriptPolicy(sources: string[]) {
  // The analytics beacon loads a versioned path below beacon.min.js/.
  return `${basePolicy}; script-src 'self' ${[...sources, beacon, beacon + '/'].join(' ')}`
}

export function noncePolicy(nonce: string) {
  return scriptPolicy([`'nonce-${nonce}'`])
}

// Stored documents are served more than once, so they allow inline scripts by hash.
export async function storedDocumentPolicy(html: string) {
  const hashes = new Set<string>()
  for (const [, attributes, script] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!script || /\ssrc=/i.test(attributes)) continue
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(script))
    hashes.add(`'sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}'`)
  }
  return scriptPolicy([...hashes])
}

export function withSecurityHeaders(response: Response) {
  const headers = new Headers(response.headers)
  for (const [name, value] of Object.entries(securityHeaders)) {
    // A 304 must not replace the policy stored with the browser's cached document.
    if (response.status === 304 && name === 'Content-Security-Policy') continue
    if (!headers.has(name)) headers.set(name, value)
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
    // Prerendered documents are already compressed. Pass their bytes through unchanged.
    encodeBody: headers.has('Content-Encoding') ? 'manual' : 'automatic',
  })
}
