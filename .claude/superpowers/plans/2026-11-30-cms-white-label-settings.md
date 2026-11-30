# White-label CMS SiteConfig, Dynamic SEO & R2 Branding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade `SiteConfig` across `luyenthiao.com-Backend` and `luyenthiao.com-Web` into a complete white-label CMS settings system managing SEO metadata, Logo/Favicon/Mascot (via Cloudflare R2 upload), brand labels, contact channels, and dynamic Next.js metadata revalidation.

**Architecture:** Extend the existing singleton `SiteConfig` JSON document (`key = 'dashboard'`) with `siteInfo`, `seo`, `contact`, and `globalAssets.{favicon,mascot}` rather than introducing separate SQL tables. Hydrate Next.js `RootLayout` SSR metadata (`generateMetadata`) and `SiteConfigProvider` from a tagged cached SSR fetcher (`revalidate: 60`, tag `site-config`) that invalidates immediately on Admin save via an admin-verified Next route handler. Keep 1-click Cloudflare R2 uploads inside `MediaPickerField` (adding `.ico` support on Backend `UploadsController`) and read dynamic site names inside `MailService`.

**Tech Stack:** NestJS 11, class-validator, Vitest, AWS S3 SDK (Cloudflare R2), Next.js 16 App Router (`next/cache`, `generateMetadata`), React 19, Zod v4, TanStack Query, Tailwind CSS v4.

---

### Task 1: Backend `SiteConfig` White-label Defaults, Nested DTO Validation & Round-trip Tests

**Files:**
- Modify: `D:/luyenthiao/luyenthiao.com-Backend/src/app/modules/site-config/constants/site-config.defaults.ts`
- Modify: `D:/luyenthiao/luyenthiao.com-Backend/src/app/modules/site-config/request/save-site-config.request.ts`
- Test: `D:/luyenthiao/luyenthiao.com-Backend/src/app/spec/modules/site-config/services/site-config.service.spec.ts`
- Test: `D:/luyenthiao/luyenthiao.com-Backend/src/app/spec/e2e/admin-endpoints.e2e-spec.ts`

- [ ] **Step 1: Add failing validation + defaults tests in `site-config.service.spec.ts`**

Add a test checking `DEFAULT_SITE_CONFIG` exposes `siteInfo`, `seo`, `contact`, `globalAssets.favicon`, `globalAssets.mascot` and a helper `resolveSiteBrandName(data)` reads custom `siteInfo.siteName` or falls back to `DEFAULT_SITE_CONFIG.siteInfo.siteName`:

```ts
import {
  DEFAULT_SITE_CONFIG,
  resolveSiteBrandName,
} from '#modules/site-config/constants/site-config.defaults';

it('cung cấp defaults cho siteInfo, seo, contact và helper resolveSiteBrandName an toàn', () => {
  expect(DEFAULT_SITE_CONFIG.siteInfo.siteName).toBe('luyenthiao.com');
  expect(DEFAULT_SITE_CONFIG.contact.hotline).toBe('19001234');
  expect(DEFAULT_SITE_CONFIG.globalAssets.mascot).toBe(
    '/clone-assets/mascot/mascot_standing_front.webp',
  );
  expect(resolveSiteBrandName({})).toBe('luyenthiao.com');
  expect(
    resolveSiteBrandName({ siteInfo: { siteName: '  Anh Ngữ Sao Mai  ' } }),
  ).toBe('Anh Ngữ Sao Mai');
});
```

- [ ] **Step 2: Run Vitest to confirm failure**

Run from `D:/luyenthiao/luyenthiao.com-Backend/src`:
`npx vitest run app/spec/modules/site-config/services/site-config.service.spec.ts`
Expected: FAIL (`resolveSiteBrandName` and `siteInfo`/`contact` do not exist).

- [ ] **Step 3: Extend `site-config.defaults.ts` and `save-site-config.request.ts`**

In `site-config.defaults.ts`:
- Add `resolveSiteBrandName(data: Record<string, unknown> | undefined): string`
- Add `favicon: ''` and `mascot: '/clone-assets/mascot/mascot_standing_front.webp'` to `DEFAULT_SITE_CONFIG.globalAssets`
- Add `siteInfo`, `seo`, `contact` sections to `DEFAULT_SITE_CONFIG`:

