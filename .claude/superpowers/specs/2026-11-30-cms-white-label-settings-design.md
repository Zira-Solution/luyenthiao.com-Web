# Design Spec: White-label CMS SiteConfig, Dynamic SEO & R2 Branding

**Date:** 2026-11-30
**Repositories:** `luyenthiao.com-Web` (`dev`) & `luyenthiao.com-Backend` (`dev`)

---

## 1. Goals & Scope

Upgrade `/admin/site-config` and the existing `SiteConfig` JSON document (`key = 'dashboard'`) into a complete white-label CMS hub so anyone deploying or purchasing the source code can customize:
1. **Site identity & branding:** site name, brand badge (`"LUYỆN THI ẢO"`), tagline, AI/exam brand label (`"Luyện Thi Ảo AI"`), CMS sidebar title (`"Luyenthiao CMS"`), copyright text, logo, favicon, and bottom-dock mascot.
2. **Global SSR SEO & metadata:** default page title, title template, description, keywords (`string[]`), OpenGraph share image, and browser/apple icons rendered server-side via Next.js `generateMetadata()` and invalidated on save without rebuilding.
3. **Contact & support channels:** hotline (`tel:` link), Zalo/chat link, support email, Facebook/fanpage URL, address, and support hours, exposed cleanly across `BottomNav`, `MobileNavDrawer`, auth pages, and a lightweight Support Info dialog.
4. **Cloudflare R2 upload UX:** direct 1-click **"Tải R2"** button on `MediaPickerField` (alongside existing Library browser & URL paste) plus `.ico` MIME/extension support in BE `UploadsController` / `UploadsService` for favicons.
5. **Backend email subject sync:** `MailService` password-reset email subject reads `siteInfo.siteName` from `SiteConfigService` instead of hardcoded `APP_NAME`.

Non-goals:
- No SQL schema migration or extra settings table (everything lives in `SiteConfig.data` JSON with backward-compatible deep merge).
- No full-screen footer inside the viewport-locked `DashboardView` planet carousel; contact/copyright remains compact inside `BottomNav`, `MobileNavDrawer`, auth screens, and a Support Info dialog.

---

## 2. Shared Data Contract (`SiteConfig.data` JSON)

Existing keys (`mapAssets`, `mapTexts`, `languages`, `defaultLanguage`, `globalAssets`, `authAssets`, `homeAssets`, `speakingAssets`, `writingAssets`, `challengeAssets`, `checkpointAssets`) remain untouched except adding optional white-label fields to `globalAssets`:

```ts
globalAssets: {
  // existing fields preserved...
  logo: '/clone-assets/logo.46df16c4.webp',
  favicon: '', // optional custom R2/static URL; omits icon override when blank or falls back cleanly
  mascot: '/clone-assets/mascot/mascot_standing_front.webp',
}

siteInfo: {
  siteName: 'luyenthiao.com',
  brandBadge: 'LUYỆN THI ẢO',
  tagline: 'Vương Quốc Luyện Thi Tiếng Anh Diệu Kỳ',
  aiBrandName: 'Luyện Thi Ảo AI',
  cmsLabel: 'Luyenthiao CMS',
  copyright: '© 2026 luyenthiao.com. All rights reserved.',
}

seo: {
  defaultTitle: 'luyenthiao.com',
  titleTemplate: '%s | luyenthiao.com',
  description: 'Luyện thi tiếng Anh trực tuyến: làm bài thi thử, luyện Nghe, Nói, Đọc, Viết và theo dõi tiến bộ.',
  keywords: ['luyện thi tiếng Anh', 'thi thử tiếng Anh', 'Starters', 'Movers', 'Flyers', 'TOEFL Primary'],
  ogImage: '',
}

contact: {
  hotline: '19001234',
  zaloUrl: 'https://zalo.me',
  email: '',
  facebookUrl: '',
  address: '',
  supportHours: '',
}
```

