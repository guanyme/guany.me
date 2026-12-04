import '@tanstack/react-start/server-only'

import { getRuntimeEnvironment } from './runtime-environment.server.ts'
import { z } from 'zod'

const retryDelay = 60_000
const refreshTimeout = 10_000
const maxLocalEntries = 256

interface CacheEntry {
  value: unknown
  refreshAfter: number
  fallback?: true
}

const localEntries = new Map<string, CacheEntry>()
const refreshLeases = new Map<string, number>()

function remember(key: string, entry: CacheEntry) {
  if (!localEntries.has(key) && localEntries.size >= maxLocalEntries) {
    const oldest = localEntries.keys().next()
    if (!oldest.done) localEntries.delete(oldest.value)
  }
  localEntries.set(key, entry)
}

export async function cachedPublicData<T>({
  name,
  ttl,
  schema,
  load,
  fallback,
  canServeStale,
}: {
  name: string
  ttl: number
  schema: z.ZodType<T>
  load: () => Promise<T>
  fallback: T
  canServeStale?: (value: T) => boolean
}): Promise<T> {
  const key = `public-data:v1:${name}`
  const {
    PUBLIC_DATA_CACHE: binding,
    waitUntil,
    markPublicDataFallback,
    reportRefreshFailure,
  } = getRuntimeEnvironment()
  const entrySchema = z.object({
    value: schema,
    refreshAfter: z.number(),
    fallback: z.literal(true).optional(),
  })
  const readEntry = (input: unknown) => {
    const result = entrySchema.safeParse(input)
    return result.success ? result.data : undefined
  }
  const local = () => readEntry(localEntries.get(key))
  const freshLocal = () => {
    const entry = local()
    return entry && entry.refreshAfter > Date.now() ? entry : undefined
  }
  const valueOf = (entry: ReturnType<typeof local>) => {
    if ((!entry || entry.fallback) && canServeStale) markPublicDataFallback?.()
    return entry ? entry.value : fallback
  }
  const hit = freshLocal()
  if (hit) return valueOf(hit)

  let stored
  try {
    stored = readEntry(await binding?.get(key, 'json'))
  } catch {}

  const latest = local()
  const stale = stored && (!latest || stored.refreshAfter > latest.refreshAfter) ? stored : latest
  if (stale && stale.refreshAfter > Date.now()) {
    remember(key, stale)
    return valueOf(stale)
  }
  const usableStale = stale && (!canServeStale || canServeStale(stale.value)) ? stale : undefined

  const running = refreshLeases.get(key)
  if (running && running > Date.now()) {
    if (usableStale) return valueOf(usableStale)
    // Worker requests cannot await another request's I/O, so wait for plain data to be published.
    while (refreshLeases.get(key) === running && Date.now() < running) {
      await new Promise((done) => setTimeout(done, 50))
      const cached = freshLocal()
      if (cached) return valueOf(cached)
    }
    return valueOf(freshLocal())
  }

  const lease = Date.now() + refreshTimeout
  for (const [name, deadline] of refreshLeases) {
    if (deadline <= Date.now()) refreshLeases.delete(name)
  }
  refreshLeases.set(key, lease)

  async function refresh() {
    try {
      const value = await load()
      const entry = { value, refreshAfter: Date.now() + ttl }
      if (refreshLeases.get(key) === lease) {
        remember(key, entry)
        await binding?.put(key, JSON.stringify(entry)).catch(() => undefined)
      }
      return value
    } catch (error) {
      console.error(
        JSON.stringify({
          message: 'public_data_refresh_failed',
          key,
          error: error instanceof Error ? error.message : String(error),
        }),
      )
      reportRefreshFailure?.()
      const entry = {
        value: usableStale ? usableStale.value : fallback,
        refreshAfter: Date.now() + retryDelay,
        fallback: usableStale ? usableStale.fallback : true,
      } satisfies NonNullable<ReturnType<typeof local>>
      if (refreshLeases.get(key) === lease) remember(key, entry)
      return valueOf(entry)
    } finally {
      if (refreshLeases.get(key) === lease) refreshLeases.delete(key)
    }
  }

  if (usableStale && !usableStale.fallback && waitUntil && canServeStale) {
    waitUntil(refresh())
    return usableStale.value
  }

  return refresh()
}
