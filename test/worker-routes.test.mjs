import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { get as httpGet } from 'node:http'
import { get as httpsGet } from 'node:https'
import { test } from 'vitest'
import { z } from 'zod'
import { informationPageSlugs } from '../src/lib/information-pages.ts'

const origin = process.env.WORKER_PREVIEW_URL ?? 'http://127.0.0.1:4179'

// The Node.js build has no prerendered documents or Workers asset headers.
const isNodeRuntime = process.env.TEST_RUNTIME === 'node'
const workerOnly = test.skipIf(isNodeRuntime)

test('public GitHub API responses match the OpenAPI contract', async () => {
  const { paths } = await fetch(new URL('/openapi.json', origin)).then((response) =>
    response.json(),
  )

  for (const [path, { get }] of Object.entries(paths)) {
    for (const { content } of Object.values(get.responses)) {
      for (const { schema, example } of Object.values(content)) {
        z.fromJSONSchema(schema).parse(example)
      }
    }

    const response = await fetch(new URL(path, origin))
    const mediaType = response.headers.get('content-type')?.split(';')[0]
    const contract = get.responses[response.status]?.content[mediaType]
    assert.ok(contract, `${path} returned undocumented ${response.status} ${mediaType}`)
    z.fromJSONSchema(contract.schema).parse(await response.json())
  }
})

