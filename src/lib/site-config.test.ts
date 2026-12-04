import { describe, expect, it } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import {
  applySiteTextOverrides,
  mergeSiteConfig,
  normalizeTitleTemplate,
  parseKeywordsInput,
  resolveMapText,
  resolveOptionalSiteAsset,
  resolveSiteAsset,
  safeExternalUrl,
  sanitizeHexColor,
  toTelHref,
} from '@/lib/site-config'

describe('site-config helpers', () => {
  it('merges partial API payload safely with defaults', () => {
    const merged = mergeSiteConfig({
      defaultLanguage: 'en',
      homeAssets: {
        background: 'https://cdn.example.com/custom-sky.webp',
        topbarIcons: { challenge: 'https://cdn.example.com/custom-challenge.png' },
        bottomNavIcons: {},
      },
    })

    expect(merged.defaultLanguage).toBe('en')
    expect(merged.homeAssets.background).toBe('https://cdn.example.com/custom-sky.webp')
    expect(merged.homeAssets.topbarIcons.challenge).toBe(
      'https://cdn.example.com/custom-challenge.png',
    )
    expect(merged.homeAssets.topbarIcons.writing).toBe(
      DEFAULT_SITE_CONFIG_CLIENT.homeAssets.topbarIcons.writing,
    )
    expect(merged.mapAssets.backButton).toBe(DEFAULT_SITE_CONFIG_CLIENT.mapAssets.backButton)
  })

  it('upgrades deleted legacy .png/.jpg placeholder paths returned by BE DB to .webp without overriding custom URLs', () => {
    const merged = mergeSiteConfig({
      authAssets: { mascot: '/clone-assets/bingo-vn.png' },
      mapAssets: {
        checkpointBadge: '/clone-assets/exam/bg-checkpoint.95231678.png',
        backButton: 'https://cdn.example.com/custom.png',
      },
      homeAssets: {
        background: '/clone-assets/media/bg-home.72e8fdd5.jpg',
        topbarIcons: {},
        bottomNavIcons: {},
      },
    })

    expect(merged.authAssets.mascot).toBe(
      '/assets/learning-garden/island/garden_island_diorama.webp',
    )
    expect(merged.mapAssets.checkpointBadge).toBe('/clone-assets/exam/bg-checkpoint.95231678.webp')
    expect(merged.mapAssets.backButton).toBe('https://cdn.example.com/custom.png')
    expect(merged.homeAssets.background).toBe('/clone-assets/media/bg-home.72e8fdd5.webp')
  })

  it('prefers upgraded UI art over uncustomized legacy placeholder, and honors custom admin URL', () => {
    const placeholder = DEFAULT_SITE_CONFIG_CLIENT.homeAssets.background
    const upgraded = '/assets/homepage/background/universe-background.webp'

    expect(resolveSiteAsset(placeholder, placeholder, upgraded)).toBe(upgraded)
    expect(resolveSiteAsset('', placeholder, upgraded)).toBe(upgraded)
    expect(resolveSiteAsset('https://cdn.example.com/tet.jpg', placeholder, upgraded)).toBe(
      'https://cdn.example.com/tet.jpg',
    )
  })

  it('resolves localized mapTexts and variable placeholders', () => {
    const cfg = mergeSiteConfig({
      mapTexts: {
        examLabel: { vi: 'Đề {n}', en: 'Exam {n}' },
      },
    })

    expect(resolveMapText(cfg, 'back', 'en')).toBe('Back')
    expect(resolveMapText(cfg, 'examLabel', 'en', { n: 3 })).toBe('Exam 3')
    expect(resolveMapText(cfg, 'examLabel', 'vi', { n: 2 })).toBe('Đề 2')
  })

  it('returns null from resolveOptionalSiteAsset until admin customizes away from placeholder', () => {
    const placeholder = DEFAULT_SITE_CONFIG_CLIENT.challengeAssets.background ?? ''
    expect(resolveOptionalSiteAsset(placeholder, placeholder)).toBeNull()
    expect(resolveOptionalSiteAsset('', placeholder)).toBeNull()
    expect(resolveOptionalSiteAsset('https://cdn.example.com/arena.webp', placeholder)).toBe(
      'https://cdn.example.com/arena.webp',
    )
  })

  it('merges siteInfo, seo, and contact sections while preserving intentional blank optional fields', () => {
    const merged = mergeSiteConfig({
      siteInfo: {
        siteName: 'Anh Ngữ Sao Mai',
        brandBadge: 'SAO MAI',
        tagline: 'Học vui mỗi ngày',
        aiBrandName: 'Sao Mai AI',
        cmsLabel: 'Sao Mai CMS',
        copyright: '© 2026 Sao Mai',
      },
      seo: {
        defaultTitle: 'Anh Ngữ Sao Mai',
        titleTemplate: '%s | Sao Mai',
        description: 'Mô tả tùy chỉnh',
        keywords: ['cambridge', 'starters'],
        ogImage: 'https://pub-123.r2.dev/og.webp',
      },
      contact: {
        hotline: '0909 111 222',
        zaloUrl: 'https://zalo.me/0909111222',
        email: '',
        facebookUrl: 'https://facebook.com/saomai',
        address: '123 Lê Lợi, Q.1',
        supportHours: '08:00 - 21:00',
      },
    })

    expect(merged.siteInfo.siteName).toBe('Anh Ngữ Sao Mai')
    expect(merged.seo.keywords).toEqual(['cambridge', 'starters'])
    expect(merged.contact.hotline).toBe('0909 111 222')
    expect(merged.contact.email).toBe('')
    expect(merged.globalAssets.mascot).toBe(DEFAULT_SITE_CONFIG_CLIENT.globalAssets.mascot)
  })

  it('sanitizes external URLs, tel links, title templates, and comma-separated keywords safely', () => {
    expect(safeExternalUrl('https://zalo.me/demo')).toBe('https://zalo.me/demo')
    expect(safeExternalUrl('/contact')).toBe('/contact')
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull()
    expect(safeExternalUrl('data:text/html,<script>')).toBeNull()

    expect(toTelHref('(+84) 0909-123-456')).toBe('tel:+840909123456')
    expect(toTelHref('  abc  ')).toBeNull()

    expect(normalizeTitleTemplate('MyBrand', 'Fallback')).toBe('%s | MyBrand')
    expect(normalizeTitleTemplate('%s - MyBrand', 'Fallback')).toBe('%s - MyBrand')
    expect(normalizeTitleTemplate('', 'Fallback')).toBe('%s | Fallback')

    expect(parseKeywordsInput(' cambridge, movers , , cambridge, flyers ')).toEqual([
      'cambridge',
      'movers',
      'flyers',
    ])
  })

  it('merges features, maintenance, announcement, theme and applies dynamic textOverrides safely', () => {
    const merged = mergeSiteConfig({
      features: {
        challenges: false,
        speaking: true,
        writing: true,
        placement: true,
        vocab: true,
        grammar: true,
        allowRegister: false,
      },
      theme: { primaryColor: '#1d4ed8', accentColor: '#10b981' },
      textOverrides: {
        'Topbar.practice': { vi: 'Vào Học Ngay', en: 'Start Now' },
      },
    })

    expect(merged.features.challenges).toBe(false)
    expect(merged.features.allowRegister).toBe(false)
    expect(merged.features.vocab).toBe(true)
    expect(merged.theme.primaryColor).toBe('#1d4ed8')

    expect(sanitizeHexColor('#1d4ed8', '#6534b5')).toBe('#1d4ed8')
    expect(sanitizeHexColor('javascript:red', '#6534b5')).toBe('#6534b5')

    const base = { Topbar: { practice: 'Luyện tập', login: 'Đăng nhập' } }
    const overridden = applySiteTextOverrides(
      base,
      {
        'Topbar.practice': { vi: 'Vào Học Ngay', en: 'Start Now' },
        '__proto__.polluted': { vi: 'evil' },
      },
      'vi',
    )
    expect(overridden.Topbar.practice).toBe('Vào Học Ngay')
    expect(overridden.Topbar.login).toBe('Đăng nhập')
    expect(base.Topbar.practice).toBe('Luyện tập')
  })
})
