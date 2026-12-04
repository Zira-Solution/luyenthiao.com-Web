export const APP_NAME = 'luyenthiao.com'
export const APP_DESCRIPTION =
  'Luyện thi tiếng Anh trực tuyến: làm bài thi thử, luyện Nghe, Nói, Đọc, Viết và theo dõi tiến bộ.'

export const ROUTES = {
  HOME: '/',
  CHALLENGES: '/challenges',
  CHALLENGES_LEVEL: '/challenges/[slug]',
  CHALLENGE_ROOM: '/challenges/room/[code]',
  CHALLENGE_RESULT: '/challenges/result/[id]',
  HISTORY: '/history',
  NOTEBOOK: '/notebook',
  VOCAB: '/vocab',
  NOTIFICATIONS: '/notifications',
  PLACEMENT_TEST: '/placement-test',
  RANKING: '/ranking',
  SCHOOL_RANKING: '/school-ranking',
  TASKS: '/tasks',
  TEST_RESULT: '/testresult',
  LOGIN: '/login',
  SIGNUP: '/signup',
  AUTH_CALLBACK: '/auth/callback',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  ACCOUNT: '/account',
  ACCOUNT_CHANGE_PASSWORD: '/account/change-password',
  ADMIN_HOME: '/admin',
  ADMIN_EXAM: '/admin/exam',
  ADMIN_EXAM_DETAIL: '/admin/exam/[id]',
  ADMIN_QUESTIONS: '/admin/questions',
  ADMIN_GRADING: '/admin/grading',
  ADMIN_GRADING_WRITING: '/admin/grading/writing/[id]',
  ADMIN_GRADING_SPEAKING: '/admin/grading/speaking/[id]',
  ADMIN_PLANETS: '/admin/planets',
  ADMIN_SITE_CONFIG: '/admin/site-config',
  ADMIN_MEDIA: '/admin/media',
  ADMIN_VOCAB: '/admin/vocab',
  ADMIN_GRAMMAR: '/admin/grammar',
  ADMIN_TASKS: '/admin/tasks',
  ADMIN_SCHOOLS: '/admin/schools',
  ADMIN_NOTIFICATIONS: '/admin/notifications',
  ADMIN_USERS: '/admin/users',
  ADMIN_ATTEMPTS: '/admin/attempts',
  ADMIN_CHALLENGES: '/admin/challenges',
  ADMIN_AUDIT_LOGS: '/admin/audit-logs',
  WRITE: '/write',
  WRITE_TEST: '/write/[slug]',
  WRITE_RESULT: '/write/result/[id]',
  SPEAKING: '/speaking',
  SPEAKING_TEST: '/speaking/[slug]',
  SPEAKING_RESULT: '/speaking/result/[id]',
  SPEAKING_PREVIEW: '/speaking/result/[id]/preview',
} as const

/** Đề mock duy nhất hiện có — liên kết tạm cho nút Writing/Speaking trên topbar, thay bằng danh sách đề từ API khi có. */
export const DEMO_WRITE_TEST_PATH = '/write/writing-demo-1'
export const DEMO_SPEAKING_TEST_PATH = '/speaking/speaking-demo-1'

export * from './mascot'