const cases = [
  {
    name: 'unprefixed English homepage',
    path: '/',
    status: 200,
    language: 'en',
    htmlLang: 'en',
    static: true,
    vary: true,
    body: /<h1[^>]*>Guany<\/h1>/,
  },
  {
    name: 'Chinese browser redirect',
    path: '/',
    status: 307,
    language: 'zh-CN,en;q=0.8',
    location: '/zh',
  },
  {
    name: 'language preference priority',
    path: '/',
    status: 200,
    language: 'zh-CN',
    cookie: 'PARAGLIDE_LOCALE=en',
    htmlLang: 'en',
  },
  {
    name: 'language preference redirect',
    path: '/',
    status: 307,
    cookie: 'PARAGLIDE_LOCALE=zh',
    location: '/zh',
  },
  {
    name: 'the Chinese homepage records a preference for an English browser',
    path: '/zh',
    status: 200,
    language: 'en',
    htmlLang: 'zh',
    setCookie: 'PARAGLIDE_LOCALE=zh',
    body: /<h1[^>]*>Guany<\/h1>/,
  },
  {
    name: 'explicit Chinese URL overrides an English cookie',
    path: '/zh/projects',
    status: 200,
    cookie: 'PARAGLIDE_LOCALE=en',
    htmlLang: 'zh',
    setCookie: 'PARAGLIDE_LOCALE=zh',
    body: /<h1[^>]*>项目<\/h1>/,
  },
  {
    name: 'localized trailing slash redirect records the language preference',
    path: '/zh/projects/',
    status: 307,
    fetchDestination: 'document',
    location: '/zh/projects',
    setCookie: 'PARAGLIDE_LOCALE=zh',
  },
  { name: 'unrecognized English alias path', path: '/en/no-such-route', status: 404 },
  { name: 'locale prefixes are case-sensitive', path: '/ZH/projects', status: 404 },
  {
    name: 'canonical English query preservation',
    path: '/en/projects?keyword=guany',
    status: 307,
    location: '/projects?keyword=guany',
  },
  {
    name: 'Chinese docs index redirect',
    path: '/zh/docs',
    status: 307,
    location: '/zh/docs/getting-started',
  },
  {
    name: 'English docs index redirect',
    path: '/docs',
    status: 307,
    location: '/docs/getting-started',
  },
  {
    name: 'document request combines the Chinese docs index and trailing slash redirect',
    path: '/docs/?keyword=herdr&topic=ssh',
    language: 'zh-CN',
    fetchDestination: 'document',
    status: 307,
    location: '/zh/docs/getting-started?keyword=herdr&topic=ssh',
    vary: true,
  },
  {
    name: 'Chinese cookie selects the docs destination without a browser fetch destination',
    path: '/docs/',
    cookie: 'PARAGLIDE_LOCALE=zh',
    status: 307,
    location: '/zh/docs/getting-started',
  },
  {
    name: 'explicit Chinese docs index overrides the English cookie in one redirect',
    path: '/zh/docs/?keyword=herdr',
    cookie: 'PARAGLIDE_LOCALE=en',
    fetchDestination: 'document',
    status: 307,
    location: '/zh/docs/getting-started?keyword=herdr',
    setCookie: 'PARAGLIDE_LOCALE=zh',
  },
  {
    name: 'bundled document SSR',
    path: '/zh/docs/herdr',
    status: 200,
    htmlLang: 'zh',
    body: /<h1[^>]*>Herdr<\/h1>/,
  },
  {
    name: 'English raw Markdown bypasses language negotiation',
    path: '/docs/herdr.md',
    status: 200,
    language: 'zh-CN',
    markdown: 'en/docs/herdr.md',
  },
  {
    name: 'explicit English raw Markdown remains available',
    path: '/en/docs/herdr.md',
    status: 200,
    language: 'zh-CN',
    markdown: 'en/docs/herdr.md',
  },
  {
    name: 'English raw Markdown with a trailing slash bypasses language negotiation',
    path: '/docs/herdr.md/',
    language: 'zh-CN',
    fetchDestination: 'document',
    status: 200,
    markdown: 'en/docs/herdr.md',
  },
  {
    name: 'Chinese raw Markdown',
    path: '/zh/docs/herdr.md',
    status: 200,
    markdown: 'zh/docs/herdr.md',
  },
  {
    name: 'English Uses Markdown bypasses language negotiation',
    path: '/uses.md',
    status: 200,
    language: 'zh-CN',
    cookie: 'PARAGLIDE_LOCALE=zh',
    fetchDestination: 'document',
    markdown: 'en/pages/uses.md',
  },
  {
    name: 'explicit English Uses Markdown remains available',
    path: '/en/uses.md',
    status: 200,
    markdown: 'en/pages/uses.md',
  },
  {
    name: 'Chinese Uses Markdown',
    path: '/zh/uses.md',
    status: 200,
    cookie: 'PARAGLIDE_LOCALE=en',
    markdown: 'zh/pages/uses.md',
  },
  { name: 'unknown Uses Markdown locale', path: '/fr/uses.md', status: 404 },
  {
    name: 'unknown localized document',
    path: '/zh/docs/unknown-document',
    status: 404,
    htmlLang: 'zh',
  },
  { name: 'unknown raw Markdown', path: '/zh/docs/unknown-document.md', status: 404 },
  { name: 'unknown raw Markdown locale', path: '/fr/docs/herdr.md', status: 404 },
  { name: 'unknown HTML locale', path: '/fr/docs/herdr', status: 404 },
  {
    name: 'dotted project slug',
    path: '/zh/projects/guany.me',
    status: 200,
    htmlLang: 'zh',
    body: /<h1[^>]*>guany\.me<\/h1>/,
  },
  {
    name: 'encoded project slug',
    path: '/projects/guany%2Eme',
    status: 200,
    htmlLang: 'en',
    body: /<h1[^>]*>guany\.me<\/h1>/,
  },
  { name: 'unknown project', path: '/projects/unknown-project', status: 404, htmlLang: 'en' },
  {
    name: 'English uses page',
    path: '/uses',
    status: 200,
    htmlLang: 'en',
    body: /<h1[^>]*>Things I Use<\/h1>/,
  },
  {
    name: 'Chinese uses page',
    path: '/zh/uses',
    status: 200,
    htmlLang: 'zh',
    body: /<h1[^>]*>我在使用的东西<\/h1>/,
  },
  {
    name: 'uses locale redirect',
    path: '/uses',
    language: 'zh-CN',
    status: 307,
    location: '/zh/uses',
  },
  {
    name: 'uses page combines the locale and trailing slash redirect',
    path: '/uses/?source=docs',
    language: 'zh-CN',
    fetchDestination: 'document',
    status: 307,
    location: '/zh/uses?source=docs',
  },
  {
    name: 'retired remote Markdown preview',
    path: '/md?url=https%3A%2F%2Fexample.com',
    language: 'zh-CN',
    status: 404,
  },
  { name: 'retired Chinese remote Markdown preview', path: '/zh/md', status: 404 },
  {
    name: 'retired email verification page',
    path: '/auth/verified',
    language: 'zh-CN',
    status: 404,
  },
  { name: 'retired Chinese email verification page', path: '/zh/auth/verified', status: 404 },
  {
    name: 'English llms index',
    path: '/llms.txt',
    status: 200,
    body: /https:\/\/guany\.me\/docs\/herdr/,
  },
  {
    name: 'llms index links to English and Chinese Uses Markdown',
    path: '/llms.txt',
    status: 200,
    body: /\]\(https:\/\/guany\.me\/uses\.md\)[^\n]*\n- \[[^\]]+\]\(https:\/\/guany\.me\/zh\/uses\.md\)/,
  },
  { name: 'full llms export', path: '/llms-full.txt', status: 200, body: /Herdr App/ },
  {
    name: 'robots',
    path: '/robots.txt',
    status: 200,
    body: /Sitemap: https:\/\/guany\.me\/sitemap\.xml/,
  },
  {
    name: 'security contact file serves UTF-8 text',
    path: '/.well-known/security.txt',
    status: 200,
    media: 'text/plain; charset=utf-8',
    body: /Contact: mailto:/,
  },
  {
    name: 'security contact file supports HEAD',
    method: 'HEAD',
    path: '/.well-known/security.txt',
    status: 200,
    media: 'text/plain; charset=utf-8',
  },
  { name: 'platform headers file is private', path: '/_headers', status: 404 },
  { name: 'sitemap', path: '/sitemap.xml', status: 200, body: /https:\/\/guany\.me\/zh\/uses/ },
  { name: 'web manifest', path: '/manifest.webmanifest', status: 200, body: /"start_url":\s*"\/"/ },
  {
    name: 'static avatar skips locale negotiation',
    path: '/avatar.png',
    status: 200,
    language: 'zh-CN',
    media: 'image/png',
  },
  {
    name: 'localized language menu trigger renders on the projects page',
    path: '/zh/projects?keyword=guany',
    status: 200,
    htmlLang: 'zh',
    body: /<button(?=[^>]*aria-label="语言")(?=[^>]*aria-haspopup="menu")/,
  },
]

