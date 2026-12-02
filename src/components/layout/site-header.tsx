import { useEffect, useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { siteUrl } from '#/lib/site'
import { m } from '#/paraglide/messages.js'
import { baseLocale, deLocalizeUrl, type Locale } from '#/paraglide/runtime.js'
import { HomeMenu, homeMenuLink } from '#/components/home/home-menu'
import { ModeToggle } from '#/components/mode-toggle'
import { MobileNav } from '#/components/docs/mobile-nav'
import { Button, buttonVariants } from '#/components/ui/button'
import { cn } from '#/lib/utils'
import { Bot, BookOpenText, ChevronDown, FolderGit2, Wrench } from 'lucide-react'
import { siX } from 'simple-icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'

interface SiteHeaderProps {
  locale: Locale
  languageSwitch: React.ReactNode
  staticDocument: boolean
}

export function SiteHeader({ locale, languageSwitch, staticDocument }: SiteHeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false)
  const pathname = useLocation({
    select: ({ pathname }) => deLocalizeUrl(new URL(pathname, siteUrl)).pathname,
  })
  const params = { locale: locale === baseLocale ? undefined : locale }
  const messageOptions = { locale }
  const isDocsPage = pathname === '/docs' || pathname.startsWith('/docs/')
  const iconLink = buttonVariants({ variant: 'ghost', size: 'icon' })
  const mobileLink = cn(iconLink, 'size-8 sm:hidden')

  useEffect(() => {
    const sync = () => setIsScrolled(window.scrollY > 20)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 h-16 bg-background transition-shadow duration-300 ${
        isScrolled ? 'border-b border-border shadow-md' : ''
      }`}
    >
      <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-1 px-4">
        <div className="flex shrink-0 items-center gap-2">
          {isDocsPage && <MobileNav className="mr-1 lg:hidden" />}

          <Link
            to="/{-$locale}"
            params={params}
            hash=""
            reloadDocument
            aria-label={m.metadata_site_title({}, messageOptions)}
            className="group flex items-center gap-3"
          >
            <img
              className="size-9 rounded-full ring-2 ring-border transition-shadow group-hover:ring-primary"
              src="/images/avatar-256.webp"
              alt=""
              width={36}
              height={36}
            />
            <span className="hidden font-semibold sm:block">
              {m.metadata_site_title({}, messageOptions)}
            </span>
          </Link>
        </div>

        <nav
          aria-label={m.nav_label({}, messageOptions)}
          className="flex min-w-0 items-center gap-2 sm:gap-4"
        >
          <Link
            to="/{-$locale}/projects"
            params={params}
            className="hidden items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground sm:flex"
          >
            <FolderGit2 className="size-4" />
            {m.projects_title({}, messageOptions)}
          </Link>
          <Link
            to="/{-$locale}/docs/$"
            params={{ ...params, _splat: 'getting-started' }}
            className="hidden items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground sm:flex"
          >
            <BookOpenText className="size-4" />
            {m.nav_docs({}, messageOptions)}
          </Link>
          <Link
            to="/{-$locale}/uses"
            params={params}
            reloadDocument
            className="hidden items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground sm:flex"
          >
            <Wrench className="size-4" />
            {m.uses_title({}, messageOptions)}
          </Link>
          <SiteDocumentsMenu locale={locale} native={staticDocument} />

          <div
            className="flex min-w-0 items-center gap-1 max-sm:scroll-px-1 max-sm:[scrollbar-width:thin] max-sm:overflow-x-auto max-sm:overscroll-x-contain max-sm:p-1"
            onFocus={({ currentTarget, target }) => {
              if (
                currentTarget.scrollWidth > currentTarget.clientWidth &&
                target.matches(':focus-visible')
              ) {
                target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
              }
            }}
          >
            <Link
              to="/{-$locale}/projects"
              params={params}
              aria-label={m.projects_title({}, messageOptions)}
              className={mobileLink}
            >
              <FolderGit2 className="size-4.5" />
            </Link>
            <Link
              to="/{-$locale}/docs/$"
              params={{ ...params, _splat: 'getting-started' }}
              aria-label={m.nav_docs({}, messageOptions)}
              className={mobileLink}
            >
              <BookOpenText className="size-4.5" />
            </Link>
            <Link
              to="/{-$locale}/uses"
              params={params}
              reloadDocument
              aria-label={m.uses_title({}, messageOptions)}
              className={mobileLink}
            >
              <Wrench className="size-4.5" />
            </Link>
            <SiteDocumentsMenu locale={locale} native={staticDocument} mobile />

            <a
              href="https://x.com/guanyme"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X"
              title="X"
              className={cn(iconLink, 'size-8')}
            >
              <svg viewBox="0 0 24 24" className="size-4.5" aria-hidden="true">
                <path fill="currentColor" d={siX.path} />
              </svg>
            </a>
            <a
              href="https://github.com/guanyme"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              title="GitHub"
              className={cn(iconLink, 'size-8')}
            >
              <svg viewBox="0 0 438.549 438.549" className="size-4.5" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M409.132 114.573c-19.608-33.596-46.205-60.194-79.798-79.8-33.598-19.607-70.277-29.408-110.063-29.408-39.781 0-76.472 9.804-110.063 29.408-33.596 19.605-60.192 46.204-79.8 79.8C9.803 148.168 0 184.854 0 224.63c0 47.78 13.94 90.745 41.827 128.906 27.884 38.164 63.906 64.572 108.063 79.227 5.14.954 8.945.283 11.419-1.996 2.475-2.282 3.711-5.14 3.711-8.562 0-.571-.049-5.708-.144-15.417a2549.81 2549.81 0 01-.144-25.406l-6.567 1.136c-4.187.767-9.469 1.092-15.846 1-6.374-.089-12.991-.757-19.842-1.999-6.854-1.231-13.229-4.086-19.13-8.559-5.898-4.473-10.085-10.328-12.56-17.556l-2.855-6.57c-1.903-4.374-4.899-9.233-8.992-14.559-4.093-5.331-8.232-8.945-12.419-10.848l-1.999-1.431c-1.332-.951-2.568-2.098-3.711-3.429-1.142-1.331-1.997-2.663-2.568-3.997-.572-1.335-.098-2.43 1.427-3.289 1.525-.859 4.281-1.276 8.28-1.276l5.708.853c3.807.763 8.516 3.042 14.133 6.851 5.614 3.806 10.229 8.754 13.846 14.842 4.38 7.806 9.657 13.754 15.846 17.847 6.184 4.093 12.419 6.136 18.699 6.136 6.28 0 11.704-.476 16.274-1.423 4.565-.952 8.848-2.383 12.847-4.285 1.713-12.758 6.377-22.559 13.988-29.41-10.848-1.14-20.601-2.857-29.264-5.14-8.658-2.286-17.605-5.996-26.835-11.14-9.235-5.137-16.896-11.516-22.985-19.126-6.09-7.614-11.088-17.61-14.987-29.979-3.901-12.374-5.852-26.648-5.852-42.826 0-23.035 7.52-42.637 22.557-58.817-7.044-17.318-6.379-36.732 1.997-58.24 5.52-1.715 13.706-.428 24.554 3.853 10.85 4.283 18.794 7.952 23.84 10.994 5.046 3.041 9.089 5.618 12.135 7.708 17.705-4.947 35.976-7.421 54.818-7.421s37.117 2.474 54.823 7.421l10.849-6.849c7.419-4.57 16.18-8.758 26.262-12.565 10.088-3.805 17.802-4.853 23.134-3.138 8.562 21.509 9.325 40.922 2.279 58.24 15.036 16.18 22.559 35.787 22.559 58.817 0 16.178-1.958 30.497-5.853 42.966-3.9 12.471-8.941 22.457-15.125 29.979-6.191 7.521-13.901 13.85-23.131 18.986-9.232 5.14-18.182 8.85-26.84 11.136-8.662 2.286-18.415 4.004-29.263 5.146 9.894 8.562 14.842 22.077 14.842 40.539v60.237c0 3.422 1.19 6.279 3.572 8.562 2.379 2.279 6.136 2.95 11.276 1.995 44.163-14.653 80.185-41.062 108.068-79.226 27.88-38.161 41.825-81.126 41.825-128.906-.01-39.771-9.818-76.454-29.414-110.049z"
                />
              </svg>
            </a>
            {languageSwitch}
            <ModeToggle locale={locale} data-home-theme={staticDocument ? true : undefined} />
          </div>
        </nav>
      </div>
    </header>
  )
}

const documents = ['/llms.txt', '/llms-full.txt']

function SiteDocumentsMenu({
  locale,
  native,
  mobile = false,
}: {
  locale: Locale
  native: boolean
  mobile?: boolean
}) {
  const label = m.nav_llm({}, { locale })
  const visibility = mobile ? 'sm:hidden' : 'hidden sm:block'
  const icon = (
    <>
      <Bot className={mobile ? 'size-4.5' : 'size-4'} aria-hidden />
      {!mobile && (
        <>
          {label}
          <ChevronDown className="size-3.5" aria-hidden />
        </>
      )}
    </>
  )
  if (native) {
    return (
      <div className={visibility}>
        <HomeMenu label={label} trigger={icon} iconOnly={mobile}>
          {documents.map((href) => (
            <a key={href} href={href} className={homeMenuLink}>
              {href.slice(1)}
            </a>
          ))}
        </HomeMenu>
      </div>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={
          mobile
            ? undefined
            : 'hidden items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground sm:flex'
        }
        render={
          mobile ? (
            <Button variant="ghost" size="icon" className="size-8 sm:hidden" aria-label={label} />
          ) : undefined
        }
      >
        {icon}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={mobile ? 'end' : 'start'}>
        {documents.map((href) => (
          <DropdownMenuItem key={href} render={<a href={href} />}>
            {href.slice(1)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
