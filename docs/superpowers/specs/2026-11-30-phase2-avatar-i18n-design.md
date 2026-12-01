# Thiết kế Phần 2: Upload & Chọn Avatar Học Viên + Chuyển Ngôn Ngữ VI/EN bằng `next-intl`

**Ngày:** 2026-11-30
**Nhánh làm việc:** `dev` (cả `luyenthiao.com-Backend` và `luyenthiao.com-Web`)
**Phạm vi ngoài luồng:** Không chuyển đổi URL theo tiền tố `/vi`, `/en`; không dịch dữ liệu đề thi / câu hỏi trong DB và trang quản trị Admin CMS.

---

## 1. Upload & chọn Avatar học viên

### Backend (`luyenthiao.com-Backend`)
- **Cơ sở dữ liệu:** Thêm cột `avatar String @default("") @db.VarChar(500)` vào model `User` trong `prisma/schema.prisma`, kèm file migration Prisma mới (`ALTER TABLE User ADD COLUMN avatar ...`).
- **Endpoint tải ảnh đại diện:** Thêm `POST /api/uploads/avatar` trong `src/app/infrastructure/uploads/uploads.controller.ts` với `@UseGuards(JwtAuthGuard)` và `@Throttle({ write: { limit: 20, ttl: 60000 } })`.
  - Chỉ chấp nhận ảnh `image/png`, `image/jpeg`, `image/webp` với dung lượng tối đa `2 MB`.
  - Lưu lên Cloudflare R2 dưới prefix `avatar/{uuid}.{ext}` qua `UploadsService.put` và trả về `{ url: buildR2PublicUrl(key) }`.
