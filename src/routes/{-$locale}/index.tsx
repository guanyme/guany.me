import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { HeroSection } from '#/components/home/hero-section'
import { ProjectCard } from '#/components/home/project-card'
import { SiteFooter } from '#/components/layout/site-footer'
import { webSiteJsonLd } from '#/lib/json-ld'
import { siteHead } from '#/lib/site'
import { m } from '#/paraglide/messages.js'
import { baseLocale, type Locale } from '#/paraglide/runtime.js'
import { getHomeHero, getHomeProjects } from '#/server/projects.functions'

export const Route = createFileRoute('/{-$locale}/')({
  loader: () => ({ copyrightYear: new Date().getUTCFullYear() }),
  head: ({ params }) => {
    const locale = params.locale ?? baseLocale
    const name = m.metadata_site_title({}, { locale })
    const description = m.metadata_site_description({}, { locale })
    return {
      ...siteHead({ locale, pathname: '/', description }),
      scripts: [
        {
          type: 'application/ld+json',
          children: JSON.stringify(webSiteJsonLd({ name, description, locale })).replace(
            /</g,
            '\\u003c',
          ),
        },
      ],
    }
  },
  component: Home,
})

function Home() {
  const { locale } = Route.useRouteContext()
  const { copyrightYear } = Route.useLoaderData()

  return <HomeContent key={locale} locale={locale} copyrightYear={copyrightYear} />
}

function HomeContent({ locale, copyrightYear }: { locale: Locale; copyrightYear: number }) {
  const [hero, setHero] = useState<Awaited<ReturnType<typeof getHomeHero>>>()
  const [projects, setProjects] = useState<Awaited<ReturnType<typeof getHomeProjects>>>()

  useEffect(() => {
    let active = true
    void getHomeHero({ data: locale }).then(
      (data) => {
        if (active) setHero(data)
      },
      () => {},
    )
    void getHomeProjects({ data: locale }).then(
      (data) => {
        if (active) setProjects(data)
      },
      () => {
        if (active) setProjects([])
      },
    )
    return () => {
      active = false
    }
  }, [locale])

  return (
    <>
      <HeroSection
        locale={locale}
        user={hero?.user ?? null}
        backgroundUrl={hero?.hero?.url}
        backgroundPosition={hero?.hero?.position}
      />
      <section className="px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="animate-fade-in-up mb-10 text-center text-2xl font-semibold">
            {m.home_my_projects({}, { locale })}
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projects ? (
              projects.map((repo, index) => (
                <ProjectCard key={repo.id} repo={repo} locale={locale} featuredIndex={index} />
              ))
            ) : (
              <ProjectsSkeleton />
            )}
          </div>
        </div>
      </section>
      <SiteFooter
        locale={locale}
        copyrightYear={hero?.copyrightYear ?? copyrightYear}
        avatar="/avatar.png"
      />
    </>
  )
}

function ProjectsSkeleton() {
  return Array.from({ length: 6 }, (_, index) => (
    <div key={index} className="h-48 animate-pulse rounded-lg bg-muted" />
  ))
}
