import { Link } from '@tanstack/react-router'
import { ExternalLink, GitFork, Star } from 'lucide-react'
import { m } from '#/paraglide/messages.js'
import { baseLocale, type Locale } from '#/paraglide/runtime.js'
import type { HomeProject } from '#/types/home-snapshot'

export function ProjectCard({
  repo,
  locale,
  featuredIndex,
}: {
  repo: HomeProject
  locale: Locale
  featuredIndex?: number
}) {
  const Heading = featuredIndex === undefined ? 'h2' : 'h3'
  const animation = featuredIndex === undefined ? '' : 'animate-fade-in-up'
  return (
    <article
      className={`group project-card ${animation}`}
      style={
        featuredIndex === undefined
          ? undefined
          : { animationDelay: `${100 + featuredIndex * 50}ms` }
      }
    >
      <Link
        to="/{-$locale}/projects/$slug"
        params={{ locale: locale === baseLocale ? undefined : locale, slug: repo.name }}
        className="absolute inset-0 rounded-xl"
        aria-label={repo.name}
      />

      <div className="project-card-body">
        <div className="flex items-start justify-between gap-3">
          <Heading className="project-card-title">{repo.name}</Heading>
          <div className="flex shrink-0 items-center gap-3">
            {repo.stargazers_count > 0 && (
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <Star className="size-3.5" />
                {repo.stargazers_count}
              </span>
            )}
            {repo.forks_count > 0 && (
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <GitFork className="size-3.5" />
                {repo.forks_count}
              </span>
            )}
          </div>
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {repo.tagline ?? repo.description ?? m.projects_no_description({}, { locale })}
        </p>
      </div>

      <div className="project-card-footer">
        {repo.language ? <span className="project-card-language">{repo.language}</span> : <div />}
        {repo.homepage && (
          <a
            href={repo.homepage}
            target="_blank"
            rel="noopener noreferrer"
            className="project-card-website"
            title={m.projects_visit_website({}, { locale })}
            aria-label={m.projects_visit_website({}, { locale })}
          >
            <ExternalLink className="size-4" />
          </a>
        )}
      </div>
    </article>
  )
}
