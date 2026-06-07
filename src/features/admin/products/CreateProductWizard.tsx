import { useState, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, ChevronLeft, ChevronRight, Check, Edit2 } from 'lucide-react'
import { useCreateProduct, useCreatePrice } from './useProducts'
import type { I18nField } from '@/api/admin/products'

// ---------- helpers ----------

const HEBREW_TO_LATIN: Record<string, string> = {
  'א': 'a', 'ב': 'b', 'ג': 'g', 'ד': 'd', 'ה': 'h', 'ו': 'v',
  'ז': 'z', 'ח': 'ch', 'ט': 't', 'י': 'y', 'כ': 'k', 'ך': 'k',
  'ל': 'l', 'מ': 'm', 'ם': 'm', 'נ': 'n', 'ן': 'n', 'ס': 's',
  'ע': 'a', 'פ': 'p', 'ף': 'f', 'צ': 'tz', 'ץ': 'tz', 'ק': 'k',
  'ר': 'r', 'ש': 'sh', 'ת': 't',
}

function generateSlug(heTitle: string): string {
  const raw = heTitle
    .split('')
    .map((ch) => HEBREW_TO_LATIN[ch] ?? (/[a-zA-Z0-9]/.test(ch) ? ch.toLowerCase() : ' '))
    .join('')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return raw || 'product'
}

function ilsToUsdCents(ilsCents: number): number {
  return Math.round(ilsCents * 0.28)
}

// ---------- types ----------

interface WizardState {
  titleHe: string
  titleEn: string
  slug: string
  slugEdited: boolean
  showEnglish: boolean
  descHe: string
  descEn: string
  showDescEn: boolean
  ilsCents: number | ''
  usdCents: number | ''   // '' = auto from ILS; user can override
}

const INITIAL_STATE: WizardState = {
  titleHe: '',
  titleEn: '',
  slug: '',
  slugEdited: false,
  showEnglish: false,
  descHe: '',
  descEn: '',
  showDescEn: false,
  ilsCents: '',
  usdCents: '',
}

const STEP_LABELS = ['שם המוצר', 'תיאור', 'מחיר', 'סיכום'] as const
type StepLabel = (typeof STEP_LABELS)[number]

// ---------- Step 1: Identity ----------

interface Step1Props {
  state: WizardState
  onTitleChange: (v: string) => void
  onSlugChange: (v: string) => void
  onToggleEnglish: () => void
  onEnChange: (v: string) => void
  onNext: () => void
  canProceed: boolean
}

