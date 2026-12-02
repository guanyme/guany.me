import '@tanstack/react-start/server-only'
import { docsConfig } from '#/lib/docs-config'
import { chinesePathWithoutLanguageHeader, publicDocumentAsset } from '#/lib/public-documents'
import { baseLocale, cookieName, extractLocaleFromHeader } from '#/paraglide/runtime.js'
import type { RuntimeEnvironment } from './runtime-environment.server'

const publicPages = new Set([
  '/',
  '/uses',
  ...docsConfig.flatMap(({ items }) => items.map(({ slug }) => '/docs/' + slug)),
])
const browserCache = 'private, max-age=0, must-revalidate'
const languageVary = 'Accept-Language, Cookie'
const maxHtmlBytes = 1024 * 1024

function documentCacheKey(request: Request, version: string) {
  const { headers } = request
  const destination = headers.get('sec-fetch-dest')
  const accept = headers.get('accept')
  const url = new URL(request.url)
  if (
    request.method !== 'GET' ||
    url.search ||
    headers.has('authorization') ||
    headers.has('range') ||
    (destination && destination !== 'document') ||
    (accept && !/text\/html|\*\/\*/i.test(accept)) ||
    /\b(?:no-cache|no-store|max-age\s*=\s*0)\b/i.test(headers.get('cache-control') ?? '')
  ) {
    return
  }

  const chinese = url.pathname === '/zh' || url.pathname.startsWith('/zh/')
  const path = chinese ? url.pathname.slice('/zh'.length) || '/' : url.pathname
  if (!publicPages.has(path)) return

  const locale = chinese ? 'zh' : baseLocale
  const cookie = headers.get('cookie')?.trim()
  const chinesePathWithoutLanguage = chinesePathWithoutLanguageHeader(url.pathname, headers)
  if (
    cookie
      ? cookie !== `${cookieName}=${locale}` &&
        !(chinesePathWithoutLanguage && cookie === `${cookieName}=${baseLocale}`)
      : !chinesePathWithoutLanguage && (extractLocaleFromHeader(request) ?? baseLocale) !== locale
  )
    return

  url.searchParams.set('__html_version', version)
  return new Request(url)
}

function canStore(response: Response) {
  const { headers } = response
  return (
    response.status === 200 &&
    headers.get('content-type')?.startsWith('text/html') &&
    !headers.has('set-cookie') &&
    !headers.has('content-security-policy') &&
    !/\b(?:private|no-store)\b/i.test(headers.get('cache-control') ?? '') &&
    (headers
      .get('vary')
      ?.split(',')
      .every((name) => /^(?:accept-language|cookie)$/i.test(name.trim())) ??
      true)
  )
}

function htmlResponse(response: Response, status: 'HIT' | 'MISS' | 'STATIC') {
  const headers = new Headers(response.headers)
  headers.set('cache-control', browserCache)
  headers.set('vary', languageVary)
  headers.set('x-html-cache', status)
  return new Response(response.body, { status: response.status, headers })
}

async function storeHtml(cache: Cache, key: Request, response: Response, mayStore: () => boolean) {
  if (!response.body) return
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    size += chunk.value.byteLength
    if (size > maxHtmlBytes) {
      await reader.cancel()
      return
    }
    chunks.push(chunk.value)
  }
  if (!mayStore()) return

  const body = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  const headers = new Headers(response.headers)
  headers.set('cache-control', 'public, max-age=300')
  headers.delete('vary')
  await cache.put(key, new Response(body, { headers }))
}

export async function servePublicHtml(
  request: Request,
  version: string,
  runtime: RuntimeEnvironment,
  serve: (request: Request, runtime: RuntimeEnvironment) => Promise<Response>,
  assets: Fetcher,
): Promise<Response> {
  const key = version && documentCacheKey(request, version)
  if (!key || !runtime.waitUntil) return serve(request, runtime)

  const pathname = new URL(key.url).pathname
  const assetPath = publicDocumentAsset(pathname)
  if (assetPath) {
    const asset = new URL(assetPath, key.url)
    const response = await assets.fetch(new Request(asset)).catch(() => undefined)
    if (response?.ok) return htmlResponse(response, 'STATIC')
  }

  const cache = await caches.open('public-html').catch(() => undefined)
  if (!cache) return serve(request, runtime)
  const hit = await cache.match(key).catch(() => undefined)
  if (hit) return htmlResponse(hit, 'HIT')

  let dataAvailable = true
  const response = await serve(request, {
    ...runtime,
    markPublicDataFallback: () => {
      dataAvailable = false
    },
  })
  if (!canStore(response)) return response
  runtime.waitUntil(
    storeHtml(cache, key, response.clone(), () => dataAvailable).catch(() => undefined),
  )
  return htmlResponse(response, 'MISS')
}
