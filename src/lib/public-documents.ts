const prerenderedDocuments = new Map([
  ['/', '/__prerender/index.html'],
  ['/zh', '/__prerender/zh.html'],
  ['/uses', '/__prerender/uses.html'],
  ['/zh/uses', '/__prerender/zh/uses.html'],
])

export function prerenderedPages() {
  return Array.from(prerenderedDocuments, ([path, outputPath]) => ({
    path,
    prerender: { outputPath, headers: { 'Accept-Language': path.startsWith('/zh') ? 'zh' : 'en' } },
  }))
}

export function publicDocumentAsset(pathname: string) {
  return prerenderedDocuments.get(pathname)
}

export function chinesePathWithoutLanguageHeader(pathname: string, headers: Headers) {
  return (pathname === '/zh' || pathname.startsWith('/zh/')) && !headers.get('Accept-Language')
}
export function acceptsGzip(header: string | null) {
  return (
    header?.split(',').some((entry) => {
      const [coding, quality] = entry.split(';')
      return (
        coding?.trim().toLowerCase() === 'gzip' &&
        (quality === undefined || Number(quality.split('=')[1]) > 0)
      )
    }) ?? false
  )
}
