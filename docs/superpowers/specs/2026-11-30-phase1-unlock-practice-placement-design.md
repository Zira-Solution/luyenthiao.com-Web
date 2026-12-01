# Thiết kế Phần 1: Mở khóa toàn bộ tính năng học, Chế độ Tự luyện thực thụ & Placement Test nối Backend

**Ngày:** 2026-11-30
**Nhánh làm việc:** `dev` (cả `luyenthiao.com-Backend` và `luyenthiao.com-Web`)
**Phạm vi ngoài luồng:** Không triển khai hệ thống bán gói VIP / mã kích hoạt / thanh toán; mọi tài khoản đăng ký mặc định truy cập toàn bộ nội dung đang mở.

---

## 1. Dọn sạch dấu vết bán gói, mở khóa thế giới & chi tiết UI tĩnh

### Vấn đề hiện tại
- `ADVENTURE_WORLDS` trong `src/schemas/planet.ts` gắn cứng `comingSoon: true` cho `toefl_junior`, `ket`, `pet` dù các route `/challenges/[slug]` và `/testlevels/[level]` đã hoạt động.
- Nút nhãn `"Hỗ trợ trực tuyến"` ở góc dưới `WritingResultOverview` đang dùng `pointer-events-none`, không bấm mở `SupportInfoDialog`.
- `WritingIntro` và `SpeakingIntro` hiển thị radio tĩnh & text `"Miễn phí"` / `"xin mã lớp học"` không tương tác thật.
- `SiteConfig` defaults (`teacherParent` trong `bottomNavIcons`) và component cũ `BingoOnboarding` (`onClick={() => {}}`) không còn được sử dụng.

### Thiết kế thay đổi
1. **Mở khóa 3 thế giới còn lại**: Đặt `comingSoon: false` cho `toefl_junior`, `ket`, `pet` trong `ADVENTURE_WORLDS` (`src/schemas/planet.ts`) để người dùng đăng ký vào được toàn bộ 10 thế giới trên bản đồ (vẫn giữ thuộc tính `comingSoon` trong type để tương thích API/Admin/unit test).
2. **Nối nút Hỗ trợ ở kết quả Writing**: Biến `"Hỗ trợ trực tuyến"` trong `src/components/writing/writing-result-overview.tsx` thành nút bấm mở `<SupportInfoDialog />`.
3. **Đồng bộ Intro Writing / Speaking**: Thay radio tĩnh / chữ `"Miễn phí"` / `"xin mã lớp học"` ở `WritingIntro` và `SpeakingIntro` bằng thẻ thông tin phản ánh đúng quy trình hiện tại (nộp bài để giáo viên chấm điểm và phản hồi chi tiết; kèm gợi ý `{aiBrandName}` khi hệ thống bật hỗ trợ).
4. **Dọn code/config dư**: Xóa `teacherParent` khỏi danh sách default `bottomNavIcons` ở cả BE (`site-config.defaults.ts`) và FE (`site-config-defaults.ts`, giữ Zod parse an toàn cho config cũ đã lưu), và gỡ `BingoOnboarding` (`bingo-onboarding.tsx` & export trong `dashboard/index.ts`).

---

## 2. Chế độ Tự luyện (`practiceMode`) kiểm tra đáp án từng phần

### Kiến trúc API Backend (`luyenthiao.com-Backend`)
- Trích xuất hàm dùng chung `gradeObjectivePart(part, rawPartAnswers)` trong `src/app/modules/exam-attempts/entities/exam-data.ts` để `gradeObjectiveExam` và endpoint tự luyện dùng chung đúng một logic chấm khách quan (`multichoice`, `gapfill`, `dragdrop`, `matching`, bỏ qua `isExample`, `write`, `speak`).
- Thêm endpoint vào `ExamsController` (`src/app/modules/exams/controllers/exams.controller.ts`):
  - `POST /api/exams/demo/check-part` (public `[]`, khai báo trước `:id`) — kiểm tra đáp án một phần của đề Demo công khai.
  - `POST /api/exams/:id/check-part` (`@UseGuards(JwtAuthGuard)`) — kiểm tra đáp án một phần của đề thi chính thức cho học viên đã đăng nhập.
  - Request body (`CheckExamPartRequest`): `{ partId: string; answers?: Record<string, string> }`.
  - Response (`CheckExamPartResponse`): `{ partScore: { correct: number; total: number }; byKey: Record<string, { status: 'correct' | 'wrong' | 'empty'; correctAnswers: string[] }> }`.
