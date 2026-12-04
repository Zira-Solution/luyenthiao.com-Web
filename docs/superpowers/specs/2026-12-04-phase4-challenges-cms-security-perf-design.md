# Phase 4 Design Spec: Arena (`/challenges`), Admin CMS, Pre-Release Security & Performance

**Date:** 2026-12-04
**Scope:** Both `luyenthiao.com-Backend` (branch `dev`) and `luyenthiao.com-Web` (branch `dev`)

---

## 1. Arena (`/challenges`) Hardening & Question Parity

### 1.1 Exam Data Parity (`multichoice`, `matching`, `gapfill`, `dragdrop`)
- **Backend (`app/modules/challenges/entities/challenge-questions.ts`):**
  - Extend `QuestionWithAnswer` / `ClientQuestion` with optional `imageUrl?: string | null`, `audioUrl?: string | null`, `optionImages?: Record<string, string>`, and `wordBox?: { label: string; imageId?: string | null }[] | null`.
  - Support both legacy seed exam shape (`details[].options` + `details[].correctAnswers`) and Admin Exam Editor / `normalizeExam` shape:
    - `multichoice`: when `q.correctLabel` is present with option details `{ id, label, text, imageUrl }`, convert into 1 gradable detail keyed by `q.id` with formatted choice labels (`label. text` or `label`), `optionImages`, and `correctAnswers` derived from `q.correctLabel`.
    - `matching`: when `part.wordBox` is non-empty and `detail.options` is missing, populate `options` from `part.wordBox.map(w => w.label)` and carry `wordBox` (`{ label, imageId }`) + `detail.imageUrl` to `ClientQuestion`.
    - `gapfill`: preserve numeric `detail.label` (`/^\d+$/`) and non-answer `detail.options` (`inline-passage` word-bank dropdown) in `toClientQuestion`; propagate `part.imageUrl` / `part.audioUrl`.
    - `dragdrop`: propagate `part.imageUrl` when `promptHtml` is omitted; preserve `detail.box`.
- **Level Slug Alias Resolution:**
  - Add shared canonical normalization (`normalizeChallengeLevelSlug`): `set_primary -> arabian`, `set_junior -> melody`, `time / time_oasis -> toefl_junior`, `candy -> starters`, `frosty -> ket`, `coral -> pet`.
  - Apply in `ChallengesServiceImpl.createRoom` (`levelMatches`) and Web `ChallengeLobbyView` / `levelLabel`.
  - Expand `scripts/dev/seed-challenge-exams.ts` so every Arena planet shown on Home/Dock (`toefl_junior`, `melody`, `ket`, `pet`, `ioe`, `arabian` as well as `starters`, `movers`, `flyers`, `toefl_primary`) has runnable multi-kind challenge exams (including Admin-Editor format examples).

### 1.2 Room Lifecycle, Reconnect & Anti-Cheat
- **Host Continuity & Grace Reconnect (`room-registry.ts`, `challenges.gateway.ts`):**
  - Leave old room channel(s) on `socket` before joining a newly created/joined room so shared Web sockets never stay subscribed to stale rooms.
  - When a player with `isHost === true` leaves or is removed in `waiting` and other human players remain, promote the first remaining human player to `isHost = true` in both `RoomRuntime` and `ChallengePlayer` DB row.
  - When the sole human host disconnects unexpectedly (`disconnect` / F5) in `waiting`, hold a 15-second grace timer (`pendingDisconnectTimer`) keeping the DB row and `isHost: true` so immediate refresh rejoins cleanly without losing host ownership; still immediately drop non-host disconnects (e.g., guests).
  - On mid-game explicit `room:leave`: re-evaluate whether all remaining human players have `submitted` or if zero humans remain, ending the race cleanly without waiting for bot deadlines.
