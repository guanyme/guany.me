import assert from 'node:assert/strict'
import { afterEach, test, vi } from 'vitest'
import { z } from 'zod'
import { getRepoByName } from '../src/server/github.server.ts'
import { cachedPublicData } from '../src/server/public-cache.server.ts'
import { withRuntimeEnvironment } from '../src/server/runtime-environment.server.ts'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const ttl = 60_000
const repositoryResult = z.union([z.number(), z.null(), z.literal('unavailable')])

function deferred() {
  let resolve
  const promise = new Promise((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function recordWrites(initial) {
  const writes = []
  const binding = {
    get: async () => initial,
    put: async (key, value) => {
      writes.push([key, JSON.parse(value).value])
    },
  }
  return { binding, writes }
}

function lookup(name, binding, load, runtime = {}) {
  return withRuntimeEnvironment({ PUBLIC_DATA_CACHE: binding, ...runtime }, () =>
    cachedPublicData({
      name,
      ttl,
      schema: repositoryResult,
      fallback: 'unavailable',
      canServeStale: (value) => typeof value === 'number',
      load,
    }),
  )
}

test('lookup outside the project snapshot distinguishes public, missing and unavailable repos', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: 100_000 })
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const repoTtl = 6 * 60 * 60_000
  for (const [slug, status, flags, expected] of [
    ['new.project', 200, {}, 'new.project'],
    ['private', 200, { private: true }, null],
    ['fork', 200, { fork: true }, null],
    ['missing', 404, {}, null],
    ['limited', 429, {}, 'unavailable'],
    ['fault', 503, {}, 'unavailable'],
  ]) {
    const { binding, writes } = recordWrites()
    const repo = {
      id: 1,
      name: slug,
      full_name: `fixture/${slug}`,
      html_url: `https://github.com/fixture/${slug}`,
      description: null,
      language: null,
      stargazers_count: 0,
      forks_count: 0,
      updated_at: '2026-01-01T00:00:00Z',
      fork: false,
      private: false,
      ...flags,
    }
    const upstream = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      assert.equal(url, `https://api.github.com/repos/fixture/${slug}`)
      return Response.json(repo, { status })
    })
    const lookupRepo = () =>
      withRuntimeEnvironment({ PUBLIC_DATA_CACHE: binding, GITHUB_OWNER: 'fixture' }, () =>
        getRepoByName(slug, []),
      )
    try {
      const result = await lookupRepo()
      assert.equal(typeof result === 'object' && result ? result.name : result, expected)
      assert.equal(upstream.mock.calls.length, 1)
      assert.equal(writes.length, expected === 'unavailable' ? 0 : 1)
      if (expected === 'unavailable') continue

      vi.advanceTimersByTime(repoTtl - 1)
      await lookupRepo()
      assert.equal(upstream.mock.calls.length, 1)
      vi.advanceTimersByTime(1)
      await lookupRepo()
      assert.equal(upstream.mock.calls.length, 2)
    } finally {
      upstream.mockRestore()
    }
  }
})

test('an expired refresh cannot issue a put after a successor has acquired the lease', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: 100_000 })
  vi.spyOn(console, 'error').mockImplementation(() => {})

  // Both outcomes for each request and both completion orders after the first lease expires.
  for (const firstSucceeds of [false, true]) {
    for (const secondSucceeds of [false, true]) {
      for (const earlierCompletion of [0, 1]) {
        const name = `lease-order-${firstSucceeds}-${secondSucceeds}-${earlierCompletion}`
        const { binding, writes } = recordWrites()
        const executions = []
        for (const [slot, succeeds] of [firstSucceeds, secondSucceeds].entries()) {
          const started = deferred()
          const finish = deferred()
          const job = lookup(name, binding, async () => {
            started.resolve()
            await finish.promise
            if (!succeeds) throw new Error('upstream unavailable')
            return slot + 1
          })
          await started.promise
          executions.push({ job, finish })
          if (slot === 0) vi.advanceTimersByTime(10_001)
        }

        for (const slot of [earlierCompletion, 1 - earlierCompletion]) {
          executions[slot].finish.resolve()
          await executions[slot].job
        }
        assert.deepEqual(writes, secondSucceeds ? [[`public-data:v1:${name}`, 2]] : [])
        assert.equal(
          await lookup(name, binding, async () => assert.fail('unexpected third refresh')),
          secondSucceeds ? 2 : 'unavailable',
        )
      }
    }
  }
})

test('only a fresh or positively confirmed missing repository can return a negative result', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: 100_000 })
  vi.spyOn(console, 'error').mockImplementation(() => {})

  for (const refreshAfter of [99_999, 100_000, 100_001]) {
    const name = `negative-${refreshAfter}`
    const { binding, writes } = recordWrites({ value: null, refreshAfter })
    const fresh = refreshAfter > Date.now()
    let attempted = 0
    let reported = 0
    const result = await lookup(
      name,
      binding,
      async () => {
        attempted++
        throw new Error('upstream unavailable')
      },
      { markPublicDataFallback: () => reported++ },
    )
    assert.equal(result, fresh ? null : 'unavailable', name)
    assert.equal(attempted, fresh ? 0 : 1, name)
    assert.equal(reported, fresh ? 0 : 1, name)
    assert.deepEqual(writes, [])
  }
})

test('an expired positive remains available through a failed refresh', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: 100_000 })
  vi.spyOn(console, 'error').mockImplementation(() => {})

  for (const background of [false, true]) {
    const { binding, writes } = recordWrites({ value: 7, refreshAfter: 99_999 })
    let attempted = 0
    let reported = 0
    const pending = []
    const result = await lookup(
      `stale-positive-${background}`,
      binding,
      async () => {
        attempted++
        throw new Error('upstream unavailable')
      },
      {
        markPublicDataFallback: () => reported++,
        ...(background && { waitUntil: (job) => pending.push(job) }),
      },
    )
    assert.equal(result, 7)
    assert.equal(pending.length, background ? 1 : 0)
    await Promise.all(pending)
    assert.equal(attempted, 1)
    assert.equal(reported, 0)
    assert.deepEqual(writes, [])
  }
})

test('concurrent lookups share the refreshed outcome instead of returning an expired negative', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout'], now: 100_000 })
  vi.spyOn(console, 'error').mockImplementation(() => {})

  for (const outcome of [2, null, 'unavailable']) {
    const name = `shared-negative-${outcome}`
    const { binding, writes } = recordWrites({ value: null, refreshAfter: 99_999 })
    const started = deferred()
    const finish = deferred()
    const leader = lookup(name, binding, async () => {
      started.resolve()
      await finish.promise
      if (outcome === 'unavailable') throw new Error('upstream unavailable')
      return outcome
    })
    await started.promise
    const follower = lookup(name, binding, async () => assert.fail('duplicate refresh'))
    await new Promise((ready) => setImmediate(ready))
    finish.resolve()
    assert.equal(await leader, outcome)
    vi.advanceTimersByTime(50)
    assert.equal(await follower, outcome)
    assert.deepEqual(writes, outcome === 'unavailable' ? [] : [[`public-data:v1:${name}`, outcome]])
  }
})
