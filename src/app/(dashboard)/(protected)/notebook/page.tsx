import type { Metadata } from 'next'

import { NotebookView } from '@/components/notebook'
import { ROUTES } from '@/constants'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Sổ tay từ vựng',
    description: 'Tra cứu và ôn lại những từ vựng tiếng Anh bạn đã lưu.',
    keywords: ['sổ tay từ vựng', 'từ vựng tiếng Anh', 'ôn từ vựng'],
    canonical: ROUTES.NOTEBOOK,
  })
}

export default function NotebookPage(): React.ReactElement {
  return <NotebookView />
}
