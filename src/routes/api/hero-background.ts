import { createFileRoute } from '@tanstack/react-router'
import { toLocale } from '#/paraglide/runtime.js'
import { getHeroBackground } from '#/server/wallpaper.server'

const optimizedWallpaper = 'https://assets.guany.me/img/background.webp'
const sizes = new Set(['800', '1280', '1920'])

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
          const width = query.get('width') ?? '1280'
          const location =
            background.url === optimizedWallpaper && sizes.has(width)
              ? `/images/wallpaper-${width}.webp`
              : background.url
          return new Response(null, { status: 302, headers: { ...headers, Location: location } })
        }
        return Response.json(background, { headers })
      },
    },
  },
})
