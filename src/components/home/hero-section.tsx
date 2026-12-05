import { BookMarked, MapPin, Users } from 'lucide-react'
import { m } from '#/paraglide/messages.js'
import type { Locale } from '#/paraglide/runtime.js'
import type { HomeProfile } from '#/types/home-snapshot'

interface HeroSectionProps {
  locale: Locale
  user: HomeProfile
  backgroundUrl?: string
  backgroundPosition?: string
}

export function HeroSection({
  locale,
  user,
  backgroundUrl,
  backgroundPosition = 'center',
}: HeroSectionProps) {
  const wallpaper = '/api/hero-background?' + new URLSearchParams({ locale, format: 'image' })
  const mobileWallpaper = `${wallpaper}&width=800 800w, ${wallpaper}&width=1280 1280w`
  return (
    <section className="relative">
      <picture>
        <source
          media="(max-width: 767px), (max-width: 1023px) and (pointer: coarse)"
          srcSet={mobileWallpaper}
          sizes="100vw"
        />
        <img
          src={wallpaper}
          srcSet={`${mobileWallpaper}, ${wallpaper}&width=1920 1920w`}
          sizes="100vw"
          data-home-wallpaper={locale}
          data-home-wallpaper-fallback={backgroundUrl}
          alt=""
          fetchPriority="low"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
          style={{ objectPosition: backgroundPosition }}
        />
      </picture>
      <div className="absolute inset-0 bg-linear-to-b from-transparent via-background/30 to-background/95" />

      <div className="relative z-10 flex min-h-88 items-center justify-center px-5 py-12 sm:min-h-104 sm:py-16">
        <div className="animate-fade-in-up flex flex-col items-center text-center">
          <div className="mb-6">
            <img
              src="/images/avatar-256.webp"
              alt="Guany"
              width={128}
              height={128}
              className="size-32 rounded-full shadow-xl ring-4 ring-white/80 dark:ring-white/20"
            />
          </div>
          <h1 className="mb-3 text-4xl font-bold md:text-5xl">Guany</h1>
          <p className="mb-6 max-w-md text-lg text-foreground">
            {user.bio || m.home_description({}, { locale })}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            {user.location && (
              <div className="flex items-center gap-1 text-sm text-foreground">
                <MapPin className="size-4" />
                <span>{user.location}</span>
              </div>
            )}
            <div className="flex items-center gap-1 text-sm text-foreground">
              <BookMarked className="size-4" />
              <span>{m.home_repos({ count: user.public_repos }, { locale })}</span>
            </div>
            <div className="flex items-center gap-1 text-sm text-foreground">
              <Users className="size-4" />
              <span>{m.home_followers({ count: user.followers }, { locale })}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