- **Anti-Cheat Rules:**
  - Require `runtime.players.length >= 2` (at least 1 opponent or Bot AI) to start a challenge (`game:start`).
  - Recompute `answeredCount` on `answer:sync` server-side from `payload.answers` rather than trusting client-supplied `payload.answered`.
  - Enforce bounded payload shape (`MAX_ANSWER_QUESTIONS`, `MAX_ANSWER_DETAILS_PER_Q`, `MAX_ANSWER_LEN`) in `payload-guards.ts` and ignore `answer:submit` past `runtime.deadline + 3000ms` grace.
  - Award tied top scorers equally (`topScore = players[0]?.score`, everyone with `topScore > 0` or `score === topScore` shares `#1` medal / winner reward; if all score `0` solo disallowed anyway).
  - Block `POST /api/exams/:id/check-part` when the authenticated student is actively playing that `examId` in an active `ChallengeRoom` (`status = 'playing'`).
- **Frontend Arena UX & i18n (`challenge-lobby-view.tsx`, `challenge-room-view.tsx`, `challenge-question-card.tsx`, `challenge-result-view.tsx`):**
  - `ChallengeQuestionCard`: render `<audio>` for `audioUrl`, `<img>` when `promptHtml` is a bare image path or when `question.imageUrl` exists, clickable spatial drop zones when `dragdrop` details include `box` coordinates (fallback to list if absent), prevent placing the same `wordBox` item into two slots simultaneously, support `#hex` color chips, render `<SafeHtml>` for HTML `gapfill` prompts and `<select>` for `gapfill` details with `options`.
  - `ChallengeRoomView`: keep shared socket alive across token refreshes (`updateChallengeSocketToken`), listen to `connect_error`/`disconnect` with reconnect banner, sync server clock offset (`Date.now() - begin.startedAt` estimate bounded to totalMs), disable answers when countdown/time-up hits, match 3.2s server countdown transition cleanly, render loading card when `roomState === null`, use `router.replace` on `game:end`, remove hardcoded `"BOT"` label, cleanup copy timer on unmount, require `>= 2` players in UI before enabling Start button.
  - `ChallengeLobbyView`: add unmount cleanup for pending create-room listeners/timeout, normalize 6-char room join validation & `/challenges/[slug]` login redirect, fix excessive `pt-28` inside `(dashboard)/layout.tsx`, and use `next-intl` metadata/error mapping.

---

## 2. Admin CMS Completeness & Reliability

- **Exam Editor (`exam-editor.tsx`, `part-form-multichoice.tsx`, `part-form-gapfill.tsx`, `part-form-speak.tsx`, `part-matching`, `admin-validate.ts`):**
  - Add per-question delete action (`onRemove`) to `PartFormMultichoice` and `PartFormGapfill` with confirmation dialogs on destructive structure/part/question/matching removals.
  - Extend `validateExam` to validate `multichoice` (`>= 2` choices, valid `correctLabel`) and `gapfill` (placeholder `{{n}}` correspondence and non-empty `correctAnswers`) and surface blocking/summary errors in `ExamEditor` on save.
  - Validate `PartFormSpeak` JSON edits through `speakingQuestionSchema.array().safeParse(...)` before mutating form state.
- **Media, Overview & Form UX:**
  - Allow `.ico` (`image/x-icon`, `image/vnd.microsoft.icon`) in `MediaBrowserDialog`, and keep R2 delete buttons accessible without hover (visible/focusable on touch and keyboard).
  - Replace misleading `"Lưu cục bộ"` text in `AdminTopbar` with server-sync badge, fix `AdminOverview` media shortcut card (`href` / description) and render explicit error alert when overview stats fail to load, and report warning toast/message if `saveSiteConfig` fails Next.js cache revalidation.
  - Guard all remaining Admin React Query hooks with `enabled: isAuthed`, add debounced search inputs, `Escape` / backdrop dismissal + `maxLength` attributes on `PlanetFormDialog`, `SchoolFormDialog`, and `TaskFormDialog`, and client search/pagination controls on `SchoolsAdminView` / `TasksAdminView` (plus safe default pagination caps on unbounded Backend Admin queries).

---

## 3. Pre-Release Security & Performance Hardening

