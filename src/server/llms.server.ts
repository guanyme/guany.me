import '@tanstack/react-start/server-only'

import { docsConfig, docItemTitle } from '#/lib/docs-config'
import { siteUrl } from '#/lib/site'
import { m } from '#/paraglide/messages.js'
import { baseLocale } from '#/paraglide/runtime.js'
import { getContent } from './docs.server'
import { getRepoReadme, getRepos } from './github.server'

const english = { locale: baseLocale }
const README_CONCURRENCY = 4

export async function getLlmsResponse({ full }: { full: boolean }) {
  const today = new Date().toISOString().slice(0, 10)
  const lines = [
    `# ${m.metadata_site_title({}, english)}`,
    '',
    '> Website with projects, docs, and uses',
    '',
    '> Author: Guany',
    `> Source: ${siteUrl}`,
    '> License: MIT',
    `> Updated: ${today}`,
    '',
    ...(full ? ['> Full text of all content below', ''] : []),
    '## When to use this site',
    '',
    'Use guany.me to find Guany’s setup guides, tooling notes, and open-source repos.',
    'For shell or editor setup, read the matching guide before suggesting commands.',
    'For a specific project, use its project page and link to the upstream repository.',
    '',
    'Every doc is also available as Markdown by appending `.md` to its URL, e.g. ' +
      `${siteUrl}/docs/zsh.md. Chinese versions live under /zh, e.g. ` +
      `${siteUrl}/zh/docs/zsh.md.`,
    '',
    '## About this site',
    '',
    entry('About', `${siteUrl}/about`, 'What the website covers.'),
    entry('Contact', `${siteUrl}/contact`, 'Where to report issues and ask questions.'),
    entry('Privacy', `${siteUrl}/privacy`, 'Site analytics, browser preferences, and contact.'),
    '',
    '## Public API',
    '',
    entry('API documentation', `${siteUrl}/api-docs`, 'Endpoints, examples, and error responses.'),
    entry(
      'OpenAPI specification',
      `${siteUrl}/openapi.json`,
      'Read the public profile and featured projects.',
    ),
    '',
    `## ${m.nav_docs({}, english)}`,
    '',
  ]

  for (const group of docsConfig) {
    if (!full) {
      const title = group.titleKey === 'guide' ? m.docs_guide : m.docs_environment
      lines.push(`### ${title({}, english)}`, '')
    }
    for (const item of group.items) {
      const doc = getContent(baseLocale, 'docs', item.slug)
      if (!doc) continue

      const source = `${siteUrl}/docs/${item.slug}.md`
      if (full) {
        const body = doc.markdown
          .trim()
          .replace(/\]\(\.\/([a-z0-9-]+)(?:#([^)]*))?\)/g, (_, slug, anchor) => {
            return `](${siteUrl}/docs/${slug}.md${anchor ? `#${anchor}` : ''})`
          })
        lines.push('---', '', `Source: ${source}`, '', body, '')
      } else {
        lines.push(entry(docItemTitle(item, baseLocale), source, doc.description))
      }
    }
    lines.push('')
  }

  const repos = await getRepos()
  if (repos.length) {
    lines.push(`## ${m.projects_title({}, english)}`, '')

    if (full) {
      const unread = repos.entries()
      const sections: string[][] = []
      async function readRemaining() {
        for (const [index, repo] of unread) {
          const readme = await getRepoReadme(repo.full_name, repo.default_branch, baseLocale)
          sections[index] = [
            '---',
            '',
            `## ${repo.name}`,
            '',
            ...(repo.description ? [repo.description, ''] : []),
            `- Repo: ${repo.html_url}`,
            ...(repo.homepage ? [`- Homepage: ${repo.homepage}`] : []),
            ...(repo.language ? [`- Language: ${repo.language}`] : []),
            `- Stars: ${repo.stargazers_count}`,
            '',
            ...(readme ? ['### README', '', readme.trim(), ''] : []),
          ]
        }
      }
      const readers = Math.min(repos.length, README_CONCURRENCY)
      await Promise.all(Array.from({ length: readers }, readRemaining))
      for (const section of sections) lines.push(...section)
    } else {
      for (const repo of repos) {
        lines.push(
          entry(
            repo.name,
            `${siteUrl}/projects/${encodeURIComponent(repo.name)}`,
            repo.description,
          ),
        )
      }
    }
    lines.push('')
  }

  const uses = getContent(baseLocale, 'pages', 'uses')
  if (uses) {
    lines.push(`## ${m.uses_title({}, english)}`, '')
    if (full) lines.push('---', '', uses.markdown.trim(), '')
    else {
      lines.push(
        entry(
          'What I use',
          `${siteUrl}/uses.md`,
          uses.description || m.uses_description({}, english),
        ),
      )
      const chineseUses = getContent('zh', 'pages', 'uses')
      if (chineseUses) {
        lines.push(entry(chineseUses.title, `${siteUrl}/zh/uses.md`, chineseUses.description))
      }
    }
  }

  if (!full) {
    lines.push(
      '',
      '## Optional',
      '',
      entry(
        'Full text',
        `${siteUrl}/llms-full.txt`,
        'All docs, projects and uses in a single file',
      ),
    )
  }

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

function entry(label: string, url: string, description?: string | null) {
  return `- [${label}](${url})${description ? `: ${description}` : ''}`
}
