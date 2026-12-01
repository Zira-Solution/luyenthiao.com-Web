# Web Full BE-to-FE Integration Implementation Plan (Option A)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect every remaining backend capability and remove dead placeholder UI (`#`, `alert()`, hardcoded `0`, `!` badges) across Student Portal and Admin CMS under `luyenthiao.com-Web`.

**Architecture:** Clean incremental slices organized into 3 phases matching the approved spec: (1) Layout scroll & auth/contract fixes, (2) Real topbar/drawer stats & badges, public `/write` & `/speaking` directories, Notebook notes/filter, Challenge lobby & ExamPlayer/Result alignment, and (3) `SiteConfig` coverage (`authAssets`, `challengeAssets`), `BottomNav` live planet dropdown & routes, `HistoryView` cleanup, and `AdminOverview` Redis health widget. All server calls keep CI/offline fallbacks; Vitest tests follow jsdom/React Testing Library conventions using uppercase `D:\` drive path on Windows.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, TanStack Query v5, Zustand v5, Zod v4, Socket.IO client, Vitest.

---

## File Map

- Modify: `src/app/(dashboard)/layout.tsx`, `src/components/dashboard/dashboard-view.tsx`
- Modify: `src/types/auth.ts`, `src/app/signup/page.tsx`, `src/components/auth/signup-form.tsx`, `src/components/auth/signup-form.test.tsx`
- Modify: `src/components/notifications/notifications-view.tsx`, `src/components/notifications/notifications-view.test.tsx`
- Modify: `src/lib/student-exam.ts` (plus unit test update/addition)
- Create: `src/components/common/nav-rank-stats.tsx`, `src/components/common/tasks-badge.tsx`, `src/components/common/nav-live-widgets.test.tsx`
- Modify: `src/hooks/use-tasks.ts`, `src/components/common/topbar.tsx`, `src/components/common/mobile-nav-drawer.tsx`, `src/components/common/topbar-admin-entry.test.tsx`
- Modify: `src/constants/index.ts`, `src/lib/route-access.ts`, `src/lib/route-access.test.ts`
- Create: `src/components/exam/skill-exam-list-view.tsx`, `src/app/(dashboard)/write/page.tsx`, `src/app/(dashboard)/speaking/page.tsx`
- Modify: `src/components/exam/index.ts`, `src/app/testlevels/[level]/page.tsx`, `src/components/testlevels/level-header.tsx`, `src/components/writing/writing-flow.tsx`, `src/components/writing/writing-result.tsx`
- Modify: `src/schemas/notebook.ts`, `src/components/notebook/notebook-view.tsx`, `src/components/notebook/notebook-view.test.tsx`
- Modify: `src/components/challenges/challenge-lobby-view.tsx`, `src/components/challenges/challenge-room-view.tsx`, `src/components/challenges/challenge-result-view.tsx`, `src/components/challenges/challenge-views.test.tsx`, `src/schemas/planet.ts`
- Modify: `src/components/exam/exam-player.tsx`, `src/components/exam/exam-result-view.tsx`, `src/components/exam/student-exam-flows.test.tsx`
- Modify: `src/components/admin/site-config/site-config-defaults.ts`, `src/components/auth/learning-garden-scene.tsx`, `src/components/auth/auth-page-shell.tsx`, `src/lib/site-config.ts`, `src/lib/site-config.test.ts`
- Modify: `src/components/common/bottom-nav.tsx`, `src/components/common/bottom-nav.test.tsx`
- Modify: `src/components/history/history-view.tsx`, `src/components/history/history-view.test.tsx`
- Modify: `src/schemas/admin-stats.ts`, `src/lib/api/admin/stats.ts`, `src/hooks/admin/use-admin-stats.ts`, `src/hooks/admin/index.ts`, `src/components/admin/overview/admin-overview.tsx`, `src/components/admin/overview/admin-overview.test.tsx`

---

### Task 1: Scrollable `(dashboard)` Layout, Bug-Report Button Removal & `/signup` Route Fix

**Files:**
- Modify: `src/app/(dashboard)/layout.tsx:15-39`
- Modify: `src/components/dashboard/dashboard-view.tsx:60-165`
- Modify: `src/components/common/topbar.tsx:465`

- [ ] **Step 1: Verify `DashboardView` outer container class and add layout assertions if needed**

Read `src/components/dashboard/dashboard-view.tsx:60-165` and `src/components/dashboard/dashboard-view.test.tsx` before editing to check existing container classes and tests.

- [ ] **Step 2: Write failing test ensuring Topbar Sign Up navigates to `ROUTES.SIGNUP` (`/signup`) and `(dashboard)` removes dead bug report button**

Create or append test in `src/components/common/topbar-admin-entry.test.tsx` (or new `src/components/common/nav-live-widgets.test.tsx`) asserting clicking `"Đăng ký"` in `<Topbar />` calls `router.push('/signup')`.

- [ ] **Step 3: Apply edits**

In `src/app/(dashboard)/layout.tsx`:
- Change `<main className="scrollbar-game flex w-full flex-1 flex-col items-center justify-center overflow-hidden">` to:
  `<main className="scrollbar-game flex w-full flex-1 flex-col items-center overflow-x-hidden overflow-y-auto">`
- Remove `<div className="absolute right-0 bottom-44 z-50 hidden md:flex">...Báo cáo lỗi...</div>`.

In `src/components/dashboard/dashboard-view.tsx`: ensure root wrapper retains full-height centered viewport framing (`h-full justify-center overflow-hidden`).

In `src/components/common/topbar.tsx:465`: change `const handleRegister = () => router.push('/register')` to `const handleRegister = () => router.push(ROUTES.SIGNUP)`.

- [ ] **Step 4: Run targeted tests**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/common/topbar-admin-entry.test.tsx components/dashboard/dashboard-view.test.tsx`
Expected: PASS.

