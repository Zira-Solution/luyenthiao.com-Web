# Kế hoạch triển khai Phần 1: Mở khóa, Tự luyện kiểm tra đáp án & Placement Test DB

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task cleanly with TDD.

**Goal:** Mở khóa 100% tính năng cho user đăng ký, hoàn thiện UI/config dư, thêm API + UI kiểm tra đáp án từng phần trong chế độ Tự luyện, và nối Placement Test với Kho câu hỏi + Lịch sử Backend.

**Architecture:** Dùng một hàm `gradeObjectivePart` duy nhất ở Backend để phục vụ cả chấm nộp bài (`ExamAttemptsService`) và kiểm tra từng phần khi tự luyện (`ExamsController.checkPart`). Placement Test công khai qua `PlacementController` riêng trong `QuestionsModule` để không phá `AdminGuard` của `/questions`, kèm fallback mượt sang bộ câu tích hợp sẵn và ghi lịch sử qua `POST /api/exam-attempts`.

**Tech Stack:** NestJS, Prisma/MySQL, Zod, Next.js App Router, React Query, Vitest + Testing Library.

---

### Task 1 (Backend): Shared `gradeObjectivePart` + `POST /api/exams/:id/check-part` & `demo/check-part`

**Files:**
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\exam-attempts\entities\exam-data.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\exams\entities\exam.entity.ts` (hoặc service + request)
- Create: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\exams\request\check-exam-part.request.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\exams\services\exams.service.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\exams\services\exams.service.impl.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\exams\controllers\exams.controller.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\spec\modules\exams\services\exams.service.spec.ts`

1. Viết unit test Red cho `checkPart` trên `ExamsServiceImpl` (`multichoice`, `gapfill`, `dragdrop`, bỏ qua `isExample`, từ chối `write`/`speak` hoặc phần không tồn tại bằng `NotFoundException` / `BadRequestException`).
2. Tái cấu trúc `gradeObjectiveExam` ở `exam-data.ts` dùng chung `gradeObjectivePart(part, rawPartAnswers)` trả `{ byKey, partScore }` (không nhân bản logic).
3. Thêm `checkDemoPart` và `checkPart` ở `ExamsServiceImpl` + `ExamsController` (`POST demo/check-part` public, `POST :id/check-part` `JwtAuthGuard`).
4. Chạy `vitest run app/spec/modules/exams/services/exams.service.spec.ts` -> verify Pass.

---

### Task 2 (Backend): `PlacementController` & `QuestionsService.placementQuestions/checkPlacement` + Route Auth Snapshot + Remove unused `teacherParent` default

**Files:**
- Create: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\questions\controllers\placement.controller.ts`
- Create: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\questions\request\check-placement.request.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\questions\services\questions.service.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\questions\services\questions.service.impl.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\questions\questions.module.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\modules\site-config\constants\site-config.defaults.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\spec\modules\questions\services\questions.service.spec.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Backend\src\app\spec\e2e\__snapshots__\route-auth.txt`

1. Viết unit test Red trong `questions.service.spec.ts` cho `getPlacementQuestions(level)` (chỉ lấy `multichoice` text non-example, tối đa 5 câu, không lộ `correctLabel`) và `checkPlacementAnswer(questionId, selectedOption)`.
2. Triển khai `PlacementController` (`GET /placement/questions`, `POST /placement/check`), xóa `teacherParent` khỏi `site-config.defaults.ts`, cập nhật `route-auth.txt`.
3. Chạy BE unit test + `tsc` + `oxlint` + `test:e2e` (với MySQL `:3307` + Redis `:16379`) -> commit BE `dev`.

---

### Task 3 (Frontend): Dọn sạch bán gói, mở khóa 10 thế giới, nối Hỗ trợ & đồng bộ Intro

**Files:**
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\schemas\planet.ts` (`comingSoon: false` trên `toefl_junior`, `ket`, `pet`)
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\components\writing\writing-result-overview.tsx` (bấm `"Hỗ trợ trực tuyến"` mở `SupportInfoDialog`)
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\components\writing\writing-intro.tsx`
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\components\speaking\speaking-intro.tsx`
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\components\admin\site-config\site-config-defaults.ts` (gỡ `teacherParent`)
- Delete / cleanup: `D:\luyenthiao\luyenthiao.com-Web\src\components\dashboard\bingo-onboarding.tsx` & `src\components\dashboard\index.ts`
- Update/add tests: `writing-flows.test.tsx`, `white-label-branding.test.tsx`, `planet.test.ts`

1. Viết/cập nhật test Red: xác nhận 10/10 thế giới từ `toPlanets` đều mở (`comingSoon: false`), bấm `"Hỗ trợ trực tuyến"` ở `WritingResultOverview` mở `role="dialog"`, intro không còn text `"Miễn phí"` / `"xin mã lớp học"`.
2. Áp dụng chỉnh sửa tối thiểu, sạch sẽ và verify pass + commit.

---

### Task 4 (Frontend): Chế độ Tự luyện (`practiceMode`) kiểm tra đáp án từng phần

**Files:**
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\schemas\student-exam.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\lib\api\student-exams.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\hooks\use-student-exams.ts`
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\components\exam\exam-player.tsx`
- Test: `D:\luyenthiao\luyenthiao.com-Web\src\components\exam\student-exam-flows.test.tsx`

1. Viết test Red trong `student-exam-flows.test.tsx` cho `ExamPlayer` với `practiceMode={true}`: nút `"Kiểm tra đáp án"` gọi API / chấm phần hiện tại, hiển thị `{correct}/{total} đúng`, viền kết quả và chuyển sang `"Làm lại phần này"`.
2. Triển khai API helper + mutation + state kiểm tra từng phần trong `ExamPlayer`, verify test + commit.

---

### Task 5 (Frontend): Nối Placement Test với DB + lưu lịch sử làm bài

**Files:**
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\lib\api\public.ts` (hoặc `student-exams.ts`)
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\components\placement-test\placement-test-view.tsx`
- Modify: `D:\luyenthiao\luyenthiao.com-Web\src\components\placement-test\placement-test-view.test.tsx`

1. Viết test Red: khi DB trả câu hỏi cho cấp độ, `PlacementTestView` dùng câu hỏi DB và gọi check API; khi DB rỗng thì fallback về `MOCK_QUESTIONS`; khi đã đăng nhập và hoàn thành thì tự lưu `ExamAttempt` 1 lần.
2. Triển khai, verify full BE + FE checks (`tsc`, `lint`, Vitest, `next build`, BE `test:int` + `test:e2e`), dọn Docker container và commit sạch lên `dev`.
