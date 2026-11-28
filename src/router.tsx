import {
  createRouter as createTanStackRouter,
  defaultParseSearch,
  defaultStringifySearch,
} from '@tanstack/react-router'
import { RouteError } from '#/components/route-error'
import { routeTree } from './routeTree.gen'

// The project filter is free text. Keep it out of TanStack's JSON search encoding so that
// typed, shared, and generated links all mean the same literal text.
const textParams = new Set(['keyword'])

function parseSearch(searchString: string) {
  const search: Record<string, unknown> = defaultParseSearch(searchString)
  const raw = new URLSearchParams(searchString)
  for (const name of textParams) {
    if (raw.has(name)) search[name] = raw.get(name)
  }
  return search
}

function stringifySearch(search: Record<string, unknown>) {
  const parts: string[] = []
  for (const [name, value] of Object.entries(search)) {
    if (value === undefined) continue
    if (textParams.has(name)) {
      parts.push(`${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`)
    } else {
      const encoded = defaultStringifySearch({ [name]: value })
      if (encoded) parts.push(encoded.slice(1))
    }
  }
  return parts.length ? `?${parts.join('&')}` : ''
}

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultErrorComponent: RouteError,
    parseSearch,
    stringifySearch,
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
