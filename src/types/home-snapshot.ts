import { z } from 'zod'
import { githubRepoSchema, githubUserSchema, webUrl } from './github.ts'

export const homeProfileSchema = githubUserSchema.pick({
  bio: true,
  location: true,
  public_repos: true,
  followers: true,
})

export const homeProjectSchema = githubRepoSchema
  .pick({
    id: true,
    name: true,
    description: true,
    homepage: true,
    language: true,
    stargazers_count: true,
    forks_count: true,
  })
  .extend({ tagline: z.string().nullable() })

const homeHeroSchema = z.object({
  url: webUrl,
  position: z.string(),
})

export const homeSnapshotSchema = z.object({
  profile: homeProfileSchema,
  en: homeProjectSchema.array().min(1).max(6),
  zh: homeProjectSchema.array().min(1).max(6),
  backgrounds: z.object({ en: homeHeroSchema.nullable(), zh: homeHeroSchema.nullable() }),
})

export type HomeProfile = z.infer<typeof homeProfileSchema>
export type HomeProject = z.infer<typeof homeProjectSchema>
export type HomeSnapshot = z.infer<typeof homeSnapshotSchema>
