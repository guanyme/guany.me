import { createFileRoute } from '@tanstack/react-router'
import { toLocale } from '#/paraglide/runtime.js'
import { getHeroBackground } from '#/server/wallpaper.server'

export const Route = createFileRoute('/api/hero-background')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const query = new URL(request.url).searchParams
        const locale = toLocale(query.get('locale') ?? '')
        if (!locale) return new Response(null, { status: 400 })

        const background = await getHeroBackground(locale)
        if (!background)
          return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })

        const headers = { 'Cache-Control': 'public, max-age=300' }
        if (query.get('format') === 'image') {
          return new Response(null, { status: 302, headers: { ...headers, Location: background.url } })
        }
        return Response.json(background, { headers })
      },
    },
  },
})