### Normalization & Safety Rules
- **Partial DB merge (BE & FE):** When loading an older DB document missing `siteInfo`, `seo`, `contact`, or new keys in `globalAssets`, both BE `SiteConfigServiceImpl.publicGet()` and FE `mergeSiteConfig()` fill missing section properties from defaults (shallow section merge, respecting non-empty user values; allowing explicit empty optional strings such as `contact.email = ''` or `seo.ogImage = ''`).
- **URL validation & sanitization (FE + BE):**
  - Asset/social URLs (`logo`, `favicon`, `mascot`, `ogImage`, `zaloUrl`, `facebookUrl`) allow relative paths starting with `/` or `http://` / `https://` URLs; `javascript:` / `data:` / unsafe protocols are rejected on validation and filtered out on render (`sanitizeSafeHref`).
  - `hotline` sanitized for `href="tel:..."` by stripping non-`[0-9+]` characters; when `contact.hotline.trim()` is empty, hotline action hides or falls back cleanly in support UI.
  - `contact.email` renders `mailto:` link only when non-empty.
  - `seo.keywords`: stored as trimmed, deduplicated `string[]` (max 30 items, each <= 60 chars).
  - `seo.titleTemplate`: when set, must keep Next.js `%s` placeholder (or FE auto-appends `%s | ` if admin entered only a suffix without `%s`).

---

## 3. Backend Architecture (`luyenthiao.com-Backend`)

1. **`SiteConfigDefaults` (`app/modules/site-config/constants/site-config.defaults.ts`)**
   - Extend `DEFAULT_SITE_CONFIG` with `globalAssets.favicon`, `globalAssets.mascot`, `siteInfo`, `seo`, and `contact`.
   - Export pure `mergeSiteConfigWithDefaults(raw)` helper used by `SiteConfigServiceImpl.publicGet()` so any legacy DB row automatically returns complete nested defaults alongside normalized `.webp` URLs.
2. **DTO Validation (`app/modules/site-config/request/save-site-config.request.ts`)**
   - Add nested validated classes `SiteInfoRequest`, `SiteSeoRequest`, and `SiteContactRequest` marked with `@IsOptional() @ValidateNested() @Type(...)` on `SaveSiteConfigRequest`.
   - Enforce `@IsString()` + `@MaxLength(...)` bounds (e.g. `siteName <= 100`, `description <= 320`, `keywords` `@IsArray() @ArrayMaxSize(30) @IsString({ each: true })`) so Nest global `ValidationPipe({ whitelist: true })` preserves all new fields while blocking malformed payloads.
3. **Cloudflare R2 Favicon Upload (`app/infrastructure/uploads/`)**
   - Add `.ico` to `IMAGE_EXTS` in `uploads.service.ts` and `'image/x-icon': '.ico'`, `'image/vnd.microsoft.icon': '.ico'` to `IMAGE_TYPES` in `uploads.controller.ts` (2MB limit preserved). Keep `.svg` disallowed on multipart R2 upload to avoid inline script XSS.
4. **Transactional Email Brand (`app/infrastructure/mail/`)**
   - `MailModule` imports `SiteConfigModule`.
   - `MailService` optionally injects `@Optional() private readonly siteConfig?: SiteConfigService`. In `sendPasswordResetEmail()`, reads `(await this.siteConfig?.publicGet())` -> uses trimmed `siteInfo.siteName` fallback `APP_NAME` in the email subject (`Đặt lại mật khẩu - ${siteName}`). Errors reading config degrade cleanly to `APP_NAME` without blocking email delivery.

---

## 4. Frontend Architecture (`luyenthiao.com-Web`)

### 4.1 Schemas, Defaults & SSR Cache
- `src/schemas/admin-site-config.ts`: add `siteInfoSchema`, `seoSchema`, `contactSchema` with `.default(...)` matching `DEFAULT_SITE_CONFIG_CLIENT`.
- `src/lib/site-config.ts`: update `mergeSiteConfig()` for `siteInfo`, `seo`, `contact` + add safe URL/phone helpers (`safeExternalUrl`, `toTelHref`, `formatSiteTitle`).
- `src/lib/api/public-site-config.ts` (`server-only`): cached `fetchPublicSiteConfigSsr()` calling `${env.API_URL}/site-config/public` with `{ next: { revalidate: 60, tags: ['site-config'] } }` and 4s timeout, gracefully returning `DEFAULT_SITE_CONFIG_CLIENT` if BE is unavailable during static build.
- `src/app/api/admin/site-config/revalidate/route.ts`: `POST` handler verifying same-origin `Origin`/`Host` and validating `Authorization: Bearer <token>` against `${env.API_URL}/auth/me` (`role === 'ADMIN'`). On 200 admin verification, calls `revalidateTag('site-config', { expire: 0 })` and `revalidatePath('/', 'layout')`.
- `src/lib/api/admin/site-config.ts`: after `PUT /api/site-config` succeeds, triggers `POST /api/admin/site-config/revalidate` (best-effort, forwarding Bearer token) alongside React Query invalidation (`useSaveAdminSiteConfig` invalidating both admin and `queryKeys.publicSiteConfig()`).

