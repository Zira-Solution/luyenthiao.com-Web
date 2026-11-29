# Web Spec: Complete Backend-to-Frontend Integration (Option A)

**Date:** 2026-11-29
**Sibling Backend Spec:** `../luyenthiao.com-Backend/.claude/superpowers/specs/2026-11-29-fe-integration-fixes-design.md`

---

## 1. Scope & Goals

Close all remaining gaps between `luyenthiao.com-Backend` and `luyenthiao.com-Web` without adding new database tables, while replacing dead navigation/placeholder controls (`href="#"`, `alert()`, hardcoded `0` stats, static `!` badges) with real backend-backed behavior:

1. **Critical Wiring & Layout Fixes:** `/signup` route fix, scrollable `(dashboard)` content shell, `/notifications` unread filter, `/signup` school selector (`GET /api/schools/public`) + `redirect` support, `student-exam` Speaking `maxScore` alignment.
2. **Real Navigation & Student Flows:**
   - Topbar & MobileNavDrawer: live points (`COIN`) + live `HẠNG` (`GET /api/ranking/me`), remove fake `KIM CƯƠNG: 0`, dynamic `TasksBadge` (`GET /api/tasks/my`), `queryKeys` invalidation on claim, fix active check for `/write`.
   - Public `/write` and `/speaking` exam directory routes (`GET /api/exams/public?skill=writing|speaking`), live links from Topbar, MobileNavDrawer, and `LevelHeader`, dynamic back path in `WritingFlow` / `WritingFlowRoute`.
   - Notebook `notes` display/editing (`GET /api/notebook/my`, `PATCH /api/notebook/:id`) + `memorized` status filter.
   - Challenge Lobby contract alignment (`maxPlayers` 2–4, strict per-level exam matching, unlock `ADVENTURE_WORLDS` fallback).
   - `ExamPlayer` single-structure timeout fix & dynamic level label badge; `ExamResultView` per-structure shield calculation & subjective-only display cleanup.
3. **SiteConfig, BottomNav & Admin Health:**
   - Wire `authAssets` (`LearningGardenScene` `mascot` + `AuthPageShell` `background`) and `challengeAssets` (`ChallengeLobbyView`, `ChallengeRoomView`, `ChallengeResultView`) to `useSiteConfig()`.
   - Replace dead `BottomNav` links (`#`) with real routes and a working planet picker dropdown (`GET /api/planets/public`); remove dead `"Báo cáo lỗi"` button in `(dashboard)/layout.tsx` and dead `"Quy đổi khiên"` `alert()` + `#` app links in `HistoryView`.
   - Add Redis health widget (`GET /api/health/redis`) to `AdminOverview`.

---

## 2. Section 1 — Critical Wiring, Auth & Layout Fixes

### 2.1 Dashboard Layout Scrolling (`src/app/(dashboard)/layout.tsx`, `src/components/dashboard/dashboard-view.tsx`)
- Problem: `(dashboard)/layout.tsx` applies `justify-center overflow-hidden` on `<main>`, clipping taller pages (`/challenges`, `/vocab`, `/ranking`, `/school-ranking`, `/history`, `/notebook`, `/tasks`, `/notifications`, `/placement-test`).
- Design:
  - Change `<main>` in `app/(dashboard)/layout.tsx` to `scrollbar-game flex w-full flex-1 flex-col items-center overflow-x-hidden overflow-y-auto`.
  - Keep `DashboardView` centered and full-height (`h-full justify-center overflow-hidden`) so the homepage planet Swiper preserves its viewport-locked layout without adding scrollbars.
  - Remove the unbacked `"Báo cáo lỗi"` edge button from `app/(dashboard)/layout.tsx` (Option A).

### 2.2 Topbar Register Route & Notifications Unread Filter
- In `src/components/common/topbar.tsx`: change `handleRegister` from `router.push('/register')` to `router.push(ROUTES.SIGNUP)` (`/signup`).
- In `src/components/notifications/notifications-view.tsx`: keep sending `filter` to `GET /notifications/my?filter=...` and also filter `data` when `filter === 'unread'` (`item => !item.read`) as client-side safety alongside the Backend controller fix.