- **Auth & Profile (`src/app/modules/auth/`):**
  - Mở rộng `UserAccount`, `SessionUser`, `UserProfile`, `PrismaUserRepository` (`PROFILE_SELECT`, `UserRow`), `UserProfileResponse`, `AuthSessionResponse` để mang trường `avatar` (`string`, bỏ trống thành `undefined` trong `AuthSessionResponse` giống `fullName`/`email`).
  - Cho phép truyền `avatar?: string` trong `UpdateProfileRequest` (`PATCH /api/auth/me`). `AuthServiceImpl.updateProfile` chuẩn hóa chuỗi rỗng thành `""` (xóa avatar) và kiểm tra chặt URL an toàn: chỉ nhận đường dẫn nội bộ `/assets/...` hoặc `/clone-assets/...` (không `..`, không `\`), hoặc URL `http://`/`https://` hợp lệ (từ chối `javascript:`, `data:`, chuỗi lỗi).
  - Trong `PrismaRankingRepository.findUserRank` (`RANKING /me`), trả về `user.avatar`; bảng xếp hạng công khai vẫn giữ ẩn danh theo rule privacy hiện hành.

### Frontend (`luyenthiao.com-Web`)
- **Contract & Hook:**
  - Thêm `avatar?: string` vào `User` (`src/types/auth.ts`), `userProfileSchema` & `UpdateProfileInput` (`src/schemas/account.ts`), hàm `uploadAvatarFile(file)` (`POST /uploads/avatar`) trong `src/lib/api/account.ts`, và `useUploadAvatar()` + đồng bộ `user.avatar` trong `useUpdateProfile()` (`src/hooks/use-account.ts`).
  - Thêm helper `safeAvatarUrl(value)` trong `src/lib/site-config.ts` (hoặc module dùng chung) để chặn mọi URL không an toàn khi hiển thị.
- **UI `/account` & Shell:**
  - Trong `AccountProfileForm`: thêm mục **Ảnh đại diện** gồm ảnh preview hiện tại, nút **Tải ảnh từ máy** (`png/jpg/webp`, ≤ 2 MB gọi `POST /uploads/avatar`, báo lỗi rõ nếu chưa cấu hình R2 hoặc file sai định dạng/dung lượng), lưới **avatar nhân vật/hành tinh có sẵn** từ `public/assets/` và `public/clone-assets/` (hoạt động ngay cả khi chưa cấu hình R2), và nút **Xóa ảnh đại diện**.
  - Hiển thị avatar người dùng tại nút tài khoản ở giữa `Topbar` (`CenterAuthPanel`) và khung thông tin người dùng trong `MobileNavDrawer` (fallback về chữ cái đầu hoặc icon mặc định khi `avatar` rỗng).

---

## 2. Chuyển đổi ngôn ngữ VI / EN chuẩn `next-intl` (không đổi URL)

### Hạ tầng `next-intl` + đồng bộ `SiteConfigProvider`
- **Cài đặt & Plugin:** Cài `next-intl` (`^4.16.x`, hỗ trợ chính thức Next `16` và React `19`), bọc `next.config.ts` với `createNextIntlPlugin('./i18n/request.ts')`.
- **Từ điển (`messages`):** Tạo `src/messages/vi.json` và `src/messages/en.json` tổ chức theo namespace rõ ràng: `Common`, `Topbar`, `BottomNav`, `Drawer`, `Support`, `Auth`, `Account`, `Dashboard`, `Placement`, `Challenges`, `History`, `Tasks`, `Notifications`, `Notebook`, `Vocab`, `Ranking`, `Exams`, `NotFound`.
- **Server Request Config (`src/i18n/request.ts`):** Đọc cookie `NEXT_LOCALE`, chỉ nhận `'vi'` hoặc `'en'` (mặc định `'vi'`), trả về `{ locale, messages }` cho Server Components và `RootLayout`.
- **Root Layout & Provider đồng bộ:**
  - `src/app/layout.tsx` gọi `await getLocale()` và `await getMessages()`, truyền `lang={locale}` vào `<html>` và chuyển `initialLocale` + `messages` vào `QueryProvider` -> `SiteConfigProvider`.
  - `SiteConfigProvider` bọc children trong `<NextIntlClientProvider locale={language} messages={CLIENT_MESSAGES[language]} timeZone="Asia/Ho_Chi_Minh">`.
  - Khi người dùng bấm nút chuyển ngôn ngữ (`VI` / `EN` trên **Topbar desktop** và bổ sung **bộ chuyển VI / EN** trong `MobileNavDrawer`), `setLanguage(next)` thực hiện đồng thời:
    1. Cập nhật state React ngay lập tức (chuyển chữ tức thì không nháy/reload trang).
    2. Ghi `localStorage` (`lta.site.lang`), ghi cookie `NEXT_LOCALE=${next}; path=/; max-age=31536000; SameSite=Lax`, và cập nhật `document.documentElement.lang = next`.
    3. Gọi `router.refresh()` để đồng bộ lại Server Components nếu có.
- **Môi trường kiểm thử Vitest:** Bổ sung hỗ trợ mặc định `next-intl` trong `vitest.setup.ts` đọc trực tiếp `src/messages/vi.json` qua Context mặc định (đồng thời vẫn ưu tiên context của `<NextIntlClientProvider>` khi bọc trong test) để bảo toàn các test render component đơn lẻ và kiểm thử chuyển đổi `vi` ↔ `en` thực tế.

### Phạm vi chuyển ngữ trong Giai đoạn 2
- **Khung điều hướng chung (Shell):** `Topbar`, `BottomNav`, `MobileNavDrawer` (gồm nút chuyển VI/EN trên mobile), `SupportInfoDialog`, `NavCoinCard`/`NavRankCard`, `NotFoundView`.
- **Các màn hình Học viên chính:**
  - `DashboardView` (tiêu đề khu vực, nút hành động, mô tả bản đồ fallback) & `LevelHeader` / `LevelMap` / `ExamModeSelectModal` / `SkillExamListView`.
  - `Auth` (`LoginForm`, `SignupForm`, `ForgotPasswordForm`, `ResetPasswordForm`, `AuthPageShell`, `AccountProfileForm`, `ChangePasswordForm`, `RequireAuth`).
  - `PlacementTestView`, `Challenges` (`ChallengeLobbyView`, `ChallengeRoomView`, `ChallengeResultView`), `HistoryView`, `TasksView`, `NotificationsView`, `NotebookView`, `VocabLibraryView`, `RankingView` / `MyRankCard` / `RankingControls` / `RankingTable` / `SchoolRankingView` / `SchoolRankingTable`.
