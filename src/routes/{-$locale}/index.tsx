import { createFileRoute } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { HeroSection } from '#/components/home/hero-section'
import { ProjectCard } from '#/components/home/project-card'
import { SiteFooter } from '#/components/layout/site-footer'
import { homeSnapshot as snapshot } from '#/lib/home-snapshot'
import { webSiteJsonLd } from '#/lib/json-ld'
import { siteHead } from '#/lib/site'
import { m } from '#/paraglide/messages.js'
import { baseLocale } from '#/paraglide/runtime.js'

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

  const background = snapshot.backgrounds[locale]
  const prefix = locale === baseLocale ? '' : '/' + locale
  return (
    <>
      <HeroSection
        locale={locale}
        user={snapshot.profile}
        backgroundUrl={background?.url}
        backgroundPosition={background?.position}
      />
      <section className="mx-auto w-full max-w-6xl px-5 pt-7 pb-10 sm:px-6 sm:pb-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">
            {m.home_my_projects({}, { locale })}
          </h2>
          <a
            className="inline-flex min-h-9 items-center gap-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            href={prefix + '/projects'}
          >
            {m.projects_title({}, { locale })}
            <ArrowRight className="size-4" aria-hidden="true" />
          </a>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {snapshot[locale].slice(0, 6).map((repo, index) => (
            <ProjectCard key={repo.id} repo={repo} locale={locale} featuredIndex={index} />
          ))}
        </div>
      </section>
      <section className="mx-auto w-full max-w-6xl px-5 pb-12 sm:px-6 sm:pb-16">
        <div className="grid items-start gap-4 border-t border-border pt-7 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] md:gap-8 md:pt-9">
          <h2 className="text-xl font-semibold tracking-tight text-balance">
            {m.home_intro_title({}, { locale })}
          </h2>
          <div className="max-w-prose space-y-3 leading-relaxed">
            <p>{m.home_intro_body({}, { locale })}</p>
            <p className="text-muted-foreground">{m.home_intro_examples({}, { locale })}</p>
            <div className="flex flex-wrap gap-x-5 text-sm">
              <a
                className="inline-flex min-h-9 items-center underline underline-offset-4"
                href={prefix + '/docs'}
              >
                {m.nav_docs({}, { locale })}
              </a>
              <a
                className="inline-flex min-h-9 items-center underline underline-offset-4"
                href={prefix + '/uses'}
              >
                {m.uses_title({}, { locale })}
              </a>
              <a
                className="inline-flex min-h-9 items-center underline underline-offset-4"
                href={prefix + '/api-docs'}
              >
                {m.home_intro_api({}, { locale })}
              </a>
            </div>
          </div>
        </div>
      </section>
      <SiteFooter locale={locale} copyrightYear={copyrightYear} avatar="/images/avatar-256.webp" />
    </>
  )
}
