import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { SkillExamListView } from '@/components/exam/skill-exam-list-view'
import { DEMO_SPEAKING_TEST_PATH, DEMO_WRITE_TEST_PATH } from '@/constants'

describe('SkillExamListView', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders writing exams with level filter pills and real /write/:id links', () => {
    render(
      <SkillExamListView
        skill="writing"
        planets={[]}
        exams={[
          { id: 'w-1', name: 'Movers Writing #1', levelSlug: 'movers', levelName: 'MOVERS', skills: ['writing'], order: 1 },
          { id: 'w-2', name: 'Flyers Writing #1', levelSlug: 'flyers', levelName: 'FLYERS', skills: ['writing'], order: 2 },
        ]}
      />,
    )

    expect(screen.getByRole('link', { name: /Movers Writing #1/i })).toHaveAttribute('href', '/write/w-1')
    expect(screen.getByRole('link', { name: /Flyers Writing #1/i })).toHaveAttribute('href', '/write/w-2')
    expect(screen.getByRole('link', { name: /Làm bài Viết thử ngay/i })).toHaveAttribute(
      'href',
      DEMO_WRITE_TEST_PATH,
    )

    fireEvent.click(screen.getByRole('button', { name: /Flyers \(A2\)/i }))
    expect(screen.queryByRole('link', { name: /Movers Writing #1/i })).toBeNull()
    expect(screen.getByRole('link', { name: /Flyers Writing #1/i })).toBeInTheDocument()
  })

  it('shows demo speaking fallback when API list is null or empty', () => {
    render(<SkillExamListView skill="speaking" planets={[]} exams={null} />)
    expect(screen.getByRole('link', { name: /Mở bài Nói mẫu/i })).toHaveAttribute(
      'href',
      DEMO_SPEAKING_TEST_PATH,
    )
  })
})
