import { createFileRoute } from '@tanstack/react-router'
import { getRepos } from '#/server/github.server'

export const Route = createFileRoute('/api/github/repos')({
  server: {
    handlers: {
      GET: async () => {
        const repos = await getRepos()
        return repos.length
          ? Response.json(repos.slice(0, 6))
          : Response.json(
              {
                type: 'about:blank',
                title: 'Internal Server Error',
                status: 500,
                detail: 'Failed to fetch GitHub repos',
                error: 'Failed to fetch GitHub repos',
              },
              { status: 500, headers: { 'Content-Type': 'application/problem+json' } },
            )
      },
    },
  },
})
