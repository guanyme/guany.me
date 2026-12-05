type Serve = (request: Request) => Response | Promise<Response>

function acceptsMarkdown(request: Request) {
  let markdown = 0
  let html = 0
  for (const option of (request.headers.get('Accept') ?? '').split(',')) {
    const [type, ...params] = option
      .toLowerCase()
      .split(';')
      .map((part) => part.trim())
    const quality = Number(params.find((param) => param.startsWith('q='))?.slice(2) ?? '1')
    if (type === 'text/markdown') markdown = quality
    if (type === 'text/html') html = quality
  }
  return markdown > 0 && markdown <= 1 && markdown >= html
}

export async function withMarkdown(
  request: Request,
  serve: Serve,
  isChinese: boolean,
): Promise<Response> {
  const path = new URL(request.url).pathname
  if (
    !['GET', 'HEAD'].includes(request.method) ||
    /^\/api(?:\/|$)/.test(path) ||
    /\.[^/]+$/.test(path)
  ) {
    return serve(request)
  }

  const markdown = acceptsMarkdown(request)
  if (markdown) {
    const headers = new Headers(request.headers)
    headers.set('Accept', 'text/html')
    headers.set('Accept-Encoding', 'identity')
    for (const name of ['If-None-Match', 'If-Modified-Since', 'Range']) {
      headers.delete(name)
    }
    request = new Request(request.url, { method: request.method, headers, signal: request.signal })
  }

  const response = await serve(request)
  const headers = new Headers(response.headers)
  if (!headers.get('Content-Type')?.includes('text/html') && response.status !== 404) {
    return response
  }

  const vary = (headers.get('Vary') ?? '')
    .toLowerCase()
    .split(',')
    .map((value) => value.trim())
  if (!vary.includes('accept') && !vary.includes('*')) headers.append('Vary', 'Accept')
  if (!markdown || (!response.ok && response.status !== 404)) {
    const init = { status: response.status, headers, encodeBody: 'manual' as const }
    return new Response(response.body, init)
  }

  for (const name of [
    'Content-Encoding',
    'Content-Length',
    'ETag',
    'Last-Modified',
    'Accept-Ranges',
  ]) {
    headers.delete(name)
  }
  headers.set('Content-Type', 'text/markdown; charset=utf-8')
  headers.set('Cache-Control', 'private, no-store')
  if (response.status === 404) {
    await response.body?.cancel()
    const message = isChinese
      ? '# 找不到页面\n\n请检查地址，或从[站点地图](/sitemap.xml)查找公开页面。\n'
      : '# Page not found\n\nCheck the address or find a public page in the [sitemap](/sitemap.xml).\n'
    return new Response(request.method === 'HEAD' ? null : message, { status: 404, headers })
  }

  const { htmlToMarkdown } = await import('./html-to-markdown')
  const body =
    response.headers.get('Content-Encoding') === 'gzip'
      ? (response.body?.pipeThrough(new DecompressionStream('gzip')) ?? null)
      : response.body
  return new Response(await htmlToMarkdown(body), { status: response.status, headers })
}
