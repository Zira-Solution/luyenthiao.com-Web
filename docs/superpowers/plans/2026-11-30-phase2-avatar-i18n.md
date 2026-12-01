# Kế hoạch Triển khai Phần 2: Upload Avatar & Đa ngôn ngữ VI/EN (`next-intl`)

> **For agentic workers:** Triển khai tuần tự theo từng Batch với quy trình TDD nghiêm ngặt (viết test fail -> xem fail -> viết code tối giản sạch -> chạy test pass -> commit trên nhánh `dev`). Không chạy `npm run format` toàn repo.

**Goal:** Cho phép học viên tải/chọn avatar (lưu trên BE/R2) và chuyển đổi ngôn ngữ VI/EN thực sự trên toàn bộ Shell + các trang Học viên chính qua `next-intl`.

**Architecture:** Backend thêm cột `User.avatar`, `POST /api/uploads/avatar` (R2, `png/jpg/webp` ≤ 2MB) và validation `PATCH /api/auth/me`. Frontend thêm trình chọn/upload avatar ở `/account`, hiển thị ở Topbar/Drawer, cài `next-intl` dùng cookie `NEXT_LOCALE` + `NextIntlClientProvider` tích hợp trong `SiteConfigProvider` mà không thay đổi cấu trúc URL.

**Tech Stack:** NestJS + Prisma + Cloudflare R2 (`luyenthiao.com-Backend`), Next.js 16 + React 19 + `next-intl` + Zod + Vitest (`luyenthiao.com-Web`).

---

### Task 1 (BE): Migration `User.avatar`, `POST /uploads/avatar` và `Auth` avatar API

**Files (`D:\luyenthiao\luyenthiao.com-Backend\src`):**
- Modify: `prisma/schema.prisma`, create `prisma/migrations/20261130120000_add_user_avatar/migration.sql`
- Modify: `app/infrastructure/uploads/uploads.controller.ts`
- Modify: `app/modules/auth/entities/user-account.entity.ts`, `session-user.entity.ts`, `request/update-profile.request.ts`, `response/user-profile.response.ts`, `auth-session.response.ts`, `repositories/user.repository.ts`, `prisma-user.repository.ts`, `services/auth.service.impl.ts`
- Modify: `app/modules/ranking/repositories/prisma-ranking.repository.ts`
- Update & Test: `app/spec/infrastructure/uploads/uploads.controller.spec.ts`, `app/spec/modules/auth/services/auth.service.spec.ts`, `app/spec/e2e/__snapshots__/route-auth.txt`

- [ ] **Step 1: Viết unit test FAIL cho `UploadsController.uploadAvatar` và `AuthServiceImpl.updateProfile` với `avatar`**
- [ ] **Step 2: Chạy Vitest để quan sát FAIL**
- [ ] **Step 3: Thêm cột `User.avatar` + migration SQL, cài đặt `POST /uploads/avatar` (chỉ nhận png/jpg/webp ≤ 2MB prefix `avatar/`), truyền & validate `avatar` an toàn trong Auth & `findUserRank`**
- [ ] **Step 4: Cập nhật snapshot `route-auth.txt`, chạy toàn bộ BE `tsc`, `lint`, `test:cov`, `test:int`, `test:e2e` (MySQL :3307 + Redis :16379), dừng Docker test containers và commit trên `dev`.**

---

### Task 2 (FE Batch 1): Bộ chọn & upload Avatar học viên (`/account`, `Topbar`, `MobileNavDrawer`)

**Files (`D:\luyenthiao\luyenthiao.com-Web\src`):**
- Modify: `types/auth.ts`, `schemas/account.ts`, `lib/api/account.ts`, `hooks/use-account.ts`, `lib/site-config.ts` (hoặc helper `safeAvatarUrl`)
- Modify: `components/auth/account-profile-form.tsx`, `components/common/topbar.tsx`, `components/common/mobile-nav-drawer.tsx`
- Test: `components/auth/account-profile-form.test.tsx`, `components/common/white-label-branding.test.tsx` (hoặc test avatar Topbar/Drawer)

