import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/$')({
  server: {
    handlers: {
      GET: () =>
        Response.json(
          {
            type: 'about:blank',
            title: 'API endpoint not found',
            status: 404,
            code: 'api_route_not_found',
            detail: 'This website does not have an API endpoint at this address.',
            resolution: 'Use /api-docs or /openapi.json to find public endpoints.',
          },
          { status: 404, headers: { 'Content-Type': 'application/problem+json' } },
        ),
    },
  },
})
