import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { NotebookView } from '@/components/notebook/notebook-view'
import { ApiError } from '@/lib/api-client'
import { SiteConfigProvider } from '@/providers/site-config-provider'
import notebook from '@/schemas/__fixtures__/notebook.json'
import { notebookSchema, toNotebookWords } from '@/schemas/notebook'

const words = toNotebookWords(notebookSchema.parse(notebook))
const update = vi.fn()
const remove = vi.fn()
const query = { data: words, isPending: false, error: null, refetch: vi.fn() }

vi.mock('@/hooks/use-notebook', () => ({
  useMyNotebook: () => query,
  useUpdateNotebookEntry: () => ({ mutate: update, isPending: false }),
  useDeleteNotebookEntry: () => ({ mutate: remove, isPending: false }),
}))

const sampleGrammarTopics = [
  {
    id: 1,
    title: 'Present Simple (Thì hiện tại đơn)',
    level: 'starters',
    summary: 'Diễn tả thói quen hằng ngày.',
    formula: 'S + V(s/es)',
    explanation: 'Chia động từ theo chủ ngữ số ít hoặc số nhiều.',
    examples: [{ en: 'She reads daily.', vi: 'Cô ấy đọc sách mỗi ngày.' }],
    tips: 'Nhớ thêm s/es cho he/she/it.',
    sortOrder: 1,
    active: true,
  },
]

vi.mock('@/hooks/use-grammar', () => ({
  usePublicGrammar: () => ({
    data: sampleGrammarTopics,
    isPending: false,
    error: null,
    refetch: vi.fn(),
  }),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

describe('NotebookView', () => {
  afterEach(() => {
    cleanup()
    update.mockReset()
    remove.mockReset()
    query.data = words
    vi.restoreAllMocks()
  })

  it('renders the student words', () => {
    render(<NotebookView />)
    for (const w of words) expect(screen.getAllByText(w.word).length).toBeGreaterThan(0)
  })

  it('renders interactive grammar topics inside grammar tab', () => {
    render(<NotebookView />)
    fireEvent.click(screen.getByText('Ngữ pháp'))
    expect(screen.getByText('Present Simple (Thì hiện tại đơn)')).toBeInTheDocument()
    expect(screen.getByText('S + V(s/es)')).toBeInTheDocument()
    expect(screen.getByText('She reads daily.')).toBeInTheDocument()
  })

  it('deletes a word after confirmation', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<NotebookView />)
    const first = words[0]
    if (!first) throw new Error('expected a word')
    fireEvent.click(screen.getByRole('button', { name: `Xoá ${first.word}` }))
    expect(remove).toHaveBeenCalledWith(first.id, expect.anything())
  })

  it('does not delete when the confirmation is cancelled', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<NotebookView />)
    const first = words[0]
    if (!first) throw new Error('expected a word')
    fireEvent.click(screen.getByRole('button', { name: `Xoá ${first.word}` }))
    expect(remove).not.toHaveBeenCalled()
  })

  it('shows the API message when a mutation fails', () => {
    update.mockImplementation((_vars: unknown, options?: { onError?: (e: unknown) => void }) => {
      options?.onError?.(new ApiError('Không tìm thấy từ trong sổ tay.', 404, null, true))
    })
    render(<NotebookView />)
    const first = words[0]
    if (!first) throw new Error('expected a word')
    fireEvent.click(screen.getByRole('button', { name: `Đánh dấu sao ${first.word}` }))
    expect(screen.getByRole('alert').textContent).toBe('Không tìm thấy từ trong sổ tay.')
  })

  it('exposes the star state and toggles it', () => {
    render(<NotebookView />)
    const first = words[0]
    if (!first) throw new Error('expected a word')
    const star = screen.getByRole('button', { name: `Đánh dấu sao ${first.word}` })
    expect(star.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(star)
    expect(update).toHaveBeenCalledWith({ id: 3, patch: { isFavorite: true } }, expect.anything())
  })

  it('flips a card with its flip button, not when pressing the star', () => {
    render(<NotebookView />)
    const first = words[0]
    if (!first) throw new Error('expected a word')
    const flip = screen.getByRole('button', { name: `Lật thẻ ${first.word}` })
    expect(flip.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(screen.getByRole('button', { name: `Đánh dấu sao ${first.word}` }))
    expect(flip.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(flip)
    expect(flip.getAttribute('aria-pressed')).toBe('true')
  })

  it('shows the empty notebook message', () => {
    query.data = []
    render(<NotebookView />)
    expect(
      screen.getByText('Sổ tay trống. Từ bạn tra trong lúc làm bài sẽ xuất hiện ở đây.'),
    ).toBeTruthy()
  })

  it('filters words by memorized status and saves updated notes inline', () => {
    const first = words[0]
    const second = words[1]
    if (!first || !second) throw new Error('expected at least 2 words in fixture')
    query.data = [
      { ...first, memorized: true, notes: 'Ghi chu cu' },
      { ...second, memorized: false, notes: null },
    ]
    render(<NotebookView />)

    fireEvent.change(screen.getByLabelText('Lọc trạng thái thuộc từ'), {
      target: { value: 'memorized' },
    })
    expect(screen.getAllByText(first.word).length).toBeGreaterThan(0)
    expect(screen.queryByText(second.word)).toBeNull()

    expect(screen.getByText('Ghi chu cu')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: `Sửa ghi chú ${first.word}` }))
    fireEvent.change(screen.getByLabelText(`Ghi chú ${first.word}`), {
      target: { value: 'Ghi chu moi' },
    })
    fireEvent.click(screen.getByRole('button', { name: `Lưu ghi chú ${first.word}` }))
    expect(update).toHaveBeenCalledWith(
      { id: first.id, patch: { notes: 'Ghi chu moi' } },
      expect.anything(),
    )
  })

  it('renders English copy when locale is en', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <NotebookView />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByText('Vocabulary Notebook')).toBeInTheDocument()
    expect(screen.getByText('Word Bank')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Grammar'))
    expect(screen.getByText('Usage & Explanation')).toBeInTheDocument()
    expect(screen.getByText('Present Simple (Thì hiện tại đơn)')).toBeInTheDocument()
  })
})