```ts
export function resolveSiteBrandName(
  data?: Record<string, unknown>,
): string {
  const raw =
    data && typeof data.siteInfo === 'object' && data.siteInfo !== null
      ? (data.siteInfo as Record<string, unknown>).siteName
      : undefined;
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  return trimmed || DEFAULT_SITE_CONFIG.siteInfo.siteName;
}
```

In `save-site-config.request.ts`:
- Add validated classes `SiteInfoRequest`, `SiteSeoRequest`, `SiteContactRequest` with `@IsOptional()`, `@IsString()`, `@MaxLength(...)`, `@IsArray()`, `@ArrayMaxSize(30)` so Nest `ValidationPipe({ whitelist: true })` retains them while rejecting invalid shapes:

```ts
export class SiteInfoRequest {
  @IsOptional() @IsString() @MaxLength(100) siteName?: string;
  @IsOptional() @IsString() @MaxLength(60) brandBadge?: string;
  @IsOptional() @IsString() @MaxLength(160) tagline?: string;
  @IsOptional() @IsString() @MaxLength(80) aiBrandName?: string;
  @IsOptional() @IsString() @MaxLength(80) cmsLabel?: string;
  @IsOptional() @IsString() @MaxLength(180) copyright?: string;
}

export class SiteSeoRequest {
  @IsOptional() @IsString() @MaxLength(120) defaultTitle?: string;
  @IsOptional() @IsString() @MaxLength(120) titleTemplate?: string;
  @IsOptional() @IsString() @MaxLength(320) description?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) keywords?: string[];
  @IsOptional() @IsString() @MaxLength(500) ogImage?: string;
}

export class SiteContactRequest {
  @IsOptional() @IsString() @MaxLength(40) hotline?: string;
  @IsOptional() @IsString() @MaxLength(500) zaloUrl?: string;
  @IsOptional() @IsString() @MaxLength(160) email?: string;
  @IsOptional() @IsString() @MaxLength(500) facebookUrl?: string;
  @IsOptional() @IsString() @MaxLength(260) address?: string;
  @IsOptional() @IsString() @MaxLength(120) supportHours?: string;
}
```
And attach `@IsOptional() @ValidateNested() @Type(...)` fields `siteInfo`, `seo`, `contact` onto `SaveSiteConfigRequest`.

- [ ] **Step 4: Add `PUT /api/site-config` -> `GET /api/site-config/public` round-trip assertion in `admin-endpoints.e2e-spec.ts` and run `site-config.service.spec.ts`**

Run: `npx vitest run app/spec/modules/site-config/services/site-config.service.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit BE Task 1**

```bash
git add src/app/modules/site-config/ src/app/spec/modules/site-config/ src/app/spec/e2e/admin-endpoints.e2e-spec.ts
git commit -m "feat(site-config): add white-label siteInfo, seo, and contact schema"
```

---

### Task 2: Backend `.ico` Favicon Support on Cloudflare R2 Uploads

**Files:**
- Modify: `D:/luyenthiao/luyenthiao.com-Backend/src/app/infrastructure/uploads/uploads.service.ts:24`
- Modify: `D:/luyenthiao/luyenthiao.com-Backend/src/app/infrastructure/uploads/uploads.controller.ts:25-29,117`
- Test: `D:/luyenthiao/luyenthiao.com-Backend/src/app/spec/infrastructure/uploads/uploads.controller.spec.ts`

- [ ] **Step 1: Add failing controller test in `uploads.controller.spec.ts`**

Test that `controller.upload(icoFile)` accepts `image/x-icon` (`.ico`) and delegates to `uploads.put(...)`, whereas `image/svg+xml` throws `BadRequestException`.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run app/spec/infrastructure/uploads/uploads.controller.spec.ts`
Expected: FAIL (`BadRequestException` on `image/x-icon`).

- [ ] **Step 3: Allow `.ico` in `uploads.service.ts` and `uploads.controller.ts`**

