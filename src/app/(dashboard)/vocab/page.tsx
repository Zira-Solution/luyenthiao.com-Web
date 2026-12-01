import type { Metadata } from 'next'

import { VocabLibraryView } from '@/components/vocab'
import { ROUTES } from '@/constants'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Kho từ vựng',
    description: 'Tra cứu kho từ vựng tiếng Anh theo cấp độ, chủ đề và lưu vào sổ tay học tập.',
    keywords: ['kho từ vựng', 'tra cứu từ vựng', 'học từ vựng tiếng Anh'],
    canonical: ROUTES.VOCAB,
  })
}

export default function VocabPage(): React.ReactElement {
  return <VocabLibraryView />
}