---

### Task 2: Notifications Unread Safety Filter & Speaking `maxScore` (`10`) Alignment

**Files:**
- Modify: `src/components/notifications/notifications-view.tsx:37-45`
- Modify: `src/components/notifications/notifications-view.test.tsx`
- Modify: `src/lib/student-exam.ts:38-58`

- [ ] **Step 1: Read tail of `src/components/notifications/notifications-view.test.tsx` and write failing test**

Add a test in `src/components/notifications/notifications-view.test.tsx` where `useMyNotifications('unread')` returns mixed `[ { read: false }, { read: true } ]` items and assert only the unread notification renders when `filter === 'unread'`, plus a test in `src/components/exam/student-exam-flows.test.tsx` checking `computeManualMaxScore` returns `10` for speak parts and `5` for write parts when `maxScore` is omitted.

- [ ] **Step 2: Run tests to verify failure**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/notifications/notifications-view.test.tsx components/exam/student-exam-flows.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement safety filter and `maxScore` fallback**

In `src/components/notifications/notifications-view.tsx:41`:

```ts
  const visible = filter === 'unread' ? (data ?? []).filter((n) => !n.read) : (data ?? []);
```

In `src/lib/student-exam.ts`:

```ts
export function computeManualMaxScore(exam: Exam): number {
  let total = 0
  for (const s of exam.structures) {
    for (const p of s.parts) {
      if (p.kind !== 'write' && p.kind !== 'speak') continue
      const fallback = p.kind === 'speak' ? 10 : 5
      total += typeof p.maxScore === 'number' && p.maxScore > 0 ? p.maxScore : fallback
    }
  }
  return total
}

function objectivePartCount(part: ExamPart): number {
  if (part.kind === 'write' || part.kind === 'speak') {
    const fallback = part.kind === 'speak' ? 10 : 5
    return typeof part.maxScore === 'number' && part.maxScore > 0 ? part.maxScore : fallback
  }
  let count = 0
  for (const q of part.questions) {
    if (q.isExample) continue
    count += part.kind === 'multichoice' ? 1 : q.details.length
  }
  return count
}
```