- [ ] **Step 1: Viết test FAIL trong `account-profile-form.test.tsx` (chọn preset avatar, upload ảnh gọi `POST /uploads/avatar`, xóa ảnh đại diện, báo lỗi file không hợp lệ)**
- [ ] **Step 2: Chạy Vitest để quan sát FAIL**
- [ ] **Step 3: Implement API/Schema/Hook avatar, preset avatar list từ assets thật trong `public/`, giao diện chọn/upload avatar ở `AccountProfileForm`, và hiển thị avatar tại `CenterAuthPanel` (`Topbar`) & `MobileNavDrawer`**
- [ ] **Step 4: Chạy `vitest`, `tsc --noEmit`, `eslint` trên các file liên quan và commit Batch 1 trên `dev`.**

---

### Task 3 (FE Batch 2): Hạ tầng `next-intl` + Chuyển ngữ Shell chung (`Topbar`, `BottomNav`, `MobileNavDrawer`, `SupportInfoDialog`, `NavRankStats`, `NotFound`)

**Files (`D:\luyenthiao\luyenthiao.com-Web\src`):**
- Modify: `package.json`, `next.config.ts`, `vitest.setup.ts`, `app/layout.tsx`, `providers/query-provider.tsx`, `providers/site-config-provider.tsx`
- Create: `i18n/request.ts`, `messages/vi.json`, `messages/en.json`, `lib/i18n-messages.ts`
- Modify: `components/common/topbar.tsx`, `bottom-nav.tsx`, `mobile-nav-drawer.tsx`, `support-info-dialog.tsx`, `nav-rank-stats.tsx`, `not-found-view.tsx`
- Test: `providers/site-config-i18n.test.tsx` (chuyển đổi `VI` ↔ `EN` cập nhật ngôn ngữ tức thời, ghi `NEXT_LOCALE` cookie & `localStorage`, dịch Topbar/BottomNav/Drawer)

- [ ] **Step 1: Cài `next-intl`, cấu hình `i18n/request.ts`, `next.config.ts`, `messages/vi.json` & `en.json`, và `vitest.setup.ts` fallback context**
- [ ] **Step 2: Viết test FAIL kiểm chứng bấm chuyển `EN`/`VI` cập nhật chữ trên `Topbar`, `BottomNav`, `MobileNavDrawer`**
- [ ] **Step 3: Nối `RootLayout` + `SiteConfigProvider` (`NextIntlClientProvider`, cookie `NEXT_LOCALE`, `document.documentElement.lang`, `router.refresh()`) và chuyển ngữ toàn bộ Shell chung + nút `VI`/`EN` ở `MobileNavDrawer`**
- [ ] **Step 4: Chạy `vitest`, `tsc --noEmit`, `eslint` và commit Batch 2 trên `dev`.**

---

### Task 4 (FE Batch 3): Chuyển ngữ các màn hình Học viên chính (`messages/vi.json` & `messages/en.json`)

**Files (`D:\luyenthiao\luyenthiao.com-Web\src`):**
- Modify: `messages/vi.json`, `messages/en.json`
- Modify (Wave A — Dashboard & Auth/Account): `components/dashboard/dashboard-view.tsx`, `components/auth/{login-form,signup-form,forgot-password-form,reset-password-form,account-profile-form,change-password-form,require-auth,auth-page-shell}.tsx`, `components/testlevels/{level-header,level-map}.tsx`, `components/exam/{exam-mode-select-modal,skill-exam-list-view}.tsx`
- Modify (Wave B — Placement & Challenges): `components/placement-test/placement-test-view.tsx`, `components/challenges/{challenge-lobby-view,challenge-room-view,challenge-result-view}.tsx`
- Modify (Wave C — Học tập & Cộng đồng): `components/history/history-view.tsx`, `components/tasks/tasks-view.tsx`, `components/notifications/notifications-view.tsx`, `components/notebook/notebook-view.tsx`, `components/vocab/vocab-library-view.tsx`, `components/ranking/{ranking-view,my-rank-card,ranking-controls,ranking-table,school-ranking-view,school-ranking-table}.tsx`
- Test: Cập nhật/thêm test xác minh đổi sang `'en'` hiển thị đúng văn bản tiếng Anh ở từng nhóm màn hình chính mà không vỡ assertion tiếng Việt mặc định.

- [ ] **Step 1: Implement & test Wave A -> commit**
- [ ] **Step 2: Implement & test Wave B -> commit**
- [ ] **Step 3: Implement & test Wave C -> commit**
- [ ] **Step 4: Chạy toàn bộ verification (`tsc --noEmit`, `npm run lint`, `npx vitest run --maxWorkers=4`, `npm run build`) và báo cáo kết quả sạch.**