### 4.2 Root Layout & Dynamic Metadata
- `src/app/layout.tsx`:
  - Fetch `siteConfig = await fetchPublicSiteConfigSsr()` once in `RootLayout` and pass `initialSiteConfig={siteConfig}` into `<QueryProvider initialSiteConfig={siteConfig}>` -> `<SiteConfigProvider initialData={initialSiteConfig}>`.
  - Switch `metadata` to `generateMetadata(): Promise<Metadata>` driven by `siteConfig.seo`, `siteConfig.siteInfo`, and `siteConfig.globalAssets.favicon`/`logo`: sets `title.default`, `title.template`, `description`, `keywords`, `icons` (when `favicon` or `logo` custom asset exists), `openGraph`, and `appleWebApp.title`.
- Child page metadata cleanup:
  - Remove hardcoded `" | luyenthiao.com"` from `title` / `openGraph.title` on static student pages (`(dashboard)/page.tsx`, `history`, `notebook`, `notifications`, `tasks`, `placement-test`, `ranking`, `school-ranking`, `vocab`, `testresult`) and remove hardcoded `" | Luyenthiao CMS"` / brand suffix in `admin/*` pages so Next.js `title.template` applies dynamically.
  - Replace `'luyenthiao'` static keyword token in `testlevels/[level]/page.tsx` and dynamic `title`/`openGraph` with CMS `siteInfo.siteName` + `seo.keywords`.

### 4.3 Admin Settings UI & Direct R2 Upload (`MediaPickerField` + `SiteConfigView`)
- `src/components/admin/media/media-picker-field.tsx`:
  - Add a **"Tải R2"** button next to **"Thư viện"** and **"Dán URL"** using a hidden `<input type="file">` (`accept=".png,.jpg,.jpeg,.webp,.ico"` when `kind === 'image'`, `".mp3,.ogg,.wav,.m4a,.webm"` when `kind === 'audio'`) wired to `useUploadR2File()`. Shows spinner while uploading, inserts the returned R2 URL via `onChange(uploaded.url)`, and displays an inline Vietnamese error banner if R2 is not configured or upload fails.
- `src/components/admin/site-config/site-config-view.tsx`:
  - Add two primary tabs at the start of `TABS`:
    1. **`brandSeo` ("Thương hiệu & SEO"):** edits `siteInfo` (`siteName`, `brandBadge`, `tagline`, `aiBrandName`, `cmsLabel`, `copyright`), `seo` (`defaultTitle`, `titleTemplate`, `description`, comma-separated `keywords` editor with tag preview), and `MediaPickerField` pickers for `globalAssets.logo`, `globalAssets.favicon`, `seo.ogImage`, and `globalAssets.mascot`. Includes "Mặc định mục này" reset for `siteInfo`, `seo`, and the brand asset keys in `globalAssets`.
    2. **`contact` ("Liên hệ & Hỗ trợ"):** edits `contact` (`hotline`, `zaloUrl`, `email`, `facebookUrl`, `address`, `supportHours`) with inline hints explaining where each value appears.
  - Keep all existing asset/language/JSON tabs intact and synchronized in `draft` and `jsonText`, and add a "Tải JSON" export button inside the `json` tab so source buyers can back up their configuration.