### 2.3 Signup School Selection & Redirect (`src/app/signup/page.tsx`, `src/components/auth/signup-form.tsx`, `src/types/auth.ts`)
- Extend `RegisterInput` in `src/types/auth.ts` with `schoolId?: number`.
- In `src/app/signup/page.tsx`: convert to an `async` Server Component calling `getPublicSchools()` (`GET /api/schools/public`) and passing `schools={schools.ok ? schools.data : []}` to `<SignupForm />`.
- In `src/components/auth/signup-form.tsx`:
  - Accept optional `schools?: PublicSchool[]` prop (defaults to `[]` so existing tests without props continue working).
  - Add optional `schoolId` select field (`"-- Chọn trường học (tùy chọn) --"`, rendered when `schools.length > 0`) included in `registerUser.mutate(...)` when selected.
  - Read `searchParams.get('redirect')` via `safeRedirectPath` and navigate via `hardNavigate(redirectTo)` on `status === 'authenticated'` (matching `LoginForm`). Wrap `<SignupForm />` in `<Suspense>` inside `app/signup/page.tsx` if needed by `useSearchParams()`.

### 2.4 Subjective `maxScore` Alignment (`src/lib/student-exam.ts`)
- Align `computeManualMaxScore` and `objectivePartCount` defaults for `part.kind === 'speak'` to `10` (keeping `'write'` at `5`), matching Backend `SpeakingSubmissionsService.grade`, `WritingSubmissionsService.grade`, and `ExamAttemptsService.recomputeTotal`.

---

## 3. Section 2 — Live Student Features & Navigation

### 3.1 Topbar & MobileNavDrawer Live Rank, Coins & Tasks Badge
- **Replace `COIN = 0` & `KIM CƯƠNG = 0` (Option A):**
  - Add a dedicated client helper/component (e.g. `src/components/common/nav-stats.tsx` or hooks inside `Topbar` isolated cleanly like `UnreadBadge`) using `useMyRank('all')` (`GET /api/ranking/me`).
  - Show `COIN` (`totalPoints` formatted via `formatScore`, `0` for guests) and **`HẠNG`** (`#${rank}` when authenticated with rank `> 0`, else `'—'`), both navigating to `ROUTES.RANKING` (`/ranking`).
  - Ensure `useClaimTask` (`src/hooks/use-tasks.ts`) invalidates `['me', 'rank']` alongside `queryKeys.tasks()` so claiming a task immediately refreshes Topbar points and `MyRankCard`.
- **Dynamic Tasks Badge (`src/components/common/tasks-badge.tsx`):**
  - Replace hardcoded `!` span in both `Topbar` and `MobileNavDrawer` with `<TasksBadge />` reading `useMyTasks()` (disabled for guests).
  - Show badge only when count of claimable tasks (`task.done && !task.claimed`) is `> 0` (display count or `9+`).
- **Active path & tests:**
  - Fix Writing active highlight in `Topbar` from `pathname.includes('/writing')` to `pathname.startsWith('/write')`.
  - Keep `topbar-admin-entry.test.tsx` passing by keeping `TasksBadge` / `NavRankCards` modular or updating mocks consistently.

### 3.2 Real Writing & Speaking Exam Directories (`/write`, `/speaking`)
- **Routes & Access (`src/constants/index.ts`, `src/lib/route-access.ts`, `src/app/(dashboard)/{write,speaking}/page.tsx`):**
  - Add `ROUTES.WRITE = '/write'` and `ROUTES.SPEAKING = '/speaking'`.
  - Allow exact `/write` and `/speaking` as public routes in `decideRoute` (`src/lib/route-access.ts`), while subpaths (`/write/...`, `/speaking/...`) remain protected both by proxy auth rules and by `<RequireAuth>` in `src/app/write/layout.tsx` and `src/app/speaking/layout.tsx`.
  - Place the directory pages at `src/app/(dashboard)/write/page.tsx` and `src/app/(dashboard)/speaking/page.tsx` (matching `(dashboard)/challenges/page.tsx` vs `challenges/room/[code]/page.tsx`) so they inherit `Topbar`, `BottomNav`, and public dashboard chrome without entering `WriteLayout`/`SpeakingLayout`. Both fetch `getPublicExams(undefined, 'writing')` / `getPublicExams(undefined, 'speaking')` + `getPlanets()`, rendering reusable `<SkillExamListView skill="writing" | "speaking" ... />` (`src/components/exam/skill-exam-list-view.tsx`) with planet filter, exam cards linking to `/write/${exam.id}` / `/speaking/${exam.id}`, and a fallback card linking to the demo test (`DEMO_WRITE_TEST_PATH` / `DEMO_SPEAKING_TEST_PATH`) when the list is empty or offline.