for (const scenario of cases) {
  test(scenario.name, async () => {
    const response = await fetch(new URL(scenario.path, origin), {
      method: scenario.method,
      redirect: 'manual',
      headers: {
        'Accept-Language': scenario.language ?? 'en',
        ...(scenario.cookie ? { Cookie: scenario.cookie } : {}),
        ...(scenario.fetchDestination ? { 'Sec-Fetch-Dest': scenario.fetchDestination } : {}),
      },
    })

    assert.equal(response.status, scenario.status)
    assert.equal(response.headers.get('location'), scenario.location ?? null)
    if (scenario.htmlLang) assert.match(response.headers.get('content-type') ?? '', /^text\/html\b/)
    if (scenario.media) assert.equal(response.headers.get('content-type'), scenario.media)
    if (scenario.static && !isNodeRuntime)
      assert.equal(response.headers.get('x-html-cache'), 'STATIC')
    if (scenario.vary) assert.match(response.headers.get('vary') ?? '', /Accept-Language, Cookie/i)
    if (scenario.setCookie) {
      assert.ok(response.headers.get('set-cookie')?.startsWith(scenario.setCookie))
      assert.match(response.headers.get('cache-control') ?? '', /private, no-store/)
    }
    if (scenario.markdown) {
      const source = await readFile(
        new URL(`../content/${scenario.markdown}`, import.meta.url),
        'utf8',
      )
      const frontmatterEnd = source.indexOf('\n---', 3)
      assert.match(response.headers.get('content-type') ?? '', /^text\/markdown\b/)
      assert.equal(await response.text(), source.slice(frontmatterEnd + 4).trimStart())
    } else if (scenario.htmlLang || scenario.body) {
      const body = await response.text()
      if (scenario.htmlLang) assert.match(body, new RegExp(`<html lang="${scenario.htmlLang}"[ >]`))
      if (scenario.body) assert.match(body, scenario.body)
    }
  })
}

