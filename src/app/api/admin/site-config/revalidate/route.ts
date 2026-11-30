import { revalidatePath, revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'

import { env } from '@/lib/env'

interface AuthMePayload {
  role?: string
}

export async function POST(request: Request): Promise<NextResponse> {
  const authHeader = request.headers.get('authorization')?.trim() ?? ''
  if (!authHeader.startsWith('Bearer ') || authHeader.length <= 'Bearer '.length) {
    return NextResponse.json({ message: 'Chưa xác thực.' }, { status: 401 })
  }

  try {
    const meResponse = await fetch(`${env.API_URL}/auth/me`, {
      headers: {
        Accept: 'application/json',
        Authorization: authHeader,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })

    if (!meResponse.ok) {
      return NextResponse.json({ message: 'Phiên đăng nhập không hợp lệ.' }, { status: 401 })
    }

    const me = (await meResponse.json()) as AuthMePayload
    if (me.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Không có quyền quản trị.' }, { status: 403 })
    }
  } catch {
    return NextResponse.json(
      { message: 'Không thể xác minh quyền quản trị với máy chủ.' },
      { status: 502 },
    )
  }

  revalidateTag('site-config', { expire: 0 })
  revalidatePath('/', 'layout')
  return NextResponse.json({ revalidated: true })
}
