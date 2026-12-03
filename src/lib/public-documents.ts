const prerenderedDocuments = new Map([
  ['/', '/__prerender/index.html'],
  ['/zh', '/__prerender/zh.html'],
  ['/uses', '/__prerender/uses.html'],
  ['/zh/uses', '/__prerender/zh/uses.html'],
  ['/projects', '/__prerender/projects.html'],
  ['/zh/projects', '/__prerender/zh/projects.html'],
])
// The project filter needs React, so these documents keep their hydration scripts.
const hydratedDocuments = new Set(['/projects', '/zh/projects'])

export const staticRenderHeader = 'x-static-render'

export function prerenderedPages() {
  return Array.from(prerenderedDocuments, ([path, outputPath]) => ({
    path,
    prerender: {
      outputPath,
      headers: {
        'Accept-Language': path.startsWith('/zh') ? 'zh' : 'en',
        [staticRenderHeader]: '1',
      },
    },
  }))
}

export function publicDocumentAsset(pathname: string) {
  return prerenderedDocuments.get(pathname)
}

export function isScriptlessDocument(pathname: string) {
  return prerenderedDocuments.has(pathname) && !hydratedDocuments.has(pathname)
}

// `Accept-Language: *` states no preference, so it counts as a missing header.
export function chinesePathWithoutLanguageHeader(pathname: string, headers: Headers) {
  return (
    (pathname === '/zh' || pathname.startsWith('/zh/')) &&
    (headers.get('Accept-Language') || '*') === '*'
  )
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