test('every public Markdown document is selected by URL and leaves language preference unchanged', async () => {
  for (const locale of ['en', 'zh']) {
    const directory = new URL(`../content/${locale}/docs/`, import.meta.url)
    const docs = (await readdir(directory)).filter((name) => name.endsWith('.md'))
    const documents = [
      ...docs.map((name) => ({ path: `docs/${name}`, source: new URL(name, directory) })),
      { path: 'uses.md', source: new URL('../pages/uses.md', directory) },
    ]
    const opposite = locale === 'en' ? 'zh' : 'en'
    const prefixes = locale === 'en' ? ['', '/en'] : ['/zh']

    for (const { path, source } of documents) {
      const markdown = (await readFile(source, 'utf8')).replace(
        /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/,
        '',
      )
      for (const prefix of prefixes) {
        const url = new URL(`${prefix}/${path}`, origin)
        const response = await fetch(url, {
          redirect: 'manual',
          headers: {
            'Accept-Language': opposite,
            Cookie: `PARAGLIDE_LOCALE=${opposite}`,
            'Sec-Fetch-Dest': 'document',
          },
        })
        assert.equal(response.status, 200, url.pathname)
        assert.equal(
          response.headers.get('content-type'),
          'text/markdown; charset=utf-8',
          url.pathname,
        )
        assert.equal(response.headers.get('set-cookie'), null, url.pathname)
        assert.equal(await response.text(), markdown.trimStart(), url.pathname)
      }
    }
  }
})

workerOnly('Chinese pages honor the path without storing a language preference', async () => {
  for (const path of ['/zh', '/zh/uses']) {
    const url = new URL(path, origin)
    const get = url.protocol === 'https:' ? httpsGet : httpGet
    for (const headers of [{}, { 'Accept-Language': '*' }, { Cookie: 'PARAGLIDE_LOCALE=en' }]) {
      const response = await new Promise((resolve, reject) =>
        get(url, { headers }, resolve).on('error', reject),
      )
      assert.equal(response.statusCode, 200, path)
      assert.equal(response.headers['x-html-cache'], 'STATIC', path)
      assert.equal(response.headers['set-cookie'], undefined, path)
      let html = ''
      for await (const chunk of response.setEncoding('utf8')) html += chunk
      assert.match(html, /<html lang="zh"[ >]/)
      if (path === '/zh') assert.match(html, /<h1[^>]*>Guany<\/h1>/)
    }
  }
})

test('direct project search links keep the keyword as literal text', async () => {
  const keywords = [
    '123',
    '1e3',
    '9007199254740993',
    'true',
    'null',
    '[1]',
    '{"x":1}',
    '"guany"',
    'a&b c',
  ]
  const escapeHtml = (value) =>
    value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
  const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

  for (const keyword of keywords) {
    const url = new URL('/projects', origin)
    url.searchParams.set('keyword', keyword)
    const response = await fetch(url, { headers: { 'Accept-Language': 'en' } })

    assert.equal(response.status, 200, keyword)
    assert.equal(response.headers.get('x-html-cache'), null, keyword)
    assert.match(response.headers.get('content-type') ?? '', /^text\/html\b/)
    const body = await response.text()
    const value = escapeRegExp(escapeHtml(keyword))
    assert.match(
      body,
      new RegExp(`<input(?=[^>]*name="keyword")(?=[^>]*value="${value}")`),
      keyword,
    )
  }
})