In `uploads.service.ts`:
```ts
const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.ico']);
```
In `uploads.controller.ts`:
```ts
const IMAGE_TYPES: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
};
```
Update error message on line 117 to mention `png/jpg/webp/ico`.

- [ ] **Step 4: Run upload specs to verify pass**

Run: `npx vitest run app/spec/infrastructure/uploads/`
Expected: PASS.

- [ ] **Step 5: Commit BE Task 2**

```bash
git add src/app/infrastructure/uploads/ src/app/spec/infrastructure/uploads/
git commit -m "feat(uploads): allow .ico favicon image uploads to Cloudflare R2"
```

---

### Task 3: Backend `MailService` Reads Site Name from `SiteConfig`

**Files:**
- Modify: `D:/luyenthiao/luyenthiao.com-Backend/src/app/infrastructure/mail/mail.module.ts`
- Modify: `D:/luyenthiao/luyenthiao.com-Backend/src/app/infrastructure/mail/mail.service.ts`
- Test: `D:/luyenthiao/luyenthiao.com-Backend/src/app/spec/infrastructure/mail/mail.service.spec.ts`

- [ ] **Step 1: Write failing test in `mail.service.spec.ts`**

Inject a mock `SiteConfigService` returning `{ siteInfo: { siteName: 'Học Tiếng Anh 365' } }`, stub `nodemailer` / `getTransporter`, verify email `subject` is `Đặt lại mật khẩu - Học Tiếng Anh 365`, and verify errors in `siteConfig.publicGet()` fall back gracefully to `luyenthiao.com`.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run app/spec/infrastructure/mail/mail.service.spec.ts`
Expected: FAIL (constructor arity / subject uses static `APP_NAME`).

- [ ] **Step 3: Wire `SiteConfigModule` into `MailModule` and optional injection in `MailService`**

In `mail.module.ts`: `imports: [SiteConfigModule]` (path `../../modules/site-config/site-config.module.ts` or `#modules/site-config/site-config.module`).
In `mail.service.ts`:
```ts
constructor(
  configService: ConfigService,
  @Optional() private readonly siteConfig?: SiteConfigService,
) { ... }
```
Inside `sendPasswordResetEmail`:
```ts
let brandName = APP_NAME;
if (this.siteConfig) {
  try {
    brandName = resolveSiteBrandName(await this.siteConfig.publicGet());
  } catch {
    brandName = APP_NAME;
  }
}
```
Use `subject: \`Đặt lại mật khẩu - ${brandName}\``.

- [ ] **Step 4: Run `mail.service.spec.ts` and full BE unit/lint checks**

Run: `npx tsc --noEmit && npm run lint && npx vitest run app/spec/infrastructure/mail/mail.service.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit BE Task 3**

```bash
git add src/app/infrastructure/mail/ src/app/spec/infrastructure/mail/mail.service.spec.ts
git commit -m "feat(mail): use dynamic siteName from SiteConfig in reset email subject"
```

---

### Task 4: Frontend `SiteConfig` Zod Schema, Defaults, Merge & Safe Helper Utilities

**Files:**
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/schemas/admin-site-config.ts`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/admin/site-config/site-config-defaults.ts`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/lib/site-config.ts`
- Test: `D:/luyenthiao/luyenthiao.com-Web/src/lib/site-config.test.ts`

- [ ] **Step 1: Add failing unit tests in `src/lib/site-config.test.ts`**

Test:
1. `mergeSiteConfig({})` populates `siteInfo`, `seo`, `contact`, and `globalAssets.{favicon,mascot}` defaults.
2. `mergeSiteConfig({ siteInfo: { siteName: 'NewSite' }, seo: { keywords: ['k1', 'k2'] }, contact: { email: '' } })` overrides cleanly while keeping blank optional fields (`email: ''`) and preserving nested defaults (`hotline: '19001234'`).
3. `safeExternalUrl` accepts `/` & `https://` & rejects `javascript:alert(1)`.
4. `toTelHref('(+84) 0909-123-456')` -> `'tel:+840909123456'`, `toTelHref('')` -> `null`.
5. `normalizeTitleTemplate('MyBrand')` -> `'%s | MyBrand'` and preserves `'%s - MyBrand'`.