- [ ] **Step 4: Run tests to verify pass**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/notifications/notifications-view.test.tsx components/exam/student-exam-flows.test.tsx`
Expected: PASS.

---

### Task 3: Signup School Selector (`GET /api/schools/public`) & `redirect` Parameter

**Files:**
- Modify: `src/types/auth.ts:11-16`
- Modify: `src/app/signup/page.tsx:1-26`
- Modify: `src/components/auth/signup-form.tsx:1-120` (+ form bottom lines for school select)
- Modify: `src/components/auth/signup-form.test.tsx:1-49`

- [ ] **Step 1: Read tail of `src/components/auth/signup-form.tsx` (101-327 in targeted chunks) and add failing test in `signup-form.test.tsx`**

Test in `src/components/auth/signup-form.test.tsx`:
- Renders `<SignupForm schools={[{ id: 7, name: 'THCS Chu Văn An', province: 'Hà Nội' }]} />`
- Fills required fields, chooses school `7`, submits -> asserts `mutate` receives `schoolId: 7`.
- When `useAuthStore` transitions to `status === 'authenticated'` with `?redirect=%2Fchallenges`, asserts `hardNavigate('/challenges')` is called (mock `@/lib/navigation` `{ hardNavigate: vi.fn() }`).

- [ ] **Step 2: Run test to verify failure**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/auth/signup-form.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `RegisterInput.schoolId`, `SignupPage` server fetch + `Suspense`, and `SignupForm` school select + `redirectTo`**

In `src/types/auth.ts`:
```ts
export interface RegisterInput {
  username: string
  password: string
  fullName: string
  email: string
  schoolId?: number
}
```

In `src/app/signup/page.tsx`:
```tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'

import { AuthPageShell } from '@/components/auth/auth-page-shell'
import { SignupForm } from '@/components/auth/signup-form'
import { APP_NAME, ROUTES } from '@/constants'
import { getPublicSchools } from '@/lib/api/public'
...
export default async function SignupPage(): Promise<React.ReactElement> {
  const schoolsRes = await getPublicSchools()
  const schools = schoolsRes.ok ? schoolsRes.data : []

  return (
    <AuthPageShell>
      <Suspense fallback={null}>
        <SignupForm schools={schools} />
      </Suspense>
    </AuthPageShell>
  )
}
```

In `src/components/auth/signup-form.tsx`:
- Accept `export function SignupForm({ schools = [] }: { schools?: PublicSchool[] })`.
- Add `schoolId: z.string().optional()` to `signupSchema`.
- Read `useSearchParams()`, `safeRedirectPath(searchParams.get('redirect'))`, and `useEffect(() => { if (status === 'authenticated') hardNavigate(redirectTo) }, [status, redirectTo])`.
- In `onSubmit`: parse `const parsedSchoolId = values.schoolId ? Number.parseInt(values.schoolId, 10) : undefined`, pass `...(parsedSchoolId && Number.isFinite(parsedSchoolId) ? { schoolId: parsedSchoolId } : {})` into `registerUser.mutate`, and navigate `onSuccess: () => router.push(redirectTo)`.
- Render `<select aria-label="Trường học (tùy chọn)" {...register('schoolId')}>` inside the form when `schools.length > 0`.

- [ ] **Step 4: Run test to verify pass**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/auth/signup-form.test.tsx`
Expected: PASS.

---

### Task 4: Topbar & MobileNavDrawer Live Rank (`COIN` + `HẠNG`), Dynamic `TasksBadge`, and Query Invalidation

**Files:**
- Modify: `src/hooks/use-tasks.ts:19-25`
- Create: `src/components/common/nav-rank-stats.tsx`
- Create: `src/components/common/tasks-badge.tsx`
- Create: `src/components/common/nav-live-widgets.test.tsx`
- Modify: `src/components/common/topbar.tsx`
- Modify: `src/components/common/mobile-nav-drawer.tsx`
- Modify: `src/components/common/topbar-admin-entry.test.tsx`

- [ ] **Step 1: Write failing tests in `src/components/common/nav-live-widgets.test.tsx` and update mocks in `topbar-admin-entry.test.tsx`**

Tests in `src/components/common/nav-live-widgets.test.tsx`:
- `NavRankCards` renders `COIN = 0` and `HẠNG = —` for guests; renders formatted `totalPoints` (e.g. `1,250`) and `#4` when `useMyRank('all')` returns `{ rank: 4, totalPoints: 1250 }`; never renders `KIM CƯƠNG`.
- `TasksBadge` renders `null` when `0` claimable tasks (`done && !claimed`), renders count (`2`) when 2 claimable tasks exist, renders `9+` when > 9.
- `useClaimTask` invalidates `queryKeys.me()` (or `['me', 'rank']`) in `onSettled`.

- [ ] **Step 2: Run test to verify failure**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/common/nav-live-widgets.test.tsx`
Expected: FAIL (missing modules).

- [ ] **Step 3: Implement components & wire Topbar + MobileNavDrawer**

In `src/hooks/use-tasks.ts`:
```ts
export function useClaimTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: claimTask,
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myRank('all') }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myRank('week') }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myRank('month') }),
      ])
    },
  })
}
```

In `src/components/common/tasks-badge.tsx`:
- Uses `useMyTasks()` (query disabled for guests), counts `tasks.filter((t) => t.done && !t.claimed).length`, renders nothing when `<= 0`, else red badge pill (`variant: 'floating' | 'inline'`) showing `count > 9 ? '9+' : count`.

In `src/components/common/nav-rank-stats.tsx`:
- Exports `useNavRankStats()` or `<NavRankStats>{({ coins, rankDisplay }) => ...}</NavRankStats>` / `<NavRankDisplay variant="coin" | "rank" />` using `useMyRank('all')`:
  - Authenticated + data: `coins = data.totalPoints`, `rankLabel = data.rank > 0 ? `#${data.rank}` : '—'`
  - Guest/loading: `coins = 0`, `rankLabel = '—'`.
- In `Topbar` (mobile + desktop): replace `COIN` hardcoded `0` + `onClick={() => router.push('/')}` with `<NavRankStats ... />` navigating to `ROUTES.RANKING`, and replace `KIM CƯƠNG` card (`value={0}`) with `HẠNG` (`ic_trophy_3d.webp` or trophy icon, `label="HẠNG"`, formatted `rankLabel`, navigating to `ROUTES.RANKING`).
- Replace hardcoded `!` task badge in both `Topbar` and `MobileNavDrawer` with `<TasksBadge />`.
- Update `Topbar`: `active={pathname.startsWith('/write')}` (instead of `/writing`).
- Update `topbar-admin-entry.test.tsx`: mock `@/components/common/tasks-badge` (`TasksBadge: () => null`) and `@/components/common/nav-rank-stats` cleanly so `Topbar`/`MobileNavDrawer` render without `QueryClientProvider`.

- [ ] **Step 4: Run tests to verify pass**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/common/nav-live-widgets.test.tsx components/common/topbar-admin-entry.test.tsx`
Expected: PASS.

---

### Task 5: Public `/write` & `/speaking` Exam Directories, `LevelHeader` & `WritingFlow` Links

**Files:**
- Modify: `src/constants/index.ts`
- Modify: `src/lib/route-access.ts`
- Modify: `src/lib/route-access.test.ts`
- Create: `src/components/exam/skill-exam-list-view.tsx`
- Modify: `src/components/exam/index.ts`
- Create: `src/app/(dashboard)/write/page.tsx`
- Create: `src/app/(dashboard)/speaking/page.tsx`
- Modify: `src/components/common/topbar.tsx`, `src/components/common/mobile-nav-drawer.tsx`
- Modify: `src/app/testlevels/[level]/page.tsx`, `src/components/testlevels/level-header.tsx`
- Modify: `src/components/writing/writing-flow.tsx`, `src/components/writing/writing-result.tsx`

- [ ] **Step 1: Add failing `decideRoute` tests in `src/lib/route-access.test.ts` for public `/write` & `/speaking` while keeping `/write/...` & `/speaking/...` protected**

In `src/lib/route-access.test.ts`, add `'/write'` and `'/speaking'` to `PUBLIC` (while keeping `'/write/writing-demo-1'`, `'/speaking/result/9/preview'`, `'/write/foo.bar'` in `PROTECTED`).

- [ ] **Step 2: Run `route-access.test.ts` to verify failure**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run lib/route-access.test.ts`
Expected: FAIL on `'/write'` and `'/speaking'` redirecting to `/login`.

- [ ] **Step 3: Implement `EXACT_PUBLIC_PATHS` in `src/lib/route-access.ts` and `ROUTES.WRITE` / `ROUTES.SPEAKING` in `src/constants/index.ts`**

In `src/lib/route-access.ts`:
```ts
export const EXACT_PUBLIC_PATHS = ['/write', '/speaking'] as const
```
And in `decideRoute`:
```ts
  const isPublicExact = EXACT_PUBLIC_PATHS.includes(pathname as (typeof EXACT_PUBLIC_PATHS)[number])
  if (
    !hasAuthHint &&
    !isGuestDemoResult &&
    !isPublicExact &&
    (isIn(pathname, PROTECTED_SUBPATHS) || !isIn(pathname, PUBLIC_PATHS))
  ) { ... }
```

In `src/constants/index.ts`: add `WRITE: '/write'`, `SPEAKING: '/speaking'` to `ROUTES`.

- [ ] **Step 4: Build `<SkillExamListView />` (`src/components/exam/skill-exam-list-view.tsx`) and directory pages + wire navigation**

- `<SkillExamListView skill="writing" | "speaking" exams={exams} planets={planets} />`:
  - Renders planet filter pills (`Tất cả` + planets that match exams or visible planets)
  - Lists public exams matching `skill` linking to `/${skill === 'writing' ? 'write' : 'speaking'}/${exam.id}`
  - Renders quick demo CTA linking to `DEMO_WRITE_TEST_PATH` / `DEMO_SPEAKING_TEST_PATH`.
- `src/app/(dashboard)/write/page.tsx` and `src/app/(dashboard)/speaking/page.tsx`: `async` Server Components fetching `getPublicExams(undefined, 'writing' | 'speaking')` and `getPlanets()`, passing results to `<SkillExamListView />`.
- In `Topbar` & `MobileNavDrawer`:
  - `"Đề Thi Writing"` -> `ROUTES.WRITE`, `"Đề Thi Speaking"` -> `ROUTES.SPEAKING`.
  - `"Luyện Viết Thử"` -> async helper calling `fetchPublicExamsClient(undefined, 'writing')` navigating to `/write/${list[0].id}` if available else `ROUTES.WRITE`.
  - `"Luyện Nói Thử"` -> async helper calling `fetchPublicExamsClient(undefined, 'speaking')` navigating to `/speaking/${list[0].id}` if available else `ROUTES.SPEAKING`.
- In `src/app/testlevels/[level]/page.tsx`: pass `speakingExamId={exams?.find((e) => e.skills.includes('speaking'))?.id}` to `<LevelHeader />`.
- In `src/components/testlevels/level-header.tsx`: `videoHref = speakingExamId ? `/speaking/${speakingExamId}` : ROUTES.SPEAKING` instead of `DEMO_SPEAKING_TEST_PATH`.
- In `src/components/writing/writing-flow.tsx` & `src/components/writing/writing-result.tsx` (`WritingFlowRoute`): accept optional `backHref?: string` defaulting to `ROUTES.WRITE` (with `WritingFlowRoute` passing `exam.levelSlug ? `/testlevels/${exam.levelSlug}` : ROUTES.WRITE`).

- [ ] **Step 5: Run tests**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run lib/route-access.test.ts components/common/topbar-admin-entry.test.tsx components/exam/student-exam-flows.test.tsx`
Expected: PASS.

---

### Task 6: Notebook `notes` Editor & `memorized` Filter

**Files:**
- Modify: `src/schemas/notebook.ts:1-53`
- Modify: `src/components/notebook/notebook-view.tsx`
- Modify: `src/components/notebook/notebook-view.test.tsx`

- [ ] **Step 1: Inspect `src/components/notebook/notebook-view.test.tsx` and write failing tests**

Add failing tests in `src/components/notebook/notebook-view.test.tsx`:
- Filter dropdown / pills for memorized status (`Tất cả` / `Chưa thuộc` / `Đã thuộc`) filters words cleanly.
- Flipped card back shows `word.notes` and clicking edit note + saving calls `update.mutate({ id: word.id, patch: { notes: 'My note' } })`.

- [ ] **Step 2: Run test to verify failure**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/notebook/notebook-view.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Update `src/schemas/notebook.ts` & `src/components/notebook/notebook-view.tsx`**

In `src/schemas/notebook.ts`:
- Add `topic: z.string().default('')` inside `vocab` in `notebookSchema`.
- Add `topic: string` and `notes: string | null` to `NotebookWord` and `toNotebookWords` (`topic: row.vocab.topic ?? ''`, `notes: row.notes ?? null`).
- Update `export type NotebookPatch = Partial<Pick<NotebookWord, 'isFavorite' | 'memorized' | 'notes'>>`.

In `src/components/notebook/notebook-view.tsx`:
- Add `memorizedFilter: 'all' | 'memorized' | 'unmemorized'` (`aria-label="Lọc trạng thái thuộc từ"`) alongside search and level filters.
- Make card container `h-80` (`min-h-[20rem]`) with scrollable back face (`overflow-y-auto`) and inline notes viewer + editor on Card Back Side (stopping click propagation so typing/saving notes doesn't flip the card back), calling `update.mutate({ id: word.id, patch: { notes: draftNote.trim() } })`.

- [ ] **Step 4: Run test to verify pass**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/notebook/notebook-view.test.tsx`
Expected: PASS.

---

### Task 7: Challenge Lobby Contract, `ADVENTURE_WORLDS`, `ExamPlayer` & `ExamResultView` Fixes

**Files:**
- Modify: `src/components/challenges/challenge-lobby-view.tsx:64-90,240-260`
- Modify: `src/components/challenges/challenge-views.test.tsx`
- Modify: `src/schemas/planet.ts:175-208`
- Modify: `src/components/exam/exam-player.tsx:200-226,428-436`
- Modify: `src/components/exam/exam-result-view.tsx:45-60,151-197`
- Modify: `src/components/exam/student-exam-flows.test.tsx`

- [ ] **Step 1: Add failing tests**

- In `src/components/challenges/challenge-views.test.tsx`:
  - Assert `Số người tối đa` only offers `2`, `3`, `4` (not `6`).
  - When `initialSlug="movers"` and `usePublicExams()` only returns `'flyers'` exams, assert no flyers exam appears in the dropdown (`effectiveExamId` is `''`) and inline prompt offers 1-click switch to a level that has eligible exams.
- In `src/components/exam/student-exam-flows.test.tsx`:
  - Add test for `ExamResultView` when `attempt.totalQuestions === 0` (omits `0/0 câu trắc nghiệm đúng`) and when `attempt.exam?.data` parses with `examSchema` (computes distinct shields per structure rather than duplicating `overallShields`).

- [ ] **Step 2: Run tests to verify failure**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/challenges/challenge-views.test.tsx components/exam/student-exam-flows.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement fixes**

- `src/components/challenges/challenge-lobby-view.tsx`:
  - Change `<option value={6}>6 người</option>` to `<option value={3}>3 người</option>` (options `2`, `3`, `4`).
  - Remove `const pool = byLevel.length > 0 ? byLevel : allExams` fallback; keep strict `e.levelSlug === levelSlug` check for `filteredExams`, compute `availableLevels` from eligible `allExams` on other levels, and render 1-click level switch buttons when `filteredExams.length === 0`.
- `src/schemas/planet.ts`: set `comingSoon: false` on all `ADVENTURE_WORLDS` entries (`ioe`, `arabian`, `melody`).
- `src/components/exam/exam-player.tsx`:
  - In timer effect (`activeStructIdx === 0` reaching `prev <= 1`): if `structures.length > 1`, switch to structure index `1` (`setActiveStructIdx(1); setActivePartIdx(0)`); if `structures.length <= 1`, call `handleSubmitExam()`.
  - Replace hardcoded `/clone-assets/exam/MOVERS.824079bd.png` badge with styled pill showing `{exam.levelName || levelLabel(exam.levelSlug)}`.
- `src/components/exam/exam-result-view.tsx`:
  - Parse optional `attempt.exam?.data` via `examSchema.safeParse(...)`; when valid and `attempt.answers` present, run `gradeExam(parsed.data, attempt.answers)` and compute per-structure shields matched by structure name/order (`Nghe` -> struct 0, `Đọc & Viết` -> struct 1) using actual structure `correct / total`.
  - Only render `(${attempt.correctCount}/${attempt.totalQuestions} câu trắc nghiệm đúng)` when `attempt && attempt.totalQuestions > 0`; otherwise show status text (`hasPendingManual ? 'Đang chờ giáo viên chấm điểm' : 'Bài thi tự luận đã được chấm'`).

- [ ] **Step 4: Run tests to verify pass**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/challenges/challenge-views.test.tsx components/exam/student-exam-flows.test.tsx`
Expected: PASS.

---

### Task 8: `SiteConfig` Remaining Sections (`authAssets` & `challengeAssets`)

**Files:**
- Modify: `src/components/admin/site-config/site-config-defaults.ts:41-43`
- Modify: `src/lib/site-config.ts`
- Modify: `src/lib/site-config.test.ts`
- Modify: `src/components/auth/learning-garden-scene.tsx:81-91`
- Modify: `src/components/auth/auth-page-shell.tsx:112-127`
- Modify: `src/components/challenges/challenge-lobby-view.tsx`, `src/components/challenges/challenge-room-view.tsx`, `src/components/challenges/challenge-result-view.tsx`

- [ ] **Step 1: Add failing unit tests for `resolveOptionalSiteAsset` in `src/lib/site-config.test.ts`**

Verify `resolveOptionalSiteAsset(defaultUrl, defaultUrl)` returns `null`, `resolveOptionalSiteAsset('', defaultUrl)` returns `null`, and `resolveOptionalSiteAsset('https://cdn.example.com/arena.webp', defaultUrl)` returns `'https://cdn.example.com/arena.webp'`.

- [ ] **Step 2: Run `site-config.test.ts` to verify failure**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run lib/site-config.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `resolveOptionalSiteAsset`, `authAssets.background` default, and wire auth & challenge components**

- `src/components/admin/site-config/site-config-defaults.ts`:
  ```ts
  authAssets: {
    mascot: '/clone-assets/bingo-vn.png',
    background: '/assets/learning-garden/background/sky_daytime_illustrated.webp',
  },
  ```
- `src/lib/site-config.ts`: export `resolveOptionalSiteAsset(configured: string | undefined, defaultPlaceholder: string): string | null`.
- `src/components/auth/learning-garden-scene.tsx`: `useSiteConfig()` -> `resolveAsset(config.authAssets.mascot, DEFAULT_SITE_CONFIG_CLIENT.authAssets.mascot, '/assets/learning-garden/island/garden_island_diorama.png')` for diorama `src`.
- `src/components/auth/auth-page-shell.tsx`: `useSiteConfig()` -> `resolveAsset(config.authAssets.background, DEFAULT_SITE_CONFIG_CLIENT.authAssets.background, '/assets/learning-garden/background/sky_daytime_illustrated.webp')` for sky backdrop `src`.
- `ChallengeLobbyView`, `ChallengeRoomView`: wrap outer container with `relative isolate` and conditionally render `<img src={customBgSrc} alt="" aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full object-cover opacity-35" />` when `resolveOptionalSiteAsset(config.challengeAssets.background, DEFAULT_SITE_CONFIG_CLIENT.challengeAssets.background ?? '')` is non-null. Same for `ChallengeResultView` with `challengeAssets.resultBackground`.

- [ ] **Step 4: Run tests**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run lib/site-config.test.ts components/challenges/challenge-views.test.tsx`
Expected: PASS.

---

### Task 9: `BottomNav` Planet Picker & Real Routes + `HistoryView` Cleanup

**Files:**
- Modify: `src/app/(dashboard)/layout.tsx`
- Modify: `src/components/common/bottom-nav.tsx`
- Modify: `src/components/common/bottom-nav.test.tsx`
- Modify: `src/components/history/history-view.tsx`
- Modify: `src/components/history/history-view.test.tsx`

- [ ] **Step 1: Update/add failing tests in `bottom-nav.test.tsx` & `history-view.test.tsx`**

- In `src/components/common/bottom-nav.test.tsx`:
  - Render `<BottomNav planets={[...]} />`, verify left & right live items (`TẤT CẢ`, `SỔ TAY`, `KHO`, `ĐẤU TRƯỜNG`, `XẾP HẠNG`), click `"TẤT CẢ CẤP ĐỘ"` toggle button and verify planet menu opens showing links to `/testlevels/...`.
- In `src/components/history/history-view.test.tsx`: assert neither `"Quy đổi khiên"` button nor `Google Play` / `App Store` `#` links are rendered.

- [ ] **Step 2: Run tests to verify failure**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/common/bottom-nav.test.tsx components/history/history-view.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement changes**

- `src/app/(dashboard)/layout.tsx`: convert `DashboardLayout` to `async`, fetch `getPlanets()` (`const planets = planetsRes.ok ? planetsRes.data : toPlanets(fixturePlanets)`), pass `<BottomNav planets={planets} />`.
- `src/components/common/bottom-nav.tsx`:
  - Accept `{ planets = [] }: { planets?: Planet[] }`.
  - Turn `"TẤT CẢ CẤP ĐỘ"` into a button opening an accessible upward popover (`aria-expanded`) listing `planets` links (`planet.href`, `planet.name`, `planet.description`).
  - Replace the 3 `#` `NAV_ITEMS_RIGHT` items with:
    1) `href: ROUTES.VOCAB`, `labelLine1: 'KHO'`, `labelLine2: 'TỪ VỰNG'`
    2) `href: ROUTES.CHALLENGES`, `labelLine1: 'ĐẤU'`, `labelLine2: 'TRƯỜNG'`
    3) `href: ROUTES.RANKING`, `labelLine1: 'BẢNG'`, `labelLine2: 'XẾP HẠNG'`
- `src/components/history/history-view.tsx`: remove dead `"Quy đổi khiên"` button (`alert(...)`) and remove the dead placeholder QR / App Store / Google Play footer card (`lines 324-359`).

- [ ] **Step 4: Run tests to verify pass**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/common/bottom-nav.test.tsx components/history/history-view.test.tsx`
Expected: PASS.

---

### Task 10: Admin Overview Redis Health Card (`GET /api/health/redis`)

**Files:**
- Modify: `src/schemas/admin-stats.ts`
- Modify: `src/lib/api/admin/stats.ts`
- Modify: `src/hooks/admin/use-admin-stats.ts`
- Modify: `src/hooks/admin/index.ts`
- Modify: `src/components/admin/overview/admin-overview.tsx`
- Modify: `src/components/admin/overview/admin-overview.test.tsx`

- [ ] **Step 1: Write failing test assertions in `src/components/admin/overview/admin-overview.test.tsx`**

Update `@/hooks/admin` mock in `admin-overview.test.tsx` to include `useRedisHealth` returning `{ data: { status: 'ok', latencyMs: 3, redis: { status: 'ready', isReady: true, usedMemoryHuman: '1.2M', totalKeysEstimated: 18 } }, isLoading: false, error: null }`, and assert `Redis Cache` + `Hoạt động (3ms)` appear in `<AdminOverview />`.

- [ ] **Step 2: Run test to verify failure**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
`npx vitest run components/admin/overview/admin-overview.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement Zod schema, API client, hook & UI widget**