- **Navigation Wiring:**
  - `Topbar` & `MobileNavDrawer`: `"Đề Thi Writing"` -> `ROUTES.WRITE` (`/write`), `"Đề Thi Speaking"` -> `ROUTES.SPEAKING` (`/speaking`). `"Luyện Viết Thử"` -> first real writing exam from `usePublicExams(undefined, 'writing')` or fallback `ROUTES.WRITE`; `"Luyện Nói Thử"` -> first real speaking exam from `usePublicExams(undefined, 'speaking')` or fallback `ROUTES.SPEAKING`.
  - `TestLevelsPage` (`src/app/testlevels/[level]/page.tsx`) + `LevelHeader` (`src/components/testlevels/level-header.tsx`): compute `speakingExamId = exams?.find(e => e.skills.includes('speaking'))?.id` and pass to `LevelHeader`; `"Video bài thi nói"` links to `/speaking/${speakingExamId}` if present, else `ROUTES.SPEAKING` (instead of hardcoded `speaking-demo-1`).
  - `WritingFlow` (`src/components/writing/writing-flow.tsx`) & `WritingFlowRoute` (`src/components/writing/writing-result.tsx`): accept optional `backHref` prop (`/testlevels/${exam.levelSlug}` when `exam.levelSlug` is known, defaulting to `ROUTES.WRITE`) instead of hardcoding `/testlevels/flyers`.

### 3.3 Notebook Notes & Memorized Filter
- `src/schemas/notebook.ts`:
  - Add `notes: string | null` and `topic: string` (default `''` from `row.vocab.topic ?? ''` optional in Zod so existing fixtures without `topic` still parse) to `NotebookWord` and `toNotebookWords`.
  - Expand `NotebookPatch` to `Partial<Pick<NotebookWord, 'isFavorite' | 'memorized' | 'notes'>>`.
- `src/components/notebook/notebook-view.tsx`:
  - Add memorized filter (`Tất cả` / `Chưa thuộc` / `Đã thuộc`) alongside search + level filter.
  - Display saved `notes` on the card back and provide inline edit/save action calling `PATCH /api/notebook/:id` (`update.mutate({ id: word.id, patch: { notes } })`).

### 3.4 Challenge Lobby Alignment & `ExamPlayer` / `ExamResultView` Improvements
- **Challenge Lobby (`src/components/challenges/challenge-lobby-view.tsx`):**
  - Restrict `maxPlayers` options to `2`, `3`, `4` (matching BE `Math.max(2, Math.min(4, ...))`).
  - Remove cross-level fallback (`byLevel.length > 0 ? byLevel : allExams`) that caused BE `BadRequestException('Bộ đề không thuộc hành tinh đã chọn.')`; when the chosen level has 0 eligible exams, show a clear inline message listing levels that do have eligible exams with a 1-click switch button.
- **Planet Fallbacks (`src/schemas/planet.ts`):**
  - Change `comingSoon: true` to `comingSoon: false` on `ADVENTURE_WORLDS` since `/challenges/[slug]` routes are live.
- **ExamPlayer (`src/components/exam/exam-player.tsx`):**
  - When `listeningTimer` expires in `structures[0]`: advance to `activeStructIdx = 1` only when `structures.length > 1`; for 1-structure exams, call `handleSubmitExam()`.
  - Replace hardcoded `MOVERS` image badge in header with dynamic `exam.levelName || levelLabel(exam.levelSlug)` pill badge.
- **ExamResultView (`src/components/exam/exam-result-view.tsx`):**
  - When `attempt.exam?.data` parses via `examSchema`, compute per-structure objective shields via `gradeExam()` matched to each structure (`Nghe`, `Đọc & Viết`, etc.) instead of duplicating `overallShields`.
  - When `attempt.totalQuestions === 0` (pure Writing/Speaking exam), omit `(0/0 câu trắc nghiệm đúng)` and show status-appropriate summary (`Chờ giáo viên chấm điểm` vs graded score).

---

## 4. Section 3 — SiteConfig Coverage, BottomNav, History Cleanup & Admin Health

