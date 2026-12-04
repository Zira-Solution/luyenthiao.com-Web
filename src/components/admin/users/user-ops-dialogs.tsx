'use client'

import { Download, FileUp, Loader2, UserPlus } from 'lucide-react'
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactElement } from 'react'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui'
import { useBulkCreateAdminUsers, useCreateAdminUser } from '@/hooks/admin'
import { downloadTextFile, parseTabularOrJsonInput } from '@/lib/csv-import'
import type { AdminSchool } from '@/schemas/admin-school'
import type {
  BulkCreateAdminUsersResult,
  BulkStudentUserItemInput,
} from '@/schemas/admin-users'

export function CreateUserDialog({
  open,
  onOpenChange,
  schools,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  schools: AdminSchool[]
  onCreated: (message: string) => void
}): ReactElement {
  const createUser = useCreateAdminUser()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'USER' | 'TEACHER' | 'ADMIN'>('USER')
  const [schoolId, setSchoolId] = useState('')
  const [errMsg, setErrMsg] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrMsg(null)
    try {
      const created = await createUser.mutateAsync({
        username: username.trim(),
        password,
        fullName: fullName.trim() || undefined,
        email: email.trim() || undefined,
        role,
        schoolId: schoolId ? Number.parseInt(schoolId, 10) : null,
      })
      setUsername('')
      setPassword('')
      setFullName('')
      setEmail('')
      setRole('USER')
      setSchoolId('')
      onOpenChange(false)
      onCreated(`Đã tạo tài khoản @${created.username} (${created.role}).`)
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Không tạo được tài khoản.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-slate-200 bg-white text-slate-900">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <UserPlus className="size-5 text-blue-600" aria-hidden="true" />
            Tạo tài khoản mới
          </DialogTitle>
          <p className="text-xs text-slate-500">
            Cấp nhanh tài khoản Học viên (USER), Giáo viên (TEACHER) hoặc Quản trị viên (ADMIN).
          </p>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          {errMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {errMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tên đăng nhập <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={64}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="VD: hs_nguyenvana"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Mật khẩu khởi tạo <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 8 ký tự"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Họ và tên</label>
              <input
                type="text"
                maxLength={255}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email (tùy chọn)</label>
              <input
                type="email"
                maxLength={255}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@school.edu.vn"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Vai trò</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'USER' | 'TEACHER' | 'ADMIN')}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800"
              >
                <option value="USER">USER (Học viên)</option>
                <option value="TEACHER">TEACHER (Giáo viên / Chấm bài)</option>
                <option value="ADMIN">ADMIN (Quản trị viên)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Trường học</label>
              <select
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
              >
                <option value="">— Không gán trường —</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={createUser.isPending}
              className="bg-admin-primary hover:bg-admin-primary-hover inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {createUser.isPending && <Loader2 className="size-3.5 animate-spin" />}
              Tạo tài khoản
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function BulkCreateUsersDialog({
  open,
  onOpenChange,
  schools,
  onCompleted,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  schools: AdminSchool[]
  onCompleted: (message: string) => void
}): ReactElement {
  const bulkCreate = useBulkCreateAdminUsers()
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [schoolId, setSchoolId] = useState('')
  const [role, setRole] = useState<'USER' | 'TEACHER'>('USER')
  const [defaultPassword, setDefaultPassword] = useState('Hocsinh@2026')
  const [rawText, setRawText] = useState('')
  const [result, setResult] = useState<BulkCreateAdminUsersResult | null>(null)
  const [errMsg, setErrMsg] = useState<string | null>(null)

  const parsed = useMemo(() => {
    if (!rawText.trim()) return { items: [] as BulkStudentUserItemInput[], errors: [] as string[] }
    try {
      const rows = parseTabularOrJsonInput(rawText)
      const items: BulkStudentUserItemInput[] = []
      const errors: string[] = []
      rows.forEach((raw, idx) => {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return
        const r = raw as Record<string, unknown>
        const username = typeof r.username === 'string' ? r.username.trim() : ''
        if (username.length < 3 || !/^[a-zA-Z0-9_.-]+$/.test(username)) {
          errors.push(`Dòng ${idx + 1}: username "${username}" không hợp lệ (tối thiểu 3 ký tự).`)
          return
        }
        items.push({
          username,
          fullName: typeof r.fullName === 'string' ? r.fullName.trim() : undefined,
          email: typeof r.email === 'string' && r.email.trim() ? r.email.trim() : undefined,
          password:
            typeof r.password === 'string' && r.password.trim().length >= 8
              ? r.password.trim()
              : undefined,
        })
      })
      return { items, errors }
    } catch (err) {
      return {
        items: [] as BulkStudentUserItemInput[],
        errors: [err instanceof Error ? err.message : 'Định dạng dữ liệu chưa hợp lệ.'],
      }
    }
  }, [rawText])

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setRawText(reader.result)
    }
    reader.readAsText(file, 'utf-8')
  }

  const handleImport = async () => {
    if (parsed.items.length === 0) return
    setErrMsg(null)
    setResult(null)
    try {
      const res = await bulkCreate.mutateAsync({
        schoolId: schoolId ? Number.parseInt(schoolId, 10) : null,
        role,
        defaultPassword: defaultPassword.trim() || 'Hocsinh@2026',
        items: parsed.items,
      })
      setResult(res)
      onCompleted(
        `Đã cấp ${res.createdCount} tài khoản${res.skipped.length > 0 ? ` (${res.skipped.length} dòng bị bỏ qua do trùng/lỗi)` : ''}.`,
      )
      if (res.skipped.length === 0) {
        setRawText('')
        onOpenChange(false)
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Cấp tài khoản hàng loạt thất bại.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-slate-200 bg-white text-slate-900">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-900">
            Cấp tài khoản học viên hàng loạt theo trường
          </DialogTitle>
          <p className="text-xs text-slate-500">
            Nhập tối đa 300 tài khoản từ file CSV hoặc JSON. Nếu từng dòng chưa có cột mật khẩu, hệ thống dùng mật khẩu mặc định bên dưới.
          </p>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Gán trường</label>
              <select
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
              >
                <option value="">— Không gán trường —</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Vai trò mặc định</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'USER' | 'TEACHER')}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
              >
                <option value="USER">USER (Học viên)</option>
                <option value="TEACHER">TEACHER (Giáo viên)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Mật khẩu chung</label>
              <input
                type="text"
                minLength={8}
                value={defaultPassword}
                onChange={(e) => setDefaultPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              onChange={handleFile}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileUp className="size-3.5" />
              Chọn file CSV / JSON
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  'mau-danh-sach-hoc-vien.csv',
                  'username,fullName,email,password\nhs_an01,Nguyễn Văn An,an01@school.edu.vn,\nhs_binh02,Trần Thị Bình,,MatkhauRieng@123',
                )
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="size-3.5" />
              Tải mẫu CSV
            </button>
          </div>

          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value)
              setResult(null)
              setErrMsg(null)
            }}
            placeholder={'username,fullName,email,password\nhs_an01,Nguyễn Văn An,an@school.edu.vn,'}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900"
          />

          {parsed.errors.length > 0 && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {parsed.errors.slice(0, 5).map((e, i) => (
                <p key={i}>• {e}</p>
              ))}
            </div>
          )}

          {errMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              {errMsg}
            </div>
          )}

          {result && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-semibold">
                Đã tạo thành công {result.createdCount} tài khoản.
                {result.skipped.length > 0 && ` Bỏ qua ${result.skipped.length} dòng:`}
              </p>
              {result.skipped.slice(0, 8).map((s, i) => (
                <p key={i} className="mt-0.5">
                  • @{s.username}: {s.reason}
                </p>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs text-slate-500">
              Hợp lệ sẵn sàng tạo: <strong>{parsed.items.length}</strong> tài khoản
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={parsed.items.length === 0 || bulkCreate.isPending}
                onClick={() => void handleImport()}
                className="bg-admin-primary hover:bg-admin-primary-hover inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {bulkCreate.isPending && <Loader2 className="size-3.5 animate-spin" />}
                Tạo hàng loạt ({parsed.items.length})
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