- `src/schemas/admin-stats.ts`:
  ```ts
  export const redisHealthSchema = z.object({
    status: z.enum(['ok', 'degraded', 'down']),
    latencyMs: z.number(),
    redis: z
      .object({
        status: z.string(),
        isReady: z.boolean(),
        uptimeSeconds: z.number().optional(),
        usedMemoryHuman: z.string().optional(),
        connectedClients: z.number().optional(),
        totalKeysEstimated: z.number().optional(),
      })
      .optional(),
    error: z.string().optional(),
  })
  export type RedisHealth = z.output<typeof redisHealthSchema>
  ```
- `src/lib/api/admin/stats.ts`: export `getRedisHealth()` calling public `apiFetch<unknown>('/health/redis')` parsed via `parseOrThrow(redisHealthSchema, res, '/health/redis')`.
- `src/hooks/admin/use-admin-stats.ts` & `src/hooks/admin/index.ts`: export `useRedisHealth()` (`queryKey: ['admin', 'health', 'redis']`).
- `src/components/admin/overview/admin-overview.tsx`: render a compact `RedisHealth` operational card (`data-testid="card-redis-health"`) showing status (`Hoạt động` / `Suy giảm` / `Ngừng kết nối`), latency (`ms`), and optional `usedMemoryHuman` / `totalKeysEstimated`.

- [ ] **Step 4: Run test & full Tier 1 verification**

Run in `D:\luyenthiao\luyenthiao.com-Web\src`:
- `npx vitest run components/admin/overview/admin-overview.test.tsx` -> PASS
- `npx tsc --noEmit` -> 0 errors
- `npm run lint` -> no new errors beyond documented baseline
- `npm test` -> all tests pass
- `npm run build` -> Next.js production build succeeds
