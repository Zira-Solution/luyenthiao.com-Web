import { promises as fs } from "node:fs"
import path from "node:path"

import { NextResponse } from 'next/server'

import { env } from '@/lib/env'

export const dynamic = 'force-dynamic'

interface AuthMePayload {
  role?: string
}

const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "webp", "gif", "svg"])
const AUDIO_EXTS = new Set(["mp3", "wav", "ogg", "m4a"])
const SKIP_DIRS = new Set(["_next", "cm"])
const ROOT = path.join(process.cwd(), "public", "clone-assets")

interface Entry {
  name: string
  path: string
  dir: string
  ext: string
}

let cache: { at: number; entries: Entry[] } | null = null
const TTL_MS = 60_000

async function walk(dir: string, rel: string, out: Entry[]): Promise<void> {
  const items = await fs.readdir(dir, { withFileTypes: true })
  for (const item of items) {
    if (SKIP_DIRS.has(item.name)) continue
    const abs = path.join(dir, item.name)
    const relPath = rel ? `${rel}/${item.name}` : item.name
    if (item.isDirectory()) {
      await walk(abs, relPath, out)
    } else if (item.isFile()) {
      const ext = path.extname(item.name).slice(1).toLowerCase()
      if (IMAGE_EXTS.has(ext) || AUDIO_EXTS.has(ext)) {
        out.push({
          name: item.name,
          path: `/clone-assets/${relPath}`,
          dir: rel || ".",
          ext,
        })
      }
    }
  }
}

async function listAll(): Promise<Entry[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.entries
  const entries: Entry[] = []
  await walk(ROOT, "", entries)
  entries.sort((a, b) => a.path.localeCompare(b.path))
  cache = { at: Date.now(), entries }
  return entries
}

export async function GET(request: Request): Promise<NextResponse> {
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

  const type = new URL(request.url).searchParams.get('type') ?? 'image'
  const allowed = type === 'audio' ? AUDIO_EXTS : IMAGE_EXTS
  const entries = await listAll()
  const items = entries.filter((e) => allowed.has(e.ext as never))
  return NextResponse.json(
    { items },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}