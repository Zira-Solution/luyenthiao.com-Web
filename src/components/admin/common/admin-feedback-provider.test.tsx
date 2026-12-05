import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AdminFeedbackProvider, useAdminFeedback } from './admin-feedback-provider'
import { useAdminEditorGuards } from './use-admin-editor-guards'

function FeedbackHarness({
  onResult,
  requireText,
}: {
  onResult: (ok: boolean) => void
  requireText?: string
}) {
  const { confirm, notifySuccess } = useAdminFeedback()
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          void confirm({
            title: 'Xóa bản ghi?',
            description: 'Hành động này không thể hoàn tác.',
            detail: 'Chi tiết cảnh báo',
            confirmLabel: 'Xác nhận xóa',
            variant: 'danger',
            requireText,
          }).then(onResult)
        }}
      >
        Open Confirm
      </button>
      <button type="button" onClick={() => notifySuccess('Lưu thành công', 'Đã đồng bộ máy chủ')}>
        Show Toast
      </button>
    </div>
  )
}

function EditorGuardHarness({ dirty, onSave }: { dirty: boolean; onSave: () => void }) {
  useAdminEditorGuards({ dirty, onSave })
  return <div>Editor</div>
}

describe('AdminFeedbackProvider & useAdminEditorGuards', () => {
  afterEach(() => {
    cleanup()
  })

  it('opens Confirm Modal instead of window.confirm and resolves true/false', async () => {
    const windowConfirmSpy = vi.spyOn(window, 'confirm')
    const onResult = vi.fn()
    render(
      <AdminFeedbackProvider>
        <FeedbackHarness onResult={onResult} />
      </AdminFeedbackProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Open Confirm' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Xóa bản ghi?')).toBeInTheDocument()
    expect(screen.getByText('Chi tiết cảnh báo')).toBeInTheDocument()
    expect(windowConfirmSpy).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận xóa' }))
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(true))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    windowConfirmSpy.mockRestore()
  })

  it('requires typing keyword when requireText is specified', async () => {
    const onResult = vi.fn()
    render(
      <AdminFeedbackProvider>
        <FeedbackHarness onResult={onResult} requireText="XOA" />
      </AdminFeedbackProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Open Confirm' }))
    const confirmBtn = screen.getByRole('button', { name: 'Xác nhận xóa' })
    expect(confirmBtn).toBeDisabled()

    fireEvent.change(screen.getByPlaceholderText('XOA'), { target: { value: 'XOA' } })
    expect(confirmBtn).toBeEnabled()
    fireEvent.click(confirmBtn)
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(true))
  })

  it('renders toast notification and dismisses it', () => {
    render(
      <AdminFeedbackProvider>
        <FeedbackHarness onResult={vi.fn()} />
      </AdminFeedbackProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Show Toast' }))
    expect(screen.getByText('Lưu thành công')).toBeInTheDocument()
    expect(screen.getByText('Đã đồng bộ máy chủ')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Đóng thông báo' }))
    expect(screen.queryByText('Lưu thành công')).not.toBeInTheDocument()
  })

  it('triggers onSave on Ctrl+S and prevents beforeunload when dirty', () => {
    const onSave = vi.fn()
    render(<EditorGuardHarness dirty={true} onSave={onSave} />)

    fireEvent.keyDown(window, { key: 's', ctrlKey: true })
    expect(onSave).toHaveBeenCalledTimes(1)

    const unloadEvent = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(unloadEvent)
    expect(unloadEvent.defaultPrevented).toBe(true)
  })
})
