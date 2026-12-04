'use client'

import { CheckCircle2, RotateCcw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { SafeHtml } from '@/components/common'
import { getColorName, isColorCode } from '@/lib/exam-color'
import { cn } from '@/lib/utils'
import type { ClientQuestion, SanitizedDetail } from '@/schemas/challenge'

interface ChallengeQuestionCardProps {
  question: ClientQuestion
  index: number
  total: number
  answers: Record<string, string>
  disabled?: boolean
  onChangeDetail: (detailId: string, value: string) => void
}

function isImageAssetUrl(value: string | null | undefined): boolean {
  if (!value) return false
  const trimmed = value.trim()
  if (!trimmed || trimmed.startsWith('<')) return false
  return (
    /^(?:https?:\/\/|\/)[^\s]+\.(?:png|jpe?g|webp|gif|svg)(?:\?.*)?$/i.test(trimmed) ||
    /^\/(?:clone-assets|img|uploads)\//i.test(trimmed)
  )
}

function splitGapfillPrompt(html: string): Array<{ kind: 'text' | 'blank'; value: string }> {
  // Replace paragraph boundaries with spaces so inline blanks stay on flow while preserving inline formatting tags.
  const normalized = html.replace(/<\/?p(?:\s[^>]*)?>/gi, ' ').trim()
  const parts: Array<{ kind: 'text' | 'blank'; value: string }> = []
  const re = /\{\{(\d+)\}\}/g
  let last = 0
  let match: RegExpExecArray | null
  while ((match = re.exec(normalized)) !== null) {
    if (match.index > last) {
      parts.push({ kind: 'text', value: normalized.slice(last, match.index) })
    }
    parts.push({ kind: 'blank', value: match[1] ?? '' })
    last = match.index + match[0].length
  }
  if (last < normalized.length) {
    parts.push({ kind: 'text', value: normalized.slice(last) })
  }
  return parts
}

function resolveGapfillDetail(
  details: SanitizedDetail[],
  blankToken: string,
): SanitizedDetail | undefined {
  const byLabel = details.find((d) => d.label?.trim() === blankToken)
  if (byLabel) return byLabel
  const idx = Number(blankToken) - 1
  if (!Number.isInteger(idx) || idx < 0 || idx >= details.length) return undefined
  return details[idx]
}

function GapfillField({
  detail,
  value,
  disabled,
  ariaLabel,
  placeholder,
  selectPlaceholder,
  className,
  onChange,
}: {
  detail: SanitizedDetail
  value: string
  disabled: boolean
  ariaLabel: string
  placeholder: string
  selectPlaceholder: string
  className: string
  onChange: (value: string) => void
}): React.ReactElement {
  if (detail.options && detail.options.length > 0) {
    return (
      <select
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className={className}
      >
        <option value="">{selectPlaceholder}</option>
        {detail.options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    )
  }

  return (
    <input
      type="text"
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={className}
    />
  )
}

function ColorOrWordLabel({
  text,
  lightText = false,
}: {
  text: string
  lightText?: boolean
}): React.ReactElement {
  const isColor = isColorCode(text)
  const display = isColor ? getColorName(text) : text
  return (
    <span className="inline-flex items-center gap-1.5">
      {isColor && (
        <span
          className={cn(
            'inline-block h-3 w-3 shrink-0 rounded-full border shadow-sm',
            lightText ? 'border-white/40' : 'border-black/15',
          )}
          style={{ backgroundColor: text }}
        />
      )}
      <span className="truncate">{display}</span>
    </span>
  )
}

export function ChallengeQuestionCard({
  question,
  index,
  total,
  answers,
  disabled = false,
  onChangeDetail,
}: ChallengeQuestionCardProps): React.ReactElement {
  const t = useTranslations('Challenges.QuestionCard')
  const [selectedWord, setSelectedWord] = useState<string | null>(null)
  const hasInlineBlanks =
    question.kind === 'gapfill' &&
    Boolean(question.promptHtml && /\{\{\d+\}\}/.test(question.promptHtml))

  const promptIsImage = isImageAssetUrl(question.promptHtml)
  const dragdropSceneImage =
    question.kind === 'dragdrop'
      ? question.imageUrl || (promptIsImage ? question.promptHtml!.trim() : null)
      : null
  const hasSpatialDropZones =
    question.kind === 'dragdrop' &&
    Boolean(dragdropSceneImage) &&
    question.details.length > 0 &&
    question.details.every((d) => Boolean(d.box))

  const kindLabel =
    question.kind === 'multichoice'
      ? t('kindMultichoice')
      : question.kind === 'gapfill'
        ? t('kindGapfill')
        : question.kind === 'matching'
          ? t('kindMatching')
          : t('kindDragdrop')

  const showTopPromptImage =
    question.kind !== 'dragdrop' && promptIsImage && question.promptHtml!.trim() !== question.imageUrl

  return (
    <div className="rounded-[2rem] border-2 border-white/25 bg-white/95 p-5 text-slate-900 shadow-2xl backdrop-blur md:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-black tracking-wide text-white uppercase">
            {t('questionProgress', { current: index + 1, total })}
          </span>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800 uppercase">
            {kindLabel}
          </span>
        </div>
        {Object.values(answers).some((v) => v && v.trim().length > 0) && (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
            {t('answered')}
          </span>
        )}
      </div>

      {question.title && (
        <h2 className="font-heading mb-3 text-lg font-black text-slate-900 md:text-xl">
          {question.title}
        </h2>
      )}

      {question.audioUrl && (
        <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <audio
            controls
            preload="metadata"
            src={question.audioUrl}
            aria-label={t('audioAria')}
            className="w-full"
          />
        </div>
      )}

      {question.imageUrl && !hasSpatialDropZones && (
        <div className="mb-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={question.imageUrl}
            alt={t('sceneAlt')}
            className="mx-auto max-h-64 w-auto rounded-xl object-contain"
          />
        </div>
      )}

      {showTopPromptImage && (
        <div className="mb-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={question.promptHtml!.trim()}
            alt={t('sceneAlt')}
            className="mx-auto max-h-64 w-auto rounded-xl object-contain"
          />
        </div>
      )}

      {question.promptHtml && !hasInlineBlanks && !promptIsImage && (
        <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
          <SafeHtml html={question.promptHtml} />
        </div>
      )}

      {/* MULTICHOICE & MATCHING */}
      {(question.kind === 'multichoice' || question.kind === 'matching') && (
        <div className="space-y-4">
          {question.details.map((detail, dIdx) => {
            const current = answers[detail.id] ?? ''
            const opts = detail.options ?? []
            return (
              <div
                key={detail.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
              >
                {detail.imageUrl && (
                  <div className="mb-3 overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={detail.imageUrl}
                      alt={detail.label || t('itemLabel', { n: dIdx + 1 })}
                      className="mx-auto max-h-48 w-auto rounded-lg object-contain"
                    />
                  </div>
                )}
                <p className="mb-2.5 text-sm font-extrabold text-slate-800">
                  {detail.label || t('itemLabel', { n: dIdx + 1 })}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {opts.map((opt) => {
                    const selected = current === opt
                    const optImg = question.optionImages?.[opt]
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={disabled}
                        onClick={() => onChangeDetail(detail.id, opt)}
                        className={cn(
                          'flex cursor-pointer flex-col gap-2 rounded-xl border-2 px-3.5 py-2.5 text-left text-sm font-bold transition-all disabled:cursor-not-allowed disabled:opacity-60',
                          selected
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-md'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/50',
                        )}
                      >
                        {optImg && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={optImg}
                            alt={t('optionAlt', { option: opt })}
                            className="h-24 w-full rounded-lg bg-white/90 object-contain p-1"
                          />
                        )}
                        <span>{opt}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* GAPFILL */}
      {question.kind === 'gapfill' && (
        <div className="space-y-3">
          {(question.wordBox?.length ?? 0) > 0 && (
            <div className="flex flex-wrap gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3">
              {question.wordBox!.map((wb, wIdx) => (
                <span
                  key={`${wb.label}-${wIdx}`}
                  className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-extrabold text-indigo-900"
                >
                  {wb.label}
                </span>
              ))}
            </div>
          )}

          {hasInlineBlanks && question.promptHtml ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-base leading-loose font-medium text-slate-800">
              {splitGapfillPrompt(question.promptHtml).map((seg, sIdx) => {
                if (seg.kind === 'text') {
                  return <SafeHtml key={sIdx} as="span" html={seg.value} />
                }
                const detail = resolveGapfillDetail(question.details, seg.value)
                if (!detail) return null
                return (
                  <GapfillField
                    key={`${detail.id}-${sIdx}`}
                    detail={detail}
                    value={answers[detail.id] ?? ''}
                    disabled={disabled}
                    ariaLabel={t('blankLabel', { n: seg.value })}
                    placeholder={t('blankShort', { n: seg.value })}
                    selectPlaceholder={t('selectPlaceholder')}
                    onChange={(val) => onChangeDetail(detail.id, val)}
                    className="mx-1.5 inline-block w-32 rounded-lg border-2 border-indigo-300 bg-white px-2.5 py-1 text-center text-sm font-black text-indigo-900 outline-none focus:border-indigo-600 disabled:opacity-60"
                  />
                )
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {question.details.map((detail, dIdx) => (
                <label
                  key={detail.id}
                  className="flex flex-col gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5"
                >
                  <span className="text-xs font-extrabold tracking-wide text-slate-600 uppercase">
                    {t('blankLabel', { n: detail.label ?? dIdx + 1 })}
                  </span>
                  <GapfillField
                    detail={detail}
                    value={answers[detail.id] ?? ''}
                    disabled={disabled}
                    ariaLabel={t('blankLabel', { n: detail.label ?? dIdx + 1 })}
                    placeholder={t('answerPlaceholder')}
                    selectPlaceholder={t('selectPlaceholder')}
                    onChange={(val) => onChangeDetail(detail.id, val)}
                    className="rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-indigo-600 disabled:opacity-60"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DRAGDROP (Click word -> click slot, spatial scene when box coordinates exist) */}
      {question.kind === 'dragdrop' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
            <p className="mb-2 text-xs font-extrabold tracking-wide text-amber-800 uppercase">
              {t('wordBankHint')}
            </p>
            <div className="flex flex-wrap gap-2">
              {(question.wordBox ?? []).map((item, wIdx) => {
                const chosen = selectedWord === item.label
                const usedInSlot = Object.values(answers).includes(item.label)
                return (
                  <button
                    key={`${item.label}-${wIdx}`}
                    type="button"
                    disabled={disabled || (usedInSlot && !chosen)}
                    onClick={() => setSelectedWord(chosen ? null : item.label)}
                    className={cn(
                      'cursor-pointer rounded-xl border-2 px-3 py-1.5 text-sm font-black transition-all disabled:cursor-not-allowed',
                      chosen
                        ? 'scale-105 border-indigo-600 bg-indigo-600 text-white shadow'
                        : usedInSlot
                          ? 'border-emerald-300 bg-emerald-100 text-emerald-800 opacity-55'
                          : 'border-amber-300 bg-white text-slate-900 hover:border-indigo-400',
                    )}
                  >
                    <ColorOrWordLabel text={item.label} lightText={chosen} />
                  </button>
                )
              })}
            </div>
          </div>

          {hasSpatialDropZones && dragdropSceneImage ? (
            <div className="relative mx-auto aspect-[1.33] w-full max-w-[640px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-inner">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={dragdropSceneImage}
                alt={t('sceneAlt')}
                draggable={false}
                className="h-full w-full object-contain select-none"
              />
              {question.details.map((detail, dIdx) => {
                const current = answers[detail.id] ?? ''
                return (
                  <button
                    key={detail.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      if (selectedWord) {
                        onChangeDetail(detail.id, selectedWord)
                        setSelectedWord(null)
                      } else if (current) {
                        onChangeDetail(detail.id, '')
                      }
                    }}
                    aria-label={t('slotLabel', { n: dIdx + 1 })}
                    style={{
                      position: 'absolute',
                      left: detail.box?.left,
                      top: detail.box?.top,
                      width: detail.box?.width,
                      height: detail.box?.height,
                    }}
                    className={cn(
                      'flex cursor-pointer items-center justify-center rounded-xl border-2 border-dashed px-1.5 text-xs font-black transition-all disabled:cursor-not-allowed',
                      current
                        ? 'border-indigo-700 bg-indigo-600/95 text-white shadow-md'
                        : selectedWord
                          ? 'border-amber-400 bg-amber-100/75 text-amber-900'
                          : 'border-slate-500/80 bg-white/55 text-slate-700 hover:bg-white/80',
                    )}
                  >
                    {current ? (
                      <ColorOrWordLabel text={current} lightText />
                    ) : (
                      <span>{selectedWord ? t('placeWord', { word: selectedWord }) : dIdx + 1}</span>
                    )}
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {question.details.map((detail, dIdx) => {
                const current = answers[detail.id] ?? ''
                return (
                  <div
                    key={detail.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 p-3"
                  >
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (selectedWord) {
                          onChangeDetail(detail.id, selectedWord)
                          setSelectedWord(null)
                        } else if (current) {
                          onChangeDetail(detail.id, '')
                        }
                      }}
                      className="flex flex-1 cursor-pointer items-center justify-between text-left"
                    >
                      <span className="text-xs font-extrabold text-slate-600">
                        {t('slotLabel', { n: dIdx + 1 })}
                      </span>
                      <span
                        className={cn(
                          'rounded-lg px-2.5 py-1 text-sm font-black',
                          current ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400',
                        )}
                      >
                        {current ? (
                          <ColorOrWordLabel text={current} lightText />
                        ) : selectedWord ? (
                          t('placeWord', { word: selectedWord })
                        ) : (
                          t('emptySlot')
                        )}
                      </span>
                    </button>
                    {current && !disabled && (
                      <button
                        type="button"
                        onClick={() => onChangeDetail(detail.id, '')}
                        aria-label={t('clearSlotAria', { n: dIdx + 1 })}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-rose-600"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
