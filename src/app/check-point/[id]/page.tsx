import type { Metadata } from 'next'

import { ExamCheckpoint } from '@/components/exam'
import { getPublicExams } from '@/lib/api/public'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'
import checkpointData from '@/mocks/checkpoints.json'

type CheckpointKey = keyof typeof checkpointData

interface PageProps {
  params: Promise<{ id: string }>
}

const DEFAULT_CHECKPOINT_META = {
  level: 'movers',
  levelName: 'LUYỆN THI',
  challengeNumber: 1,
  totalMinutes: 45,
  parts: [],
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  if (id === 'demo') {
    return fetchPageSiteMetadata({
      title: 'Đề thi Demo miễn phí',
      description: 'Trải nghiệm làm đề thi thử chính thức trực tuyến trên {siteName}.',
      keywords: ['đề thi demo', 'thi thử tiếng anh'],
      canonical: `/check-point/${id}`,
    })
  }
  const examsRes = await getPublicExams()
  const remoteExam = examsRes.ok ? examsRes.data.find((e) => e.id === id) : undefined
  if (remoteExam) {
    return fetchPageSiteMetadata({
      title: `${remoteExam.levelName || remoteExam.levelSlug.toUpperCase()} - ${remoteExam.name}`,
      description: `Chọn chế độ làm bài: ${remoteExam.name} trên {siteName}.`,
      keywords: [remoteExam.levelSlug.toLowerCase(), remoteExam.name.toLowerCase(), 'thi thử'],
      canonical: `/check-point/${id}`,
    })
  }
  const data = checkpointData[id as CheckpointKey]
  if (!data) {
    return fetchPageSiteMetadata({
      title: 'Phòng thi trực tuyến',
      description:
        'Làm bài thi thử tiếng Anh theo cấu trúc chuẩn Cambridge / TOEFL Primary trên {siteName}.',
      keywords: ['phòng thi trực tuyến', 'thi thử tiếng anh'],
      canonical: `/check-point/${id}`,
    })
  }
  return fetchPageSiteMetadata({
    title: `${data.levelName} - Thử thách ${data.challengeNumber}`,
    description: `Chọn chế độ làm bài: ${data.levelName} thử thách ${data.challengeNumber} trên {siteName}.`,
    keywords: [data.levelName.toLowerCase(), 'thử thách', 'thi thử'],
    canonical: `/check-point/${id}`,
  })
}

export default async function CheckPointPage({ params }: PageProps) {
  const { id } = await params
  const data = checkpointData[id as CheckpointKey] ?? DEFAULT_CHECKPOINT_META

  return <ExamCheckpoint id={id} initialData={data} />
}
