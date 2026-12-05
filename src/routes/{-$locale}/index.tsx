import { createFileRoute } from '@tanstack/react-router'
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
      <section className="mx-auto max-w-3xl space-y-4 px-5 pt-12">
        <h2 className="text-2xl font-semibold tracking-tight">
          {m.home_intro_title({}, { locale })}
        </h2>
        <p className="leading-relaxed text-muted-foreground">{m.home_intro_body({}, { locale })}</p>
        <p className="leading-relaxed text-muted-foreground">
          {m.home_intro_examples({}, { locale })}
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <a className="underline underline-offset-4" href={prefix + '/docs'}>
            {m.nav_docs({}, { locale })}
          </a>
          <a className="underline underline-offset-4" href={prefix + '/uses'}>
            {m.uses_title({}, { locale })}
          </a>
          <a className="underline underline-offset-4" href={prefix + '/api-docs'}>
            {m.home_intro_api({}, { locale })}
          </a>
        </div>
      </section>
      <section className="px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="animate-fade-in-up mb-10 text-center text-2xl font-semibold">
            {m.home_my_projects({}, { locale })}
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {snapshot[locale].slice(0, 6).map((repo, index) => (
              <ProjectCard key={repo.id} repo={repo} locale={locale} featuredIndex={index} />
            ))}
          </div>
        </div>
      </section>
      <SiteFooter locale={locale} copyrightYear={copyrightYear} avatar="/images/avatar-256.webp" />
    </>
  )
}
