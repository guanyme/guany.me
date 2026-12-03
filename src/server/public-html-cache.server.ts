import '@tanstack/react-start/server-only'
import { docsConfig } from '#/lib/docs-config'
import {
  acceptsGzip,
  chinesePathWithoutLanguageHeader,
  publicDocumentAsset,
} from '#/lib/public-documents'
import { baseLocale, cookieName, extractLocaleFromHeader } from '#/paraglide/runtime.js'
import { storedDocumentPolicy } from '#/lib/security-headers'
import type { RuntimeEnvironment } from './runtime-environment.server'

const publicPages = new Set([
  '/',
  '/uses',
  '/projects',
  ...docsConfig.flatMap(({ items }) => items.map(({ slug }) => '/docs/' + slug)),
])
const browserCache = 'public, max-age=0, must-revalidate, no-transform'
const languageVary = 'Accept-Language, Cookie'
const maxHtmlBytes = 1024 * 1024

function documentCacheKey(request: Request, version: string) {
  const { headers } = request
  const destination = headers.get('sec-fetch-dest')
  const accept = headers.get('accept')
  const url = new URL(request.url)
  if (
    !['GET', 'HEAD'].includes(request.method) ||
    url.search ||
    headers.has('authorization') ||
    headers.has('range') ||
    (destination && destination !== 'document') ||
    (accept && !/text\/html|\*\/\*/i.test(accept))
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
    !/\b(?:private|no-store)\b/i.test(headers.get('cache-control') ?? '') &&
    (headers
      .get('vary')
      ?.split(',')
      .every((name) => /^(?:accept-language|cookie)$/i.test(name.trim())) ??
      true)
  )
}

function htmlResponse(response: Response, status: 'HIT' | 'MISS' | 'STATIC', gzip = false) {
  const headers = new Headers(response.headers)
  headers.set('cache-control', browserCache)
  headers.set('vary', status === 'STATIC' ? languageVary + ', Accept-Encoding' : languageVary)
  if (gzip) {
    headers.set('content-type', 'text/html; charset=utf-8')
    headers.set('content-encoding', 'gzip')
  }
  headers.set('x-html-cache', status)
  return new Response(response.body, {
    status: response.status,
    headers,
    encodeBody: gzip ? 'manual' : 'automatic',
  })
}

async function serveUncached(
  request: Request,
  runtime: RuntimeEnvironment,
  serve: (request: Request, runtime: RuntimeEnvironment) => Promise<Response>,
) {
  const response = await serve(request, runtime)
  if (!response.headers.get('content-type')?.startsWith('text/html')) return response
  const headers = new Headers(response.headers)
  headers.set('cache-control', 'private, no-store, no-transform')
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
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
  headers.set('content-security-policy', await storedDocumentPolicy(new TextDecoder().decode(body)))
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
  if (!key || !runtime.waitUntil) return serveUncached(request, runtime, serve)

  const pathname = new URL(key.url).pathname
  const assetPath = publicDocumentAsset(pathname)
  if (assetPath) {
    const encoding = request.cf?.clientAcceptEncoding
    const gzip = acceptsGzip(
      typeof encoding === 'string' ? encoding : request.headers.get('accept-encoding'),
    )
    const asset = new URL(assetPath + (gzip ? '.gz' : ''), key.url)
    const headers = new Headers()
    const assetEtag = request.headers.get('if-none-match')
    if (assetEtag) headers.set('if-none-match', assetEtag)
    const response = await assets
      .fetch(new Request(asset, { method: request.method, headers }))
      .catch(() => undefined)
    if (response?.ok || response?.status === 304) return htmlResponse(response, 'STATIC', gzip)
  }

  if (
    request.method === 'HEAD' ||
    /\b(?:no-cache|no-store|max-age\s*=\s*0)\b/i.test(request.headers.get('cache-control') ?? '')
  ) {
    return serveUncached(request, runtime, serve)
  }

  const cache = await caches.open('public-html').catch(() => undefined)
  if (!cache) return serveUncached(request, runtime, serve)
  const hit = await cache.match(key).catch(() => undefined)
  if (hit) return htmlResponse(hit, 'HIT')

  let dataAvailable = true
  const response = await serve(request, {
    ...runtime,
    markPublicDataFallback: () => {
      dataAvailable = false
    },
  })
  if (!canStore(response)) {
    const headers = new Headers(response.headers)
    const cacheControl = headers.get('cache-control') ?? 'private, no-store'
    headers.set('cache-control', `${cacheControl}, no-transform`)
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  }
  runtime.waitUntil(
    storeHtml(cache, key, response.clone(), () => dataAvailable).catch(() => undefined),
  )
  return htmlResponse(response, 'MISS')
}