workerOnly('fingerprinted assets stay fresh in the browser', async () => {
  const home = await fetch(new URL('/uses', origin), { headers: { 'Accept-Language': 'en' } })
  const html = await home.text()
  const preload = html.match(/<link rel="preload" as="style" href="([^"]+)"/)
  assert.ok(preload)
  const stylesheet = html.indexOf(`<link rel="stylesheet" href="${preload[1]}"`)
  assert.ok(stylesheet > html.indexOf(preload[0]))
  const path = html.match(/href="(\/assets\/[^"]+-[A-Za-z0-9_-]{8}\.css)"/)?.[1]
  assert.ok(path)
  const asset = await fetch(new URL(path, origin))
  assert.equal(asset.status, 200)
  assert.equal(asset.headers.get('cache-control'), 'public, max-age=31536000, immutable')

  const avatar = await fetch(new URL('/avatar.png', origin))
  assert.equal(avatar.status, 200)
  assert.doesNotMatch(avatar.headers.get('cache-control') ?? '', /immutable/)
})

workerOnly('prerendered HTML keeps language preference and cookies isolated', async () => {
  for (const [path, locale] of [
    ['/', 'en'],
    ['/zh', 'zh'],
    ['/uses', 'en'],
    ['/zh/uses', 'zh'],
  ]) {
    const url = new URL(path, origin)
    const headers = { 'Accept-Language': locale }
    const cached = await fetch(url, { headers })
    assert.equal(cached.status, 200)
    assert.equal(cached.headers.get('x-html-cache'), 'STATIC')
    assert.match(await cached.text(), new RegExp(`<html lang="${locale}"[ >]`))
    assert.equal(cached.headers.get('set-cookie'), null)
    assert.match(
      cached.headers.get('cache-control') ?? '',
      /^public, max-age=0, must-revalidate, no-transform$/,
    )
    assert.match(cached.headers.get('vary') ?? '', /Accept-Language, Cookie/i)

    const preference = await fetch(url, {
      headers: { ...headers, Cookie: `PARAGLIDE_LOCALE=${locale}` },
    })
    assert.equal(preference.headers.get('x-html-cache'), 'STATIC')
    const privateRequest = await fetch(url, {
      headers: { ...headers, Cookie: `PARAGLIDE_LOCALE=${locale}; session=sample` },
    })
    assert.equal(privateRequest.headers.get('x-html-cache'), null)
    assert.match(privateRequest.headers.get('cache-control') ?? '', /private, no-store/)
  }

  const redirect = await fetch(new URL('/uses', origin), {
    redirect: 'manual',
    headers: { 'Accept-Language': 'zh' },
  })
  assert.equal(redirect.status, 307)
  assert.equal(redirect.headers.get('location'), '/zh/uses')
  assert.equal(redirect.headers.get('x-html-cache'), null)

  const initial = await fetch(new URL('/zh/uses', origin), { headers: { 'Accept-Language': 'en' } })
  assert.match(initial.headers.get('set-cookie') ?? '', /^PARAGLIDE_LOCALE=zh/)
  assert.match(initial.headers.get('cache-control') ?? '', /private, no-store/)
  assert.equal(initial.headers.get('x-html-cache'), null)

  for (const internalPath of [
    '/__prerender/uses',
    '/__prerender/uses.html',
    '/__prerender/index.html',
    '/__prerender/zh.html',
  ]) {
    const internal = await fetch(new URL(internalPath, origin), { redirect: 'manual' })
    assert.equal(internal.status, 404, internalPath)
  }
})

test('the English alias stays English after its redirect', async () => {
  const headers = {
    'Accept-Language': 'zh-CN',
    'Sec-Fetch-Dest': 'document',
    Cookie: 'PARAGLIDE_LOCALE=zh',
  }
  const alias = await fetch(new URL('/en/projects?keyword=guany', origin), {
    redirect: 'manual',
    headers,
  })
  assert.equal(alias.status, 307)
  const location = alias.headers.get('location')
  assert.equal(location, '/projects?keyword=guany')
  const preference = alias.headers.get('set-cookie')?.split(';')[0]
  assert.equal(preference, 'PARAGLIDE_LOCALE=en')

  const canonical = await fetch(new URL(location, origin), {
    redirect: 'manual',
    headers: { ...headers, Cookie: preference },
  })
  assert.equal(canonical.status, 200)
  const body = await canonical.text()
  assert.match(body, /<html lang="en"[ >]/)
  assert.match(body, /<h1[^>]*>Projects<\/h1>/)
})

