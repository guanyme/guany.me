import { createFileRoute } from '@tanstack/react-router'
import { HeroSection } from '#/components/home/hero-section'
import { ProjectCard } from '#/components/home/project-card'
import { SiteFooter } from '#/components/layout/site-footer'
import { webSiteJsonLd } from '#/lib/json-ld'
import { siteHead } from '#/lib/site'
import { m } from '#/paraglide/messages.js'
import { baseLocale } from '#/paraglide/runtime.js'
import seedSnapshot from '../../../content/home-snapshot.json'
import type { HomeSnapshot } from '#/types/home-snapshot'

const snapshots = import.meta.glob<HomeSnapshot>('../../../content/home-snapshot.generated.json', {
  eager: true,
  import: 'default',
})
const snapshot = snapshots['../../../content/home-snapshot.generated.json'] ?? seedSnapshot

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
  return (
    <>
      <HeroSection
        locale={locale}
        user={snapshot.profile}
        backgroundUrl={background?.url}
        backgroundPosition={background?.position}
      />
      <section className="px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="animate-fade-in-up mb-10 text-center text-2xl font-semibold">
            {m.home_my_projects({}, { locale })}
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {snapshot[locale].map((repo, index) => (
              <ProjectCard key={repo.id} repo={repo} locale={locale} featuredIndex={index} />
            ))}
          </div>
        </div>
      </section>
      <SiteFooter locale={locale} copyrightYear={copyrightYear} avatar="/images/avatar-256.webp" />
    </>
  )
}