- [ ] **Step 2: Run test to verify failure**

Run from `D:/luyenthiao/luyenthiao.com-Web/src`: `npx vitest run lib/site-config.test.ts`
Expected: FAIL.

- [ ] **Step 3: Update `admin-site-config.ts`, `site-config-defaults.ts`, `site-config.ts`**

Implement `siteInfoSchema`, `seoSchema`, `contactSchema`, extend `DEFAULT_SITE_CONFIG_CLIENT` (using `DEFAULT_SITE_INFO`, `DEFAULT_SEO`, `DEFAULT_CONTACT`, `globalAssets.favicon`, `globalAssets.mascot`), update `mergeSiteConfig` to merge `siteInfo`, `seo`, `contact` safely + export `safeExternalUrl`, `toTelHref`, `normalizeTitleTemplate`.

- [ ] **Step 4: Run `npx tsc --noEmit`, `npx eslint`, and `npx vitest run lib/site-config.test.ts`**

Expected: PASS (0 errors).

- [ ] **Step 5: Commit FE Task 4**

```bash
git add src/schemas/admin-site-config.ts src/components/admin/site-config/site-config-defaults.ts src/lib/site-config.ts src/lib/site-config.test.ts
git commit -m "feat(site-config): add siteInfo, seo, and contact schemas and helpers"
```

---

### Task 5: SSR `fetchPublicSiteConfigSsr`, Revalidate Route Handler & Provider Hydration

