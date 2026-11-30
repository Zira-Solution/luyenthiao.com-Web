import { afterEach, describe, expect, it, vi } from 'vitest'

const cacheMocks = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
}))

vi.mock('next/cache', () => ({
  revalidateTag: cacheMocks.revalidateTag,
  revalidatePath: cacheMocks.revalidatePath,
}))

vi.mock('@/lib/env', () => ({
  env: { API_URL: 'http://api.test/api', APP_URL: 'http://localhost:3000' },
}))

import { POST } from '@/app/api/admin/site-config/revalidate/route'

describe('POST /api/admin/site-config/revalidate', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    cacheMocks.revalidateTag.mockReset()
    cacheMocks.revalidatePath.mockReset()
  })

  it('returns 401 when Authorization Bearer header is missing', async () => {
    const req = new Request('http://localhost:3000/api/admin/site-config/revalidate', {
      method: 'POST',
    })
    const res = await POST(req)
    expect(res.status).toBe(401)
    expect(cacheMocks.revalidatePath).not.toHaveBeenCalled()
  })

  it('returns 403 when authenticated user is not ADMIN', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ id: 5, role: 'USER' }), { status: 200 }),
    )
    const req = new Request('http://localhost:3000/api/admin/site-config/revalidate', {
      method: 'POST',
      headers: { Authorization: 'Bearer user-token' },
    })
    const res = await POST(req)
    expect(res.status).toBe(403)
    expect(cacheMocks.revalidateTag).not.toHaveBeenCalled()
  })

  it('revalidates site-config tag and root layout for ADMIN token', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ id: 1, role: 'ADMIN' }), { status: 200 }),
    )
    const req = new Request('http://localhost:3000/api/admin/site-config/revalidate', {
      method: 'POST',
      headers: { Authorization: 'Bearer admin-token' },
    })
    const res = await POST(req)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ revalidated: true })
    expect(cacheMocks.revalidateTag).toHaveBeenCalledWith('site-config', { expire: 0 })
    expect(cacheMocks.revalidatePath).toHaveBeenCalledWith('/', 'layout')
  })
})