### 4.4 Student, Auth & Admin UI Wiring
- **Logo & Brand Name:**
  - `AdminSidebar` (`src/components/admin/shell/admin-sidebar.tsx`): render `config.globalAssets.logo` image (fallback letter badge on error/blank) + `config.siteInfo.cmsLabel`.
  - `MobileNavDrawer` (`src/components/common/mobile-nav-drawer.tsx`): display `config.globalAssets.logo` + `config.siteInfo.siteName` header pill and a compact **Hỗ trợ & Liên hệ** card at drawer bottom (Hotline, Zalo, Email, Fanpage, Địa chỉ, Giờ hỗ trợ, Copyright — hiding blank fields) plus button opening the Support Info dialog.
  - `Topbar` (`src/components/common/topbar.tsx`): render a compact brand logo link (`ROUTES.HOME`) on desktop/mobile showing `config.globalAssets.logo` without breaking the 10-button nav balance.
  - `LearningGardenScene` (`src/components/auth/learning-garden-scene.tsx`) & Auth Footer (`login-form.tsx`, `signup-form.tsx` or `AuthPageShell`): replace hardcoded `"LUYỆN THI ẢO"` wordmark with `config.siteInfo.brandBadge`, tagline `"Vương Quốc Luyện Thi Tiếng Anh Diệu Kỳ"` with `config.siteInfo.tagline`, and render a compact contact + `copyright` strip at the bottom of auth pages.
- **BottomNav & Support Info (`src/components/common/bottom-nav.tsx` + `SupportInfoDialog`):**
  - Center mascot uses `resolveAsset(config.globalAssets.mascot, ...)` and pill label uses `config.siteInfo.brandBadge`.
  - Call FAB uses `toTelHref(config.contact.hotline)` (or opens `SupportInfoDialog` when hotline is empty); Chat FAB opens `safeExternalUrl(config.contact.zaloUrl)` (or opens `SupportInfoDialog` when Zalo link is empty).
  - Create reusable `SupportInfoDialog` (`src/components/common/support-info-dialog.tsx`) showing all non-empty contact channels (`hotline`, `email`, `zaloUrl`, `facebookUrl`, `address`, `supportHours`, `copyright`), triggerable from `MobileNavDrawer` and Auth pages without adding clutter to the floating game dock.
- **AI & Copy Brand Strings:**
  - Replace hardcoded `"Luyện Thi Ảo AI"` / `"Thế Giới Luyện Thi Ảo"` / `"Luyện Thi Ảo"` strings in `speaking-intro.tsx`, `speaking-preview.tsx`, `writing-intro.tsx`, `writing-review.tsx`, `ranking-table.tsx`, `bingo-onboarding.tsx` with `config.siteInfo.aiBrandName` / `config.siteInfo.brandBadge` / `config.siteInfo.siteName` via `useSiteConfig()`.

---

## 5. Error Handling & Testing Strategy

- **Build without running BE:** `fetchPublicSiteConfigSsr()` catches network/timeout errors and returns merged `DEFAULT_SITE_CONFIG_CLIENT` so `next build` and cold containers never crash.
- **Revalidation failure:** If `/api/admin/site-config/revalidate` fails (e.g., network hiccup), saving to BE still succeeds and shows save notice; SSR cache expires automatically within 60 seconds.
- **R2 unconfigured:** Direct **"Tải R2"** button on `MediaPickerField` surfaces BE `503` message (`Chưa cấu hình Cloudflare R2 trên máy chủ.`), while URL paste and built-in `/clone-assets/` picker continue working normally.
- **Automated Verification:**
  - **BE:** unit specs for `SiteConfigServiceImpl` (legacy row deep merge + defaults), `UploadsController` (`.ico` upload accepted, oversized/bad MIME rejected), `MailService` (custom `siteName` subject + fallback on error); E2E test persisting & reading `siteInfo` / `seo` / `contact` via `PUT /api/site-config` -> `GET /api/site-config/public`.
  - **FE:** unit tests for `mergeSiteConfig` & safe link helpers, `MediaPickerField` direct R2 upload, `SiteConfigView` editing & resetting `brandSeo` / `contact` tabs, `BottomNav` / `MobileNavDrawer` / `AdminSidebar` / `LearningGardenScene` / AI writing-speaking labels consuming custom CMS values, plus `revalidate` route handler unit test and full `tsc` + `eslint` + `vitest` + `next build`.