**Files:**
- Create: `D:/luyenthiao/luyenthiao.com-Web/src/lib/api/public-site-config.ts`
- Create: `D:/luyenthiao/luyenthiao.com-Web/src/app/api/admin/site-config/revalidate/route.ts`
- Test: `D:/luyenthiao/luyenthiao.com-Web/src/app/api/admin/site-config/revalidate/route.test.ts`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/lib/api/admin/site-config.ts`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/hooks/admin/use-admin-site-config.ts`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/providers/site-config-provider.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/providers/query-provider.tsx`

- [ ] **Step 1: Write failing test for `/api/admin/site-config/revalidate` route handler**

Test in `route.test.ts`:
- Missing Authorization Bearer -> returns `401`
- Non-admin user returned by `${API_URL}/auth/me` -> returns `403`
- Admin user -> calls `revalidateTag('site-config', { expire: 0 })` + `revalidatePath('/', 'layout')` and returns `200 { revalidated: true }`.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run app/api/admin/site-config/revalidate/route.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `public-site-config.ts`, `revalidate/route.ts`, `useSaveAdminSiteConfig` invalidation, and `SiteConfigProvider` initialData**

In `public-site-config.ts` (`import 'server-only'`):
- `fetchPublicSiteConfigSsr()` fetches `${env.API_URL}/site-config/public` with `{ next: { revalidate: 60, tags: ['site-config'] }, signal: AbortSignal.timeout(4000) }`, validates via `siteConfigSchema`, merges via `mergeSiteConfig`, and falls back safely to `DEFAULT_SITE_CONFIG_CLIENT`.

In `revalidate/route.ts`:
- Verify Bearer header exists -> call `fetch(\`${env.API_URL}/auth/me\`, { headers: { Authorization: authHeader }, cache: 'no-store' })` -> check `res.ok` and `user.role === 'ADMIN'` -> call `revalidateTag('site-config', { expire: 0 })` and `revalidatePath('/', 'layout')`.

In `lib/api/admin/site-config.ts`:
- Notice `authFetch` already grabs `getAccessToken()` from `@/store/auth-store` (`useAuthStore.getState().accessToken`); after `PUT /site-config` succeeds, fire best-effort `fetch('/api/admin/site-config/revalidate', { method: 'POST', headers: token ? { Authorization: \`Bearer ${token}\` } : {} }).catch(() => {})` so network hiccups never block saving.
- In `useSaveAdminSiteConfig`: invalidate `queryKeys.publicSiteConfig()` alongside setting `queryKeys.adminSiteConfig()`.
- In `SiteConfigProvider` & `QueryProvider`: accept `initialSiteConfig?: AdminSiteConfig` prop (`useQuery({ ..., initialData: initialSiteConfig, initialDataUpdatedAt: 0 })`? Careful: `initialDataUpdatedAt: 0` tells React Query it can use SSR HTML immediately AND still fetch fresh if staleTime elapsed, OR `initialData: initialSiteConfig` avoids redundant initial refetch when hydrated fresh from SSR and refreshes cleanly when invalidated by Admin save!). Let's pass `initialData: initialSiteConfig`.

- [ ] **Step 4: Run tests, tsc, eslint**

Run: `npx tsc --noEmit && npx eslint lib/api/public-site-config.ts app/api/admin/site-config/revalidate/ lib/api/admin/site-config.ts hooks/admin/use-admin-site-config.ts providers/site-config-provider.tsx providers/query-provider.tsx && npx vitest run app/api/admin/site-config/revalidate/route.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit FE Task 5**

```bash
git add src/lib/api/public-site-config.ts src/app/api/admin/site-config/revalidate/ src/lib/api/admin/site-config.ts src/hooks/admin/use-admin-site-config.ts src/providers/site-config-provider.tsx src/providers/query-provider.tsx
git commit -m "feat(site-config): add SSR fetcher, admin cache revalidation, and provider hydration"
```

---

### Task 6: Dynamic SSR Metadata Across `RootLayout` and Child Pages

**Files:**
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/app/layout.tsx`
- Modify: Student & Auth & Admin static `page.tsx` metadata files (removing hardcoded `" | luyenthiao.com"` and `" | Luyenthiao CMS"` suffixes and hard-coded `'luyenthiao'` tokens, switching `app/testlevels/[level]/page.tsx` and key public pages to inherit `title.template` / `fetchPublicSiteConfigSsr()`).

- [ ] **Step 1: Add unit helper `buildRootMetadata(config: AdminSiteConfig): Metadata` in `src/lib/site-metadata.ts` + test in `src/lib/site-metadata.test.ts`**

Test that `buildRootMetadata`:
- Uses `config.seo.defaultTitle`, normalized `config.seo.titleTemplate`, `config.seo.description`, `config.seo.keywords`.
- Attaches `icons` (`icon` + `apple`) when `config.globalAssets.favicon` or custom `config.globalAssets.logo` is valid.
- Attaches `openGraph.images` when `config.seo.ogImage` (or `config.globalAssets.logo`) is valid, and sets `openGraph.siteName = config.siteInfo.siteName`.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run lib/site-metadata.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `site-metadata.ts`, update `src/app/layout.tsx`, and clean static `" | luyenthiao.com"` / `" | Luyenthiao CMS"` page metadata**

In `src/app/layout.tsx`:
```tsx
export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = await fetchPublicSiteConfigSsr()
  return buildRootMetadata(siteConfig)
}

export default async function RootLayout({ ... }) {
  const siteConfig = await fetchPublicSiteConfigSsr()
  return (
    <html ...>
      <body className="font-sans antialiased">
        <ThemeProvider ...>
          <QueryProvider initialSiteConfig={siteConfig}>
            <AuthProvider>{children}</AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
```
Clean hardcoded `| luyenthiao.com`, `| Luyenthiao CMS`, and `'luyenthiao'` keyword literals across child `page.tsx` files (`openGraph.title` uses pure page title or dynamic `siteInfo.siteName`, allowing `layout.tsx` `title.template` to brand `<title>`). Update `testlevels/[level]/page.tsx` `generateMetadata` to include `siteConfig.siteInfo.siteName` and `siteConfig.seo.keywords`.

- [ ] **Step 4: Run `site-metadata.test.ts`, `tsc`, `eslint`, and inspect `npm run build`**

Run: `npx tsc --noEmit && npx vitest run lib/site-metadata.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit FE Task 6**

```bash
git add src/lib/site-metadata.ts src/lib/site-metadata.test.ts src/app/
git commit -m "feat(seo): drive RootLayout and page metadata dynamically from SiteConfig"
```

---

### Task 7: 1-Click Direct R2 Upload in `MediaPickerField` & White-label Tabs in `SiteConfigView`

**Files:**
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/admin/media/media-picker-field.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/admin/media/media-components.test.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/admin/site-config/site-config-view.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/admin/planets/planets-site-config.test.tsx`

- [ ] **Step 1: Add failing tests for direct `"Tải R2"` upload & `SiteConfigView` white-label tabs**

In `media-components.test.tsx`:
- Selecting a `.png`/`.ico` file in the `"Tải R2"` input calls `uploadMutateAsync(file)` and invokes `onChange(uploaded.url)`; upload failure displays inline alert.
In `planets-site-config.test.tsx`:
- Opening `SiteConfigView` displays **"Thương hiệu & SEO"** and **"Liên hệ & Hỗ trợ"** tabs, editing `siteName`, `keywords`, `hotline`, and clicking **Lưu cấu hình** passes updated `siteInfo`, `seo.keywords`, and `contact.hotline` to `saveSiteConfigMutateAsync`.

- [ ] **Step 2: Run targeted Vitest to verify failure**

Run: `npx vitest run components/admin/media/media-components.test.tsx components/admin/planets/planets-site-config.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Update `MediaPickerField` & `SiteConfigView`**

- `MediaPickerField`: inject `useUploadR2File()`, add hidden `<input type="file" accept={kind === 'image' ? '.png,.jpg,.jpeg,.webp,.ico' : '.mp3,.ogg,.wav,.m4a,.webm'} />` + **"Tải R2"** button next to **"Thư viện"** and **"Dán URL"** with spinner + error message banner.
- `SiteConfigView`:
  - Put `{ id: 'brandSeo', label: 'Thương hiệu & SEO' }` and `{ id: 'contact', label: 'Liên hệ & Hỗ trợ' }` first in `TABS` (set default `tab` cleanly to `'brandSeo'`, or keep tab navigation crisp; update existing `planets-site-config.test.tsx` expectation cleanly if default tab changes).
  - Edit all `siteInfo`, `seo`, `contact` inputs cleanly + `MediaPickerField` pickers for Logo (`globalAssets.logo`), Favicon (`globalAssets.favicon`), OG Image (`seo.ogImage`), and Mascot (`globalAssets.mascot`).
  - Handle `"Mặc định mục này"` for `'brandSeo'` and `'contact'`, synchronize `jsonText` across ALL field edits, and add `"Tải JSON"` download helper in `json` tab.

- [ ] **Step 4: Run targeted tests, `tsc`, and `eslint`**

Run: `npx tsc --noEmit && npx eslint components/admin/media/ components/admin/site-config/ components/admin/planets/planets-site-config.test.tsx && npx vitest run components/admin/media/media-components.test.tsx components/admin/planets/planets-site-config.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit FE Task 7**

```bash
git add src/components/admin/media/ src/components/admin/site-config/ src/components/admin/planets/planets-site-config.test.tsx
git commit -m "feat(admin): add direct R2 upload and Brand/SEO/Contact settings tabs"
```

---

### Task 8: Wire Dynamic Logo, Hotline/Contact, Support Dialog & Brand Labels Across UI

**Files:**
- Create: `D:/luyenthiao/luyenthiao.com-Web/src/components/common/support-info-dialog.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/admin/shell/admin-sidebar.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/common/topbar.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/common/mobile-nav-drawer.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/common/bottom-nav.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/auth/learning-garden-scene.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/auth/auth-page-shell.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/speaking/speaking-intro.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/speaking/speaking-preview.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/writing/writing-intro.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/writing/writing-review.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/ranking/ranking-table.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/dashboard/bingo-onboarding.tsx`
- Modify: `D:/luyenthiao/luyenthiao.com-Web/src/components/dashboard/dreamy-sky-background.tsx`
- Test: `D:/luyenthiao/luyenthiao.com-Web/src/components/common/bottom-nav.test.tsx`, `D:/luyenthiao/luyenthiao.com-Web/src/components/admin/shell/admin-sidebar.test.tsx`, `D:/luyenthiao/luyenthiao.com-Web/src/components/common/topbar-admin-entry.test.tsx`, `D:/luyenthiao/luyenthiao.com-Web/src/components/common/white-label-branding.test.tsx`

- [ ] **Step 1: Write failing white-label rendering tests in `white-label-branding.test.tsx` & `bottom-nav.test.tsx` / `admin-sidebar.test.tsx`**

Test that when `useSiteConfig()` supplies custom `siteInfo`, `contact`, and `globalAssets.{logo, mascot}`:
- `BottomNav` renders custom `mascot`, `brandBadge`, `tel:` href from `contact.hotline`, and opens `contact.zaloUrl` on Chat FAB click.
- `AdminSidebar` renders custom logo image and `siteInfo.cmsLabel`.
- `MobileNavDrawer` renders custom logo/`siteName` header, hotline/email/address summary, and opens `SupportInfoDialog`.
- `LearningGardenScene` & `AuthPageShell` render custom `brandBadge`, `tagline`, and auth contact/`copyright` footer.
- `WritingIntro`, `WritingReview`, `SpeakingIntro`, `SpeakingPreview`, `RankingTable`, `BingoOnboarding` display `aiBrandName` / `brandBadge` / `siteName`.

- [ ] **Step 2: Run targeted Vitest to verify failure**

Run: `npx vitest run components/common/white-label-branding.test.tsx components/common/bottom-nav.test.tsx components/admin/shell/admin-sidebar.test.tsx components/common/topbar-admin-entry.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `SupportInfoDialog` and wire CMS values across all listed components**

Ensure:
- `AdminSidebar`: shows `<img src={logoSrc} ... />` when non-empty (falls back cleanly if failed to load) + `{config.siteInfo.cmsLabel}`.
- `Topbar`: compact brand logo link (`ROUTES.HOME`) on desktop (without squeezing nav spacing) & drawer/mobile; `MobileNavDrawer` shows header Logo + `siteName`, footer contact card (`hotline`, `email`, `zaloUrl`, `facebookUrl`, `address`, `supportHours`, `copyright`), and "Xem chi tiết liên hệ" button opening `SupportInfoDialog`.
- `BottomNav`: center mascot (`config.globalAssets.mascot`), pill (`config.siteInfo.brandBadge`), Chat FAB (`safeExternalUrl(config.contact.zaloUrl)` or open `SupportInfoDialog`), Call FAB (`toTelHref(config.contact.hotline)` or open `SupportInfoDialog`), plus `SupportInfoDialog` state.
- `AuthPageShell` & `LearningGardenScene`: dynamic `brandBadge`, `tagline`, bottom support + `copyright` strip with `SupportInfoDialog` button.
- Speaking/Writing/Ranking/Bingo components use `config.siteInfo.aiBrandName` / `config.siteInfo.brandBadge` via `useSiteConfig()`.

- [ ] **Step 4: Run tests, `tsc`, and `eslint` on changed files**

Expected: PASS.

- [ ] **Step 5: Commit FE Task 8**

```bash
git add src/components/
git commit -m "feat(branding): wire CMS logo, SEO copy, hotline, support dialog, and AI labels"
```

---

### Task 9: End-to-End Verification Sweep Across Both Repositories (`dev`)

- [ ] **Step 1: Verify Backend (`D:/luyenthiao/luyenthiao.com-Backend/src`)**

Run `npx tsc --noEmit`, `npx tsc -p tsconfig.build.json --noEmit`, `npm run lint`, `npm run test:cov`, plus `prisma migrate diff`, `npm run test:int`, `npm run test:e2e` against `luyenthiao-mysql` (`:3307/lha_test`) & ephemeral `redis:7.4-alpine` (`:16379/1`), then stop & remove Docker test containers.
Expected: 0 failures across all suites.

- [ ] **Step 2: Verify Frontend (`D:/luyenthiao/luyenthiao.com-Web/src`)**

Run `npx tsc --noEmit`, `npx eslint` on all touched files, `npm run lint` (only pre-existing `ui/dialog.tsx`), `npm test`, and `npm run build` (`Next.js 16.4.6`).
Expected: `tsc=0`, `test=0`, `build=0`.