test('the English docs index alias reaches the English document in one redirect', async () => {
  const headers = {
    'Accept-Language': 'zh-CN',
    'Sec-Fetch-Dest': 'document',
    Cookie: 'PARAGLIDE_LOCALE=zh',
  }
  const response = await fetch(new URL('/en/docs/?keyword=herdr', origin), {
    redirect: 'manual',
    headers,
  })
  assert.equal(response.status, 307)
  const location = response.headers.get('location')
  assert.equal(location, '/docs/getting-started?keyword=herdr')
  const preference = response.headers.get('set-cookie')?.split(';')[0]
  assert.equal(preference, 'PARAGLIDE_LOCALE=en')
  assert.match(response.headers.get('cache-control') ?? '', /private, no-store/)

  const document = await fetch(new URL(location, origin), {
    redirect: 'manual',
    headers: { ...headers, Cookie: preference },
  })
  assert.equal(document.status, 200)
  assert.match(await document.text(), /<html lang="en"[ >]/)
})

workerOnly(
  'homepage renders the profile and localized projects without router hydration',
  async () => {
    const snapshot = JSON.parse(
      await readFile(
        new URL('../content/home-snapshot.generated.json', import.meta.url),
        'utf8',
      ).catch(() => readFile(new URL('../content/home-snapshot.json', import.meta.url), 'utf8')),
    )

    for (const [path, locale] of [
      ['/', 'en'],
      ['/zh', 'zh'],
    ]) {
      const headers = { 'Accept-Language': locale }
      const response = await fetch(new URL(path, origin), { headers })
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('x-html-cache'), 'STATIC')
      assert.equal(response.headers.get('set-cookie'), null)
      const html = await response.text()
      const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]
      assert.ok(main)
      if (snapshot.profile.bio) assert.ok(main.includes(snapshot.profile.bio))
      for (const project of snapshot[locale].slice(0, 6)) {
        assert.ok(main.includes(project.name), project.name)
        const description = project.tagline ?? project.description
        if (description)
          assert.ok(
            main.includes(
              description
                .replaceAll('&', '&amp;')
                .replaceAll('<', '&lt;')
                .replaceAll('>', '&gt;')
                .replaceAll('"', '&quot;')
                .replaceAll("'", '&#x27;'),
            ),
          )
      }
      assert.doesNotMatch(
        html,
        /modulepreload|data-tsr-stream-part|\$tsr-stream-boundary|type="module"[^>]+src=/,
      )
      assert.doesNotMatch(main, /animate-pulse/)
      assert.match(html, /rel="preload" as="style" href="\/assets\/[^"]+\.css"/)
      assert.match(html, /requestIdleCallback\(load/)
      assert.match(html, /data-home-theme/)
      assert.match(html, /<button\b(?=[^>]*\bpopovertarget=)(?=[^>]*\bdata-home-menu=)/i)
      assert.match(main, new RegExp(`<img\\b[^>]*data-home-wallpaper="${locale}"`))
      assert.match(main, /<img\b[^>]*data-home-wallpaper-pending=""/)
      assert.ok(main.includes(`src="/api/hero-background?locale=${locale}&amp;format=image"`))
      assert.match(
        main,
        /srcSet="[^"]+width=800 800w,[^"]+width=1280 1280w,[^"]+width=1920 1920w"/i,
      )
      const mobileSource = main.match(/<picture><source\b[^>]*>/i)?.[0]
      assert.ok(mobileSource)
      assert.match(
        mobileSource,
        /media="\(max-width: 767px\), \(max-width: 1023px\) and \(pointer: coarse\)"/,
      )
      assert.match(mobileSource, /srcSet="[^"]+width=800 800w,[^"]+width=1280 1280w"/i)
      assert.doesNotMatch(mobileSource, /1920/)
      assert.doesNotMatch(main, /\bsrc="https:\/\/www\.bing\.com\//)

      const etag = response.headers.get('etag')
      assert.ok(etag)
      const conditional = await fetch(new URL(path, origin), {
        headers: { ...headers, 'If-None-Match': etag },
      })
      assert.equal(conditional.status, 304)
      assert.equal(conditional.headers.get('x-html-cache'), 'STATIC')
      const privateRequest = await fetch(new URL(path, origin), {
        headers: { ...headers, Cookie: 'session=sample', 'If-None-Match': etag },
      })
      assert.equal(privateRequest.status, 200)
      assert.equal(privateRequest.headers.get('x-html-cache'), null)
      assert.match(privateRequest.headers.get('cache-control') ?? '', /private, no-store/)
    }
  },
)

