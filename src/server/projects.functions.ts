import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { locales } from '#/paraglide/runtime.js'
import type { HomeProject } from '#/types/home-snapshot'
import { getProjectCards, getRepoByName, getRepoReadme, getRepos } from './github.server'
import { getRuntimeEnvironment } from './runtime-environment.server'

const localeSchema = z.enum(locales)

export const getProjectsPage = createServerFn({ method: 'GET' })
  .validator(localeSchema)
  .handler(async ({ data: locale }): Promise<HomeProject[]> => {
    const { projectSnapshot } = getRuntimeEnvironment()
    return projectSnapshot?.[locale] ?? getProjectCards(await getRepos(), locale)
  })

export const getProjectPage = createServerFn({ method: 'GET' })
  .validator(z.object({ locale: localeSchema, slug: z.string() }))
  .handler(async ({ data: { slug, locale } }) => {
    const repos = await getRepos()
    const repo = await getRepoByName(slug, repos)
    if (repo === 'unavailable') throw new Error('GitHub repository data is temporarily unavailable')
    if (repo === null) throw notFound()
    const readme = await getRepoReadme(repo.full_name, repo.default_branch, locale)
    const index = repos.findIndex(({ id }) => id === repo.id)
    return {
      repo,
      readme,
      previous: index > 0 ? repos[index - 1].name : null,
      next: index >= 0 && index < repos.length - 1 ? repos[index + 1].name : null,
    }
  })