### 4.1 Remaining `SiteConfig` Sections
- Add `background: '/assets/learning-garden/background/sky_daytime_illustrated.webp'` alongside `mascot: '/clone-assets/bingo-vn.png'` under `DEFAULT_SITE_CONFIG_CLIENT.authAssets` in `src/components/admin/site-config/site-config-defaults.ts` so the Admin CMS `Đăng nhập` tab exposes both fields for editing.
- Wire `LearningGardenScene` (`src/components/auth/learning-garden-scene.tsx`) to `useSiteConfig()` + `resolveAsset(config.authAssets.mascot, DEFAULT_SITE_CONFIG_CLIENT.authAssets.mascot, '/assets/learning-garden/island/garden_island_diorama.png')`.
- Wire `AuthPageShell` (`src/components/auth/auth-page-shell.tsx`) to `useSiteConfig()` + `resolveAsset(config.authAssets.background, DEFAULT_SITE_CONFIG_CLIENT.authAssets.background, '/assets/learning-garden/background/sky_daytime_illustrated.webp')`.
- Add `resolveOptionalSiteAsset(configured: string | undefined, defaultPlaceholder: string): string | null` in `src/lib/site-config.ts` (because `resolveSiteAsset(..., '')` treats empty `preferredAsset` as falsy and returns `defaultPlaceholder`), returning the trimmed URL only when non-empty and different from `defaultPlaceholder`.
- Wire `ChallengeLobbyView`, `ChallengeRoomView`, and `ChallengeResultView` to `useSiteConfig()` + `resolveOptionalSiteAsset(...)` for `challengeAssets.background` and `challengeAssets.resultBackground`, rendering the custom backdrop only when customized by Admin and keeping the Tailwind gradient default otherwise.

### 4.2 `BottomNav` Planet Dropdown & Cleanup (`src/app/(dashboard)/layout.tsx`, `src/components/common/bottom-nav.tsx`, `src/components/common/bottom-nav.test.tsx`)
- Convert `app/(dashboard)/layout.tsx` into an `async` Server Component calling `getPlanets()` (falling back to `toPlanets(fixturePlanets)`, matching `app/(dashboard)/page.tsx`) and passing `planets` to `<BottomNav planets={planets} />` (optional `planets?: Planet[]` defaulting to `[]`).
- Turn `"TẤT CẢ CẤP ĐỘ"` into a working popover menu listing visible planets (`planet.name` + subtitle) linking to `planet.href`.
- Replace the 3 dead `href="#"` buttons (`KÍCH HOẠT TÀI KHOẢN`, `THẦY CÔ PHỤ HUYNH`, `MỜI BẠN BÈ`) with real existing routes (`KHO TỪ VỰNG` -> `/vocab`, `ĐẤU TRƯỜNG` -> `/challenges`, `XẾP HẠNG` -> `/ranking`) so the 3-column dock stays balanced with zero dead `#` links, and update `src/components/common/bottom-nav.test.tsx` accordingly.

### 4.3 `HistoryView` Cleanup (`src/components/history/history-view.tsx`)
- Remove the dead `"Quy đổi khiên"` (`alert(...)`) button and the placeholder QR / `href="#"` App Store / Google Play footer card (Option A).

### 4.4 Admin Redis Health Card (`src/components/admin/overview/admin-overview.tsx`)
- Add `getRedisHealth()` in `src/lib/api/admin/stats.ts` calling public `GET /api/health/redis` (`AppController.getRedisHealth`), parsed with Zod:
  `{ status: z.enum(['ok', 'degraded', 'down']), latencyMs: z.number(), redis: z.object({ status: z.string(), isReady: z.boolean(), uptimeSeconds: z.number().optional(), usedMemoryHuman: z.string().optional(), connectedClients: z.number().optional(), totalKeysEstimated: z.number().optional() }).optional(), error: z.string().optional() }`
  plus `useRedisHealth()` in `src/hooks/admin/use-admin-stats.ts`.
- Render a compact Redis Health status card/pill in `AdminOverview` showing status (`OK` / `Degraded` / `Down`), latency (`ms`), and memory/keys when available; update `src/components/admin/overview/admin-overview.test.tsx` mock + assertions cleanly.

---

## 5. Verification Plan

- **Backend:** `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build` in `luyenthiao.com-Backend/src/`, plus live API verification for `/notifications/my?filter=unread` and Speaking grading recomputation.
- **Frontend:** `npx tsc --noEmit`, `npm run lint` (0 new errors beyond 8 baseline import-order issues), `npm test`, `npm run build` in `luyenthiao.com-Web/src/`, plus live browser verification against `http://localhost:3005/api` across `/signup`, `/write`, `/speaking`, `/notebook`, `/notifications`, `/challenges`, `/admin`, and `(dashboard)` scroll.
