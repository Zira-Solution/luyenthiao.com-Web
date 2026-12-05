'use client'

import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'

import { cn } from '@/lib/utils'

export type AdminConfirmVariant = 'danger' | 'warning' | 'primary'

export interface AdminConfirmOptions {
  title: string
  description?: string
  detail?: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: AdminConfirmVariant
  /** Optional confirmation keyword that the admin must type before enabling the confirm button. */
  requireText?: string
}

export type AdminToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface AdminToastInput {
  title: string
  description?: string
  variant?: AdminToastVariant
  durationMs?: number
}

interface ToastItem extends Required<Pick<AdminToastInput, 'title' | 'variant'>> {
  id: number
  description?: string
}

interface PendingConfirm {
  options: AdminConfirmOptions
  resolve: (accepted: boolean) => void
}

interface AdminFeedbackContextValue {
  confirm: (options: AdminConfirmOptions) => Promise<boolean>
  toast: (input: AdminToastInput) => void
  notifySuccess: (title: string, description?: string) => void
  notifyError: (title: string, description?: string) => void
  notifyWarning: (title: string, description?: string) => void
  notifyInfo: (title: string, description?: string) => void
}

const AdminFeedbackContext = createContext<AdminFeedbackContextValue | null>(null)

export function AdminFeedbackProvider({ children }: { children: ReactNode }): ReactElement {
  const [pending, setPending] = useState<PendingConfirm | null>(null)
  const [typedConfirm, setTypedConfirm] = useState('')
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const toastSeqRef = useRef(0)
  const confirmButtonRef = useRef<HTMLButtonElement | null>(null)

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    (input: AdminToastInput) => {
      const id = ++toastSeqRef.current
      const variant: AdminToastVariant = input.variant ?? 'info'
      const durationMs = input.durationMs ?? (variant === 'error' ? 6000 : 4000)
      setToasts((prev) => [
        ...prev.slice(-4),
        { id, title: input.title, description: input.description, variant },
      ])
      if (durationMs > 0) {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== id))
        }, durationMs)
      }
    },
    [],
  )

  const notifySuccess = useCallback(
    (title: string, description?: string) => toast({ title, description, variant: 'success' }),
    [toast],
  )
  const notifyError = useCallback(
    (title: string, description?: string) => toast({ title, description, variant: 'error' }),
    [toast],
  )
  const notifyWarning = useCallback(
    (title: string, description?: string) => toast({ title, description, variant: 'warning' }),
    [toast],
  )
  const notifyInfo = useCallback(
    (title: string, description?: string) => toast({ title, description, variant: 'info' }),
    [toast],
  )

  const confirm = useCallback((options: AdminConfirmOptions): Promise<boolean> => {
    setTypedConfirm('')
    return new Promise<boolean>((resolve) => {
      setPending((prev) => {
        if (prev) prev.resolve(false)
        return { options, resolve }
      })
    })
  }, [])

  const closeConfirm = useCallback((accepted: boolean) => {
    setPending((prev) => {
      if (prev) prev.resolve(accepted)
      return null
    })
    setTypedConfirm('')
  }, [])

  useEffect(() => {
    if (!pending) return
    if (!pending.options.requireText) {
      confirmButtonRef.current?.focus()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeConfirm(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pending, closeConfirm])

  const value = useMemo<AdminFeedbackContextValue>(
    () => ({
      confirm,
      toast,
      notifySuccess,
      notifyError,
      notifyWarning,
      notifyInfo,
    }),
    [confirm, toast, notifySuccess, notifyError, notifyWarning, notifyInfo],
  )

  const variant: AdminConfirmVariant = pending?.options.variant ?? 'danger'
  const requireText = pending?.options.requireText?.trim()
  const confirmBlocked = Boolean(requireText && typedConfirm.trim() !== requireText)

  return (
    <AdminFeedbackContext.Provider value={value}>
      {children}

      {/* Unified Confirm Modal */}
      {pending && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-confirm-title"
          aria-describedby={pending.options.description ? 'admin-confirm-desc' : undefined}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-800/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeConfirm(false)
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3.5">
              <div
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-xl',
                  variant === 'danger' && 'bg-rose-100 text-rose-600',
                  variant === 'warning' && 'bg-amber-100 text-amber-700',
                  variant === 'primary' && 'bg-blue-100 text-blue-700',
                )}
              >
                {variant === 'danger' ? (
                  <Trash2 className="size-5" aria-hidden="true" />
                ) : variant === 'warning' ? (
                  <AlertTriangle className="size-5" aria-hidden="true" />
                ) : (
                  <Info className="size-5" aria-hidden="true" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h2
                  id="admin-confirm-title"
                  className="text-base font-semibold text-slate-900"
                >
                  {pending.options.title}
                </h2>
                {pending.options.description && (
                  <p
                    id="admin-confirm-desc"
                    className="mt-1.5 text-sm leading-relaxed text-slate-600"
                  >
                    {pending.options.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                aria-label="Đóng hộp thoại xác nhận"
                onClick={() => closeConfirm(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {pending.options.detail && (
              <div
                className={cn(
                  'mt-4 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line',
                  variant === 'danger'
                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                    : variant === 'warning'
                      ? 'border-amber-200 bg-amber-50 text-amber-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700',
                )}
              >
                {pending.options.detail}
              </div>
            )}

            {requireText && (
              <div className="mt-4">
                <label
                  htmlFor="admin-confirm-require-input"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  Nhập <strong className="font-mono text-rose-700">{requireText}</strong> để xác
                  nhận thao tác này:
                </label>
                <input
                  id="admin-confirm-require-input"
                  type="text"
                  autoFocus
                  value={typedConfirm}
                  onChange={(e) => setTypedConfirm(e.target.value)}
                  placeholder={requireText}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-500 focus:outline-none"
                />
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => closeConfirm(false)}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {pending.options.cancelLabel ?? 'Hủy'}
              </button>
              <button
                ref={confirmButtonRef}
                type="button"
                disabled={confirmBlocked}
                onClick={() => closeConfirm(true)}
                className={cn(
                  'cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                  variant === 'danger' && 'bg-rose-600 hover:bg-rose-700',
                  variant === 'warning' && 'bg-amber-600 hover:bg-amber-700',
                  variant === 'primary' && 'bg-admin-primary hover:bg-admin-primary-hover',
                )}
              >
                {pending.options.confirmLabel ??
                  (variant === 'danger' ? 'Xác nhận xóa' : 'Xác nhận')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Stack */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 bottom-4 z-[75] flex w-full max-w-sm flex-col gap-2"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-lg transition-all',
              item.variant === 'success' && 'border-emerald-200',
              item.variant === 'error' && 'border-rose-200',
              item.variant === 'warning' && 'border-amber-200',
              item.variant === 'info' && 'border-blue-200',
            )}
          >
            {item.variant === 'success' && (
              <CheckCircle2 className="mt-0.5 size-4.5 shrink-0 text-emerald-600" aria-hidden="true" />
            )}
            {item.variant === 'error' && (
              <XCircle className="mt-0.5 size-4.5 shrink-0 text-rose-600" aria-hidden="true" />
            )}
            {item.variant === 'warning' && (
              <AlertTriangle className="mt-0.5 size-4.5 shrink-0 text-amber-600" aria-hidden="true" />
            )}
            {item.variant === 'info' && (
              <Info className="mt-0.5 size-4.5 shrink-0 text-blue-600" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{item.description}</p>
              )}
            </div>
            <button
              type="button"
              aria-label="Đóng thông báo"
              onClick={() => dismissToast(item.id)}
              className="cursor-pointer rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </AdminFeedbackContext.Provider>
  )
}

/**
 * Access the unified Admin Confirm Modal and Toast notifications.
 * Falls back cleanly when a component is rendered standalone outside AdminShell (e.g. unit tests).
 */
export function useAdminFeedback(): AdminFeedbackContextValue {
  const ctx = useContext(AdminFeedbackContext)
  return useMemo(() => {
    if (ctx) return ctx
    return {
      confirm: async (options: AdminConfirmOptions) => {
        if (typeof window === 'undefined') return false
        const text = options.description
          ? `${options.title}\n${options.description}`
          : options.title
        return window.confirm(text)
      },
      toast: () => {},
      notifySuccess: () => {},
      notifyError: () => {},
      notifyWarning: () => {},
      notifyInfo: () => {},
    }
  }, [ctx])
}