function Step1Identity({
  state,
  onTitleChange,
  onSlugChange,
  onToggleEnglish,
  onEnChange,
  onNext,
  canProceed,
}: Step1Props): JSX.Element {
  const [editingSlug, setEditingSlug] = useState(false)

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          שם המוצר <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          autoFocus
          dir="rtl"
          value={state.titleHe}
          onChange={(e) => onTitleChange(e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-base"
          placeholder="לדוגמה: אבחון אישיות מתקדם"
        />
      </div>

      {state.titleHe.length > 0 && (
        <div className="bg-gray-50 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs text-gray-500 block mb-0.5">מזהה URL</span>
            {editingSlug ? (
              <input
                type="text"
                dir="ltr"
                value={state.slug}
                onChange={(e) =>
                  onSlugChange(
                    e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-'),
                  )
                }
                className="text-sm font-mono bg-white border border-gray-300 rounded px-2 py-1 w-48 focus:ring-2 focus:ring-indigo-500"
              />
            ) : (
              <span className="text-sm font-mono text-indigo-700 truncate block">{state.slug}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setEditingSlug((p) => !p)}
            className="text-xs text-gray-500 hover:text-indigo-600 flex items-center gap-1 shrink-0"
          >
            <Edit2 className="w-3 h-3" />
            {editingSlug ? 'נעל' : 'ערוך'}
          </button>
        </div>
      )}

      {!state.showEnglish ? (
        <button type="button" onClick={onToggleEnglish} className="text-sm text-indigo-600 hover:underline">
          + הוסף שם באנגלית
        </button>
      ) : (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            שם באנגלית <span className="text-gray-400 font-normal">(אופציונלי)</span>
          </label>
          <input
            type="text"
            dir="ltr"
            value={state.titleEn}
            onChange={(e) => onEnChange(e.target.value)}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            placeholder="Advanced Personality Assessment"
          />
        </div>
      )}

      <div className="flex justify-end pt-2">
        <button
          disabled={!canProceed}
          onClick={onNext}
          className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg hover:bg-indigo-700 disabled:opacity-40 flex items-center gap-2"
        >
          הבא
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

// ---------- Step 2: Description ----------

interface Step2Props {
  descHe: string
  descEn: string
  showDescEn: boolean
  onDescHeChange: (v: string) => void
  onDescEnChange: (v: string) => void
  onToggleDescEn: () => void
  onBack: () => void
  onNext: () => void
  onSkip: () => void
}

function Step2Description({
  descHe,
  descEn,
  showDescEn,
  onDescHeChange,
  onDescEnChange,
  onToggleDescEn,
  onBack,
  onNext,
  onSkip,
}: Step2Props): JSX.Element {
  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">תיאור קצר שיוצג ללקוח. ניתן לדלג ולהוסיף לאחר מכן.</p>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">תיאור המוצר (עברית)</label>
        <textarea
          autoFocus
          dir="rtl"
          rows={4}
          value={descHe}
          onChange={(e) => onDescHeChange(e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
          placeholder="תיאור קצר של המוצר..."
        />
      </div>

      {!showDescEn ? (
        <button type="button" onClick={onToggleDescEn} className="text-sm text-indigo-600 hover:underline">
          + הוסף תיאור באנגלית
        </button>
      ) : (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Description (English) <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <textarea
            dir="ltr"
            rows={4}
            value={descEn}
            onChange={(e) => onDescEnChange(e.target.value)}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
            placeholder="Short product description..."
          />
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <button
          onClick={onBack}
          className="text-gray-500 px-4 py-2 rounded-lg hover:bg-gray-100 flex items-center gap-2"
        >
          <ChevronRight className="w-4 h-4" />
          חזרה
        </button>
        <div className="flex gap-2">
          <button onClick={onSkip} className="text-gray-500 px-4 py-2 rounded-lg hover:bg-gray-100 text-sm">
            דלג לעת עתה
          </button>
          <button
            onClick={onNext}
            className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg hover:bg-indigo-700 flex items-center gap-2"
          >
            הבא
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------- Step 3: Price ----------

interface Step3Props {
  ilsCents: number | ''
  usdCents: number | ''
  onIlsChange: (v: number | '') => void
  onUsdChange: (v: number | '') => void
  onBack: () => void
  onNext: () => void
  onSkip: () => void
}

function Step3Price({ ilsCents, usdCents, onIlsChange, onUsdChange, onBack, onNext, onSkip }: Step3Props): JSX.Element {
  const autoUsd = ilsCents !== '' && ilsCents > 0 ? ilsToUsdCents(ilsCents) : null
  const usdPlaceholder = autoUsd != null ? `≈ $${(autoUsd / 100).toFixed(2)} (אוטומטי)` : '0.00'

  const handleIlsChange = (raw: string): void => {
    if (raw === '') { onIlsChange(''); return }
    const parsed = parseFloat(raw)
    onIlsChange(isNaN(parsed) ? '' : Math.round(parsed * 100))
  }

  const handleUsdChange = (raw: string): void => {
    if (raw === '') { onUsdChange(''); return }
    const parsed = parseFloat(raw)
    onUsdChange(isNaN(parsed) ? '' : Math.round(parsed * 100))
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">הגדר מחיר — ניתן לדלג ולהגדיר לאחר יצירת המוצר.</p>

      <div className="grid grid-cols-2 gap-4">
        {/* ILS */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">מחיר ₪ (שקלים)</label>
          <div className="relative">
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-base font-semibold select-none">₪</span>
            <input
              type="number"
              min={0}
              step={0.01}
              value={ilsCents !== '' ? ilsCents / 100 : ''}
              onChange={(e) => handleIlsChange(e.target.value)}
              className="w-full pr-9 pl-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-lg font-semibold"
              placeholder="0.00"
              autoFocus
            />
          </div>
        </div>

        {/* USD */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            מחיר $ (דולרים)
            {autoUsd != null && usdCents === '' && (
              <span className="text-xs text-gray-400 font-normal ms-1">— אוטומטי</span>
            )}
          </label>
          <div className="relative">
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-base font-semibold select-none">$</span>
            <input
              type="number"
              min={0}
              step={0.01}
              value={usdCents !== '' ? usdCents / 100 : ''}
              onChange={(e) => handleUsdChange(e.target.value)}
              className="w-full pr-9 pl-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-lg font-semibold placeholder:text-gray-300 placeholder:font-normal placeholder:text-base"
              placeholder={usdPlaceholder}
            />
          </div>
          {usdCents === '' && autoUsd != null && (
            <p className="text-xs text-gray-400 mt-1">ריק = יחושב אוטומטית לפי ₪</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          onClick={onBack}
          className="text-gray-500 px-4 py-2 rounded-lg hover:bg-gray-100 flex items-center gap-2"
        >
          <ChevronRight className="w-4 h-4" />
          חזרה
        </button>
        <div className="flex gap-2">
          <button onClick={onSkip} className="text-gray-500 px-4 py-2 rounded-lg hover:bg-gray-100 text-sm">
            דלג לעת עתה
          </button>
          <button
            onClick={onNext}
            className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg hover:bg-indigo-700 flex items-center gap-2"
          >
            הבא
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------- Step 4: Summary ----------

function SummaryRow({ label, value, mono }: { label: string; value: string; mono?: boolean }): JSX.Element {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-sm text-gray-500 shrink-0">{label}</span>
      <span className={`text-sm font-medium text-gray-900 text-left break-all ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  )
}

interface Step4Props {
  state: WizardState
  error: string | null
  isPending: boolean
  onBack: () => void
  onCreate: () => void
}

function Step4Summary({ state, error, isPending, onBack, onCreate }: Step4Props): JSX.Element {
  const autoUsd = state.ilsCents !== '' && state.ilsCents > 0 ? ilsToUsdCents(state.ilsCents) : null
  const displayedUsd = state.usdCents !== '' ? state.usdCents : autoUsd

  let priceLabel = 'לא הוגדר — יוגדר לאחר מכן'
  if (state.ilsCents !== '' && state.ilsCents > 0) {
    priceLabel = `₪${(state.ilsCents / 100).toFixed(2)}`
    if (displayedUsd != null) {
      priceLabel += ` / $${(displayedUsd / 100).toFixed(2)}`
      if (state.usdCents === '') priceLabel += ' (אוטומטי)'
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-indigo-50 rounded-xl p-4 space-y-3">
        <h3 className="font-semibold text-indigo-900 text-sm mb-1">סיכום המוצר שייווצר</h3>
        <SummaryRow label="שם" value={state.titleHe} />
        {state.titleEn && <SummaryRow label="שם באנגלית" value={state.titleEn} />}
        <SummaryRow label="מזהה URL" value={state.slug} mono />
        {state.descHe && <SummaryRow label="תיאור" value={state.descHe.slice(0, 80) + (state.descHe.length > 80 ? '...' : '')} />}
        <SummaryRow label="מחיר" value={priceLabel} />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="flex items-center justify-between pt-2">
        <button
          onClick={onBack}
          className="text-gray-500 px-4 py-2 rounded-lg hover:bg-gray-100 flex items-center gap-2"
        >
          <ChevronRight className="w-4 h-4" />
          חזרה
        </button>
        <button
          disabled={isPending}
          onClick={onCreate}
          className="bg-indigo-600 text-white px-8 py-2.5 rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
        >
          {isPending ? 'יוצר...' : 'צור מוצר'}
          <Check className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

// ---------- main component ----------

export interface CreateProductWizardProps {
  isOpen: boolean
  onClose: () => void
}

export function CreateProductWizard({ isOpen, onClose }: CreateProductWizardProps): JSX.Element | null {
  const navigate = useNavigate()
  const createProduct = useCreateProduct()
  const createPrice = useCreatePrice()

  const [step, setStep] = useState(1)
  const [state, setState] = useState<WizardState>(INITIAL_STATE)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      setStep(1)
      setState(INITIAL_STATE)
      setSubmitError(null)
    }
  }, [isOpen])

  const handleTitleChange = useCallback((titleHe: string) => {
    setState((prev) => ({
      ...prev,
      titleHe,
      slug: prev.slugEdited ? prev.slug : generateSlug(titleHe),
    }))
  }, [])

  const handleSlugChange = useCallback((slug: string) => {
    setState((prev) => ({ ...prev, slug, slugEdited: true }))
  }, [])

  const handleCreate = async (): Promise<void> => {
    try {
      setSubmitError(null)
      const titlePayload: I18nField = { he: state.titleHe, en: state.titleEn || state.titleHe }
      const descPayload: I18nField | undefined =
        state.descHe || state.descEn ? { he: state.descHe, en: state.descEn || state.descHe } : undefined

      const product = await createProduct.mutateAsync({
        slug: state.slug,
        title: titlePayload,
        description: descPayload,
        is_active: true,
      })

      if (state.ilsCents !== '' && state.ilsCents > 0) {
        const usdToSend = state.usdCents !== '' ? state.usdCents : undefined
        await createPrice.mutateAsync({
          productId: product.id,
          data: { ils_cents: state.ilsCents, usd_cents: usdToSend, is_active: true },
        })
      }

      onClose()
      navigate(`/admin/products/${product.id}`)
    } catch {
      setSubmitError('שגיאה ביצירת המוצר. ייתכן שהמזהה כבר קיים.')
    }
  }

  if (!isOpen) return null

  const canProceed1 = state.titleHe.trim().length >= 2 && state.slug.length >= 1
  const isPending = createProduct.isPending || createPrice.isPending
  const totalSteps = STEP_LABELS.length

  const skipPrice = (): void => {
    setState((p) => ({ ...p, ilsCents: '', usdCents: '' }))
    setStep(4)
  }

  const skipDesc = (): void => {
    setState((p) => ({ ...p, descHe: '', descEn: '' }))
    setStep(3)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-3">
          <h2 className="text-xl font-bold text-gray-900">מוצר חדש</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step indicator */}
        <div className="px-6 pb-5">
          <div className="flex items-center">
            {STEP_LABELS.map((_: StepLabel, i: number) => {
              const s = i + 1
              const done = s < step
              const active = s === step
              return (
                <div key={s} className="flex items-center flex-1 last:flex-none">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-colors ${
                      done
                        ? 'bg-indigo-600 text-white'
                        : active
                          ? 'bg-indigo-600 text-white ring-4 ring-indigo-100'
                          : 'bg-gray-200 text-gray-400'
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" /> : s}
                  </div>
                  {s < totalSteps && (
                    <div className={`flex-1 mx-1 h-0.5 ${done ? 'bg-indigo-600' : 'bg-gray-200'}`} />
                  )}
                </div>
              )
            })}
          </div>
          <p className="mt-2 text-sm font-medium text-indigo-700">{STEP_LABELS[step - 1]}</p>
        </div>

        {/* Step content */}
        <div className="px-6 pb-6">
          {step === 1 && (
            <Step1Identity
              state={state}
              onTitleChange={handleTitleChange}
              onSlugChange={handleSlugChange}
              onToggleEnglish={() => setState((p) => ({ ...p, showEnglish: !p.showEnglish }))}
              onEnChange={(en) => setState((p) => ({ ...p, titleEn: en }))}
              onNext={() => setStep(2)}
              canProceed={canProceed1}
            />
          )}
          {step === 2 && (
            <Step2Description
              descHe={state.descHe}
              descEn={state.descEn}
              showDescEn={state.showDescEn}
              onDescHeChange={(v) => setState((p) => ({ ...p, descHe: v }))}
              onDescEnChange={(v) => setState((p) => ({ ...p, descEn: v }))}
              onToggleDescEn={() => setState((p) => ({ ...p, showDescEn: !p.showDescEn }))}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
              onSkip={skipDesc}
            />
          )}
          {step === 3 && (
            <Step3Price
              ilsCents={state.ilsCents}
              usdCents={state.usdCents}
              onIlsChange={(v) => setState((p) => ({ ...p, ilsCents: v }))}
              onUsdChange={(v) => setState((p) => ({ ...p, usdCents: v }))}
              onBack={() => setStep(2)}
              onNext={() => setStep(4)}
              onSkip={skipPrice}
            />
          )}
          {step === 4 && (
            <Step4Summary
              state={state}
              error={submitError}
              isPending={isPending}
              onBack={() => setStep(3)}
              onCreate={handleCreate}
            />
          )}
        </div>
      </div>
    </div>
  )
}
