import { Link, Outlet, createFileRoute, useLocation } from '@tanstack/react-router'
import { Languages } from 'lucide-react'
import { HomeMenu, homeMenuLink } from '#/components/home/home-menu'
import { isScriptlessDocument } from '#/lib/public-documents'
import { SiteFooter } from '#/components/layout/site-footer'
import { SiteHeader } from '#/components/layout/site-header'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { m } from '#/paraglide/messages.js'
import {
  baseLocale,
  cookieMaxAge,
  cookieName,
  isLocale,
  locales,
  setLocale,
} from '#/paraglide/runtime.js'

export const Route = createFileRoute('/{-$locale}')({
  params: {
    parse: ({ locale }) => {
      if (locale !== undefined && !isLocale(locale)) return false
      return { locale }
    },
  },
  beforeLoad: ({ params }) => ({ locale: params.locale ?? baseLocale }),
  loader: () => ({ copyrightYear: new Date().getUTCFullYear() }),
  component: LocaleLayout,
})

function LocaleLayout() {
  const { locale } = Route.useRouteContext()
  const { copyrightYear } = Route.useLoaderData()
  const pathname = useLocation({ select: ({ pathname }) => pathname })
  const staticDocument = isScriptlessDocument(pathname)
  const suffix = pathname.endsWith('/uses') ? '/uses' : ''

  return (
    <div id="react-root" className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only rounded-md bg-background px-4 py-2 text-foreground shadow-md focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60]"
      >
        {m.nav_skip_to_content({}, { locale })}
      </a>
      <SiteHeader
        locale={locale}
        staticDocument={staticDocument}
        languageSwitch={
          staticDocument ? (
            <HomeMenu
              label={m.nav_language({}, { locale })}
              trigger={<Languages aria-hidden />}
              iconOnly
            >
              {locales.map((language) => (
                <a
                  key={language}
                  href={`/${language}${suffix}`}
                  data-home-language={
                    (language === baseLocale ? '' : `/${language}`) + suffix || '/'
                  }
                  data-home-language-cookie={`${cookieName}=${language}; path=/; max-age=${cookieMaxAge}; SameSite=Lax`}
                  lang={language}
                  aria-current={language === locale ? 'page' : undefined}
                  className={homeMenuLink}
                >
                  {m.language_name({}, { locale: language })}
                </a>
              ))}
            </HomeMenu>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="icon" aria-label={m.nav_language({}, { locale })} />
                }
              >
                <Languages aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  {locales.map((language) => {
                    const isCurrent = language === locale

                    return (
                      <DropdownMenuItem
                        key={language}
                        lang={language}
                        aria-current={isCurrent ? 'true' : undefined}
                        className={isCurrent ? 'font-medium' : undefined}
                        render={
                          isCurrent ? undefined : (
                            <Link
                              to="."
                              params={(params) => ({
                                ...params,
                                locale: language === baseLocale ? undefined : language,
                              })}
                              search
                              hash
                              replace
                              preload={false}
                              onClick={(event) => {
                                if (
                                  event.metaKey ||
                                  event.altKey ||
                                  event.ctrlKey ||
                                  event.shiftKey
                                )
                                  return
                                void setLocale(language, { reload: false })
                              }}
                            />
                          )
                        }
                      >
                        {m.language_name({}, { locale: language })}
                      </DropdownMenuItem>
                    )
                  })}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        }
      />
      <main id="main-content" tabIndex={-1} className="flex-1 pt-16">
        <Outlet />
      </main>
      <SiteFooter locale={locale} copyrightYear={copyrightYear} avatar="/images/avatar-256.webp" />
    </div>
  )
}