workerOnly('project index ships static HTML that keeps its interactive filter', async () => {
  for (const [path, locale] of [
    ['/projects', 'en'],
    ['/zh/projects', 'zh'],
  ]) {
    const response = await fetch(new URL(path, origin), { headers: { 'Accept-Language': locale } })
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('x-html-cache'), 'STATIC')
    const html = await response.text()
    assert.match(html, new RegExp(`<html lang="${locale}"[ >]`))
    assert.match(html, /<article\b/)
    assert.match(html, /type="module"/)
    assert.doesNotMatch(html, /data-home-menu=/)
  }
})

test('pages, API responses, and assets send security headers', async () => {
  for (const path of ['/', '/projects?keyword=guany', '/docs/herdr', '/llms.txt', '/avatar.png']) {
    const { headers } = await fetch(new URL(path, origin), { headers: { 'Accept-Language': 'en' } })
    if (path !== '/avatar.png' || !isNodeRuntime) {
      assert.match(headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/, path)
    }
    assert.equal(headers.get('x-frame-options'), 'DENY', path)
    assert.equal(headers.get('x-content-type-options'), 'nosniff', path)
    assert.equal(headers.get('referrer-policy'), 'strict-origin-when-cross-origin', path)
    assert.match(headers.get('permissions-policy') ?? '', /camera=\(\)/, path)
  }
})

test('analytics reports go to this site', async () => {
  const html = await (await fetch(origin, { headers: { 'Accept-Language': 'en' } })).text()
  assert.match(html, /"send":\{"to":"\/cdn-cgi\/rum"\}/)
})

test('script policies match every executable inline script', async () => {
  for (const path of [
    '/',
    '/zh/uses',
    '/projects',
    '/projects?keyword=guany',
    '/docs/herdr',
    '/docs/herdr',
    '/projects/guany.me',
  ]) {
    const response = await fetch(new URL(path, origin), {
      headers: { 'Accept-Language': path.startsWith('/zh') ? 'zh' : 'en' },
    })
    const policy = response.headers.get('content-security-policy') ?? ''
    const sources = policy.match(/script-src ([^;]+)/)?.[1]
    assert.ok(sources, path)
    assert.doesNotMatch(policy, /,|unsafe-(?:inline|eval)/, path)
    const nonce = sources.match(/'nonce-([^']+)'/)?.[1]
    if (response.headers.get('x-html-cache')?.match(/STATIC|HIT/)) assert.equal(nonce, undefined)
    let inline = 0
    for (const [, attributes, script] of (await response.text()).matchAll(
      /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
    )) {
      if (!script || /\ssrc=|\stype="application\/(?:ld\+)?json"/i.test(attributes)) continue
      inline++
      const hash = createHash('sha256').update(script).digest('base64')
      assert.ok(
        (nonce && attributes.includes(`nonce="${nonce}"`)) || sources.includes(`'sha256-${hash}'`),
        `${path}: ${script.slice(0, 80)}`,
      )
    }
    assert.ok(inline > 0, path)
  }
})

test('homepage wallpaper endpoint accepts only supported locales', async () => {
  const invalid = await fetch(new URL('/api/hero-background?locale=invalid', origin))
  assert.equal(invalid.status, 400)
})

