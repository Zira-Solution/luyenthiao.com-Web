import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { GET } from './route'

describe('GET /api/admin/media auth guard', () => {
  beforeEach(() => {
    vi.stubEnv('API_URL', 'http://localhost:3005/api')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('rejects unauthenticated callers with 401', async () => {
    const res = await GET(new Request('http://localhost:3000/api/admin/media?type=image'))
    expect(res.status).toBe(401)
  })

  it('rejects non-ADMIN users with 403', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 2, role: 'USER' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    const res = await GET(
      new Request('http://localhost:3000/api/admin/media?type=image', {
        headers: { Authorization: 'Bearer user-token' },
      }),
    )
    expect(res.status).toBe(403)
  })

  it('allows ADMIN callers to list media with private Cache-Control', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 1, role: 'ADMIN' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    const res = await GET(
      new Request('http://localhost:3000/api/admin/media?type=image', {
        headers: { Authorization: 'Bearer admin-token' },
      }),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    const body = (await res.json()) as { items: unknown[] }
    expect(Array.isArray(body.items)).toBe(true)
  })
})