### 3.1 Security Fixes (Backend & Web)
1. **R2 Upload Magic-Bytes & Strict Extension Enforcement (`uploads.controller.ts`, `uploads.service.ts`):**
   - Validate binary file header magic bytes (`PNG`, `JPEG`, `WEBP`, `ICO`, `WEBM`, `MP3`, `WAV`, `OGG`, `MP4/M4A`) in `file.buffer`; derive stored extension strictly from verified MIME/magic signature instead of `extname(file.originalname)`. Remove `.svg`/`.gif` from unsafe `IMAGE_EXTS` listing unless explicitly allowed cleanly.
2. **Prevent Client Score Spoofing (`exam-attempts`):**
   - Require valid `examId` in `POST /api/exam-attempts` for `COMPLETE_EXAM`/`SCORE_90` rewards; return `404` when `examId` is provided but not found; enforce `@Min(0)`/`@Min(1)`/`@Max(...)` bounds on numeric score/total fields and verify server-graded/capped handling for null-exam placement saves.
3. **Protect `/api/admin/media` (`luyenthiao.com-Web/src/app/api/admin/media/route.ts`):**
   - Require valid Bearer JWT + `role === 'ADMIN'` check (matching `/api/admin/site-config/revalidate/route.ts`).
4. **Prevent Mass Assignment (`planets.service.impl.ts`, `schools.service.impl.ts`):**
   - Explicitly pick allowlisted DTO properties when creating/updating `Planet` and `School` records instead of spreading raw `request` into Prisma.
5. **Protect Public Demo Answers & Redis Diagnostics (`exams.controller.ts`, `app.controller.ts`):**
   - Serve `GET /api/exams/demo` via `toStudentExamResponse` (stripped answers, graded via `/exams/demo/check-part`).
   - Sanitize public `GET /api/health/redis` response to `{ status: 'ok' | 'error' }` when unauthenticated/non-admin, exposing full metrics (`usedMemoryHuman`, `connectedClients`, etc.) only to authenticated `ADMIN` requests.
   - Add standard defensive API headers (`X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cache-Control: no-store` on `/api/*`), constrain avatar URL protocol cleanly, and check dependency patch advisories safely.

### 3.2 Performance Optimizations (Backend & Web)
1. **Database Indexes & Prisma Migration (`schema.prisma`):**
   - Add composite indexes for hot queries: `Exam(levelSlug, isDemo)`, `Question(levelSlug, kind)`, `WritingSubmission(status, submittedAt)`, `SpeakingSubmission(status, submittedAt)`, `ChallengeRoom(status, createdAt)`, `ChallengeResult(levelSlug, playedAt)`, `ExamAttempt(createdAt)`, `ExamAttempt(levelSlug, createdAt)`, and `PointLog(createdAt)` + generate clean additive SQL migration.
2. **Eliminate Heavy Full-Table Reads & Payload Bloat:**
   - Remove `exam.data` selection from Writing/Speaking `listQueue` (`LIST_INCLUDE`) while keeping `DETAIL_INCLUDE` on single submission detail endpoints.
   - Aggregate `findUserRanking` and `findSchoolRanking` sums via SQL/Prisma aggregate queries rather than loading every `School -> User -> PointLog` record into Node.js memory.
   - Query `GET /api/placement/questions` directly with `where: { kind: 'multichoice' }` + `take` + Redis cache (`60s`), and optimize `indexQuestions` using `createMany` + scoped `levelSlug` lookup.
   - Cap unbounded `Notebook` and non-paginated Admin list endpoints safely.
3. **Frontend Performance & Resource Leaks:**
   - Fix `ExamPlayer` timer interval recreation on every answer change (use ref for latest submit callback) and parallelize speaking audio uploads on submit (`Promise.all`).
   - Move `--font-admin-sans` (`Inter`) loading to `app/admin/layout.tsx` so public/student routes only download student fonts, lazy-load heavy Exam Editor/Swiper pieces cleanly with `next/dynamic`, and review public `schools`/`exams` revalidation vs `ranking` freshness (`ranking` remains dynamic/`no-store`).