workerOnly('Uses ships compressed static HTML with a native copy control', async () => {
  const url = new URL('/uses', origin)
  const identity = await fetch(url, {
    headers: { 'Accept-Language': 'en', 'Accept-Encoding': 'gzip;q=0, identity' },
  })
  const gzip = await fetch(url, { headers: { 'Accept-Language': 'en', 'Accept-Encoding': 'gzip' } })
  assert.equal(identity.headers.get('content-encoding'), null)
  assert.equal(gzip.headers.get('content-encoding'), 'gzip')
  assert.match(gzip.headers.get('vary') ?? '', /Accept-Encoding/i)
  const html = await gzip.text()
  assert.equal(html, await identity.text())
  assert.match(html, /data-copy-markdown=/)
  assert.doesNotMatch(html, /modulepreload|data-tsr-stream-part/)
})

test('negotiates Markdown without replacing public HTML or the 404 status', async () => {
  for (const [path, status] of [
    ['/', 200],
    ['/markdown-missing-page-example', 404],
  ]) {
    const url = new URL(path, origin)
    const markdown = await fetch(url, { headers: { Accept: 'text/markdown' } })
    assert.equal(markdown.status, status)
    assert.match(markdown.headers.get('content-type') ?? '', /^text\/markdown/)
    assert.ok(
      markdown.headers
        .get('vary')
        ?.split(/, */)
        .some((value) => value.toLowerCase() === 'accept'),
    )
    assert.match(
      await markdown.text(),
      status === 200 ? /^# Guany/m : /\[sitemap\]\(\/sitemap\.xml\)/,
    )
    const html = await fetch(url, { headers: { Accept: 'text/markdown;q=0, text/html' } })
    assert.equal(html.status, status)
    assert.match(html.headers.get('content-type') ?? '', /^text\/html/)
  }
})

const infoPages = informationPageSlugs.map((slug) => '/' + slug)

test.each(infoPages)('%s negotiates language like the homepage', async (path) => {
  const visit = (pathname, headers) =>
    fetch(new URL(pathname, origin), { headers, redirect: 'manual' })

  for (const headers of [
    { 'Accept-Language': 'zh-CN' },
    { 'Accept-Language': 'en', Cookie: 'PARAGLIDE_LOCALE=zh' },
  ]) {
    const response = await visit(path, headers)
    assert.equal(response.status, 307)
    assert.equal(response.headers.get('location'), '/zh' + path)
    assert.match(response.headers.get('vary') ?? '', /Accept-Language, Cookie/i)
    await response.body?.cancel()
  }

  for (const headers of [{}, { 'Accept-Language': 'zh-CN', Cookie: 'PARAGLIDE_LOCALE=en' }]) {
    const response = await visit(path, headers)
    assert.equal(response.status, 200)
    assert.match(await response.text(), /<html lang="en"[ >]/)
  }

  const explicitChinese = await visit('/zh' + path, {
    'Accept-Language': 'en',
    Cookie: 'PARAGLIDE_LOCALE=en',
  })
  assert.equal(explicitChinese.status, 200)
  assert.match(await explicitChinese.text(), /<html lang="zh"[ >]/)
})

test('publishes site information and a discoverable API reference', async () => {
  for (const path of [
    '/about',
    '/contact',
    '/privacy',
    '/api-docs',
    '/zh/privacy',
    '/zh/api-docs',
  ]) {
    const response = await fetch(new URL(path, origin), { headers: { Accept: 'text/markdown' } })
    assert.equal(response.status, 200, path)
    assert.match(response.headers.get('content-type') ?? '', /^text\/markdown/, path)
    const markdown = await response.text()
    assert.match(markdown, /^# /m, path)
    if (path.endsWith('/api-docs')) assert.match(markdown, /openapi\.json/, path)
  }
  const response = await fetch(new URL('/api/missing-public-endpoint', origin), {
    headers: { Accept: 'application/json' },
  })
  assert.equal(response.status, 404)
  assert.match(response.headers.get('content-type') ?? '', /^application\/problem\+json/)
  assert.equal((await response.json()).code, 'api_route_not_found')
})