- Giữ nguyên cơ chế ẩn `correctLabel` / `correctAnswers` trên `GET /api/exams/:id` cho học viên.

### Trải nghiệm Frontend (`luyenthiao.com-Web`)
- Thêm `checkExamPart(examId, partId, answers, isDemo)` vào `src/lib/api/student-exams.ts` + Zod schema `checkExamPartResponseSchema` ở `src/schemas/student-exam.ts` + mutation `useCheckExamPart()` ở `src/hooks/use-student-exams.ts`.
- Trong `ExamPlayer` (`src/components/exam/exam-player.tsx`):
  - Khi `mode === 'exam' && practiceMode` và phần hiện tại là phần khách quan (`kind !== 'write' && kind !== 'speak'`):
    - Hiển thị nút **"Kiểm tra đáp án"** ở footer (gọi `/exams/:id/check-part`, hoặc chấm cục bộ qua `gradeExam` nếu đang dùng đề fallback nội bộ không tồn tại trên DB).
    - Khi có kết quả `practiceGrades[currentPart.id]`, hiển thị huy hiệu `{correct}/{total} đúng`, truyền `reviewContext` vào `Renderer` để hiện viền xanh/đỏ & chip đáp án đúng, và đổi nút thành **"Làm lại phần này"** (xóa kết quả kiểm tra của phần để học viên tiếp tục chỉnh sửa).

---

## 3. Kiểm tra trình độ (`/placement-test`) nối Backend & lưu lịch sử

### Kiến trúc API Backend (`luyenthiao.com-Backend`)
- Thêm `PlacementController` (`@Controller('placement')`) trong `QuestionsModule` (`src/app/modules/questions/`):
  - `GET /api/placement/questions?level=<slug>` (public `[]`): lọc các câu `multichoice` không phải ví dụ thuộc `levelSlug === level` có câu dẫn text + tối thiểu 2 lựa chọn chữ từ `Kho câu hỏi`, trả tối đa 5 câu đã loại `correctLabel` `{ id, text, options }`.
  - `POST /api/placement/check` (public `[]`): nhận `{ questionId: string; selectedOption: string }`, đối chiếu `correctLabel` trong DB để trả `{ correct: boolean; correctIndex: number }`.
- Cập nhật snapshot phân quyền route `src/app/spec/e2e/__snapshots__/route-auth.txt`.

### Trải nghiệm Frontend (`luyenthiao.com-Web`)
- Thêm client helper + schema kiểm tra cho `/placement/questions` và `/placement/check`.
- Trong `PlacementTestView`:
  - Khi chọn cấp độ, ưu tiên lấy bộ câu hỏi từ `GET /api/placement/questions?level=...`; nếu DB chưa có câu hỏi phù hợp cho cấp độ đó thì tự động dùng `MOCK_QUESTIONS[level.id]`.
  - Khi bấm **"Kiểm tra"** trên từng câu từ DB, gọi `POST /api/placement/check` để biết đúng/sai và đánh dấu đáp án đúng.
  - Khi hoàn thành bài kiểm tra ở trạng thái `authenticated`, tự gửi 1 lần `POST /api/exam-attempts` với `clientAttemptId` sinh theo phiên (`examId: null`, `examTitle: 'Kiểm tra trình độ <tên>'`, `levelSlug`, `score`, `total`, `correctCount`, `totalQuestions`) để lưu vào `/history` và cộng điểm hoạt động (không ghi đè khi render lại).
