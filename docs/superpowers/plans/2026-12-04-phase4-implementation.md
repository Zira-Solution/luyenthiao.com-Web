# Phase 4 Implementation Plan: Arena, Admin CMS, Security & Performance

**Goal:** Deliver all Phase 4 hardening and completeness work across `luyenthiao.com-Backend` (`dev`) and `luyenthiao.com-Web` (`dev`), verified via TypeScript, lint, Vitest/integration tests.

---

## Batch 1: Arena (`/challenges`) Backend & Seed
- `luyenthiao.com-Backend/src/app/modules/challenges/entities/challenge-questions.ts` & `services/challenges.service.impl.ts`: support Admin Editor `multichoice`/`matching`/`dragdrop`/`gapfill` shapes, `imageUrl`/`audioUrl`/`optionImages`, canonical `levelSlug` aliases, `normalizeAnsweredCount`, `judgeAnswers`, tied winner support.
- `luyenthiao.com-Backend/src/app/modules/challenges/game/room-registry.ts`, `race-engine.ts`, `gateway/challenges.gateway.ts`, `request/payload-guards.ts`: leave prior socket room channels, host promotion + 15s solo-host disconnect grace timer, mid-game `room:leave` finish check, `>= 2` players to start, bounded `answers` payload, deadline grace enforcement.
- `luyenthiao.com-Backend/src/app/modules/exams/*`: block `POST /api/exams/:id/check-part` while caller is active in a playing challenge room for that `examId`.
- `luyenthiao.com-Backend/src/scripts/dev/seed-challenge-exams.ts`: seed challenge-ready exams across all Home/Arena planets (`toefl_junior`, `melody`, `ket`, `pet`, `ioe`, `arabian`, `starters`, `movers`, `flyers`, `toefl_primary`).
- Update & expand Backend challenge unit/e2e specs.

## Batch 2: Arena (`/challenges`) Frontend & i18n
- `luyenthiao.com-Web/src/schemas/challenge.ts`, `lib/level-label.ts`, `lib/level-label.test.ts`, `lib/challenge-socket.ts`: extend `ClientQuestion`, align slug normalization & token update without socket drop.
- `luyenthiao.com-Web/src/components/challenges/challenge-question-card.tsx`: audio, prompt/option/part images, spatial `box` drop targets + color chips + no duplicate word placement, `<SafeHtml>` & dropdowns for `gapfill`.
- `luyenthiao.com-Web/src/components/challenges/challenge-room-view.tsx`, `challenge-lobby-view.tsx`, `challenge-result-view.tsx`, `app/**/challenges/**/page.tsx`, `messages/{vi,en}.json`: socket reconnect/error state, server clock sync, timer expiry disable, `>= 2` players check, `router.replace`, localized metadata & BE error mapping, layout spacing fix.
- Update `components/challenges/challenge-views.test.tsx`.

## Batch 3: Admin CMS Completeness
- `luyenthiao.com-Web/src/components/admin/exam/editor/*`, `lib/admin-validate.ts`: per-question delete on `PartFormMultichoice` & `PartFormGapfill`, confirm dialogs, full `validateExam` rules wired into `ExamEditor` save, Zod-guarded `PartFormSpeak` JSON parsing.
- `luyenthiao.com-Web/src/components/admin/media/media-browser-dialog.tsx`, `shell/admin-topbar.tsx`, `overview/admin-overview.tsx`, `lib/api/admin/site-config.ts`, `hooks/admin/*`: `.ico` accept, mobile-accessible delete button, server-sync header text, error banners, `enabled: isAuthed` on all admin hooks, debounced searches, dialog Escape/backdrop/maxLength, `SchoolsAdminView`/`TasksAdminView` search/pagination.
- Update Admin tests (`editor-light-theme.test.tsx`, `media-components.test.tsx`, `phase4-views.test.tsx`, `phase5-views.test.tsx`, `admin-overview.test.tsx`).

## Batch 4: Pre-Release Security Hardening (BE & FE)
- Backend `uploads.controller.ts` + `uploads.service.ts`: verify file buffer magic bytes and force canonical extension from verified MIME/signature; tighten allowed image types.
- Backend `exam-attempts/*`: reject unknown `examId` with 404, enforce `@Min`/`@Max` bounds, prevent unverified score spoofing for reward logs.
- Backend `planets.service.impl.ts` & `schools.service.impl.ts`: explicit field picking against mass assignment.
- Backend `exams.controller.ts`, `app.controller.ts`, `configure-app.ts`: strip answers on `GET /api/exams/demo`, restrict `GET /api/health/redis` internals to `ADMIN`, add security headers.
- Web `src/app/api/admin/media/route.ts`: enforce Bearer JWT + `ADMIN` check matching `site-config/revalidate`; test route auth cleanly.

## Batch 5: Pre-Release Performance Optimization & Verification
- Backend `schema.prisma` + additive SQL migration: add missing composite indexes.
- Backend `writing-submissions`, `speaking-submissions`, `ranking`, `questions` (`placement`), `exams` (`indexQuestions`), `notebook`: remove `exam.data` from queue list query, SQL aggregation for ranking, DB-filtered + cached placement query, `createMany` question indexing, safe caps.
- Web `exam-player.tsx`, `app/layout.tsx`, `app/admin/layout.tsx`, `lib/fonts.ts`, `dashboard-view.tsx`: stop timer interval thrashing, parallelize audio uploads, scope admin `Inter` font to `/admin`, lazy-load heavy client widgets.
- Run `tsc`, lint, full Vitest/Backend test suites, and commit cleanly onto `dev` in both repositories.
