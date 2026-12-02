import { createFileRoute } from '@tanstack/react-router'
import { toLocale } from '#/paraglide/runtime.js'
import { getHeroBackground } from '#/server/wallpaper.server'

export const Route = createFileRoute('/api/hero-background')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const locale = toLocale(new URL(request.url).searchParams.get('locale') ?? '')
        if (!locale) return new Response(null, { status: 400 })

        const background = await getHeroBackground(locale)
        return background
          ? Response.json(background, {
              headers: { 'Cache-Control': 'public, max-age=300' },
            })
          : new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
      },
    },
  },
})
