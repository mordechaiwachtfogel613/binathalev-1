import { useState, useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import {
  ArrowRight,
  Plus,
  CheckCircle,
  XCircle,
  Eye,
  Trash2,
  MessageSquare,
  Pencil,
  X,
} from 'lucide-react'
import {
  useProduct,
  useUpdateProduct,
  useCreatePrice,
  useUpdatePrice,
  useCreateConfig,
  useUpdateConfig,
  useCreatePromptChain,
  useUpdateAllPromptSteps,
  useDeletePromptChain,
} from '@/features/admin/products/useProducts'
import { useAllCategories } from '@/features/admin/categories/useCategories'
import { PromptChainEditor } from '@/features/admin/products/PromptChainEditor'
import { getPromptChain, downloadDiagnosisContentTemplate, downloadDiagnosisContentTemplateGold } from '@/api/admin/products'
import type {
  ProductDetail,
  ProductAnalysisConfig,
  ProductEmailAttachment,
  PromptChainVersionList,
  VideoSlotConfig,
  GeminiGenerationConfig,
  I18nField,
  BookPodConfig,
  BookLayoutConfig,
} from '@/api/admin/products'
import {
  uploadEmailAttachment,
  removeEmailAttachment,
  initiateCoverPdfUpload,
} from '@/api/admin/products'
import {
  BookPodConfigSection,
  BookLayoutConfigSection,
} from './components/BookConfigSections'
import { uploadToS3, completeUpload } from '@/api/media'

// ---------- constants ----------

const KNOWN_MODELS: Record<string, string> = {
  'gemini-3-flash-preview': 'Gemini 3 Flash (מהיר, חדש)',
  'gemini-3-pro-preview': 'Gemini 3 Pro (חכם, חדש)',
  'gemini-2.5-flash': 'Gemini 2.5 Flash',
  'gemini-2.5-pro': 'Gemini 2.5 Pro',
  'gpt-4o': 'GPT-4o',
  'gpt-4-turbo': 'GPT-4 Turbo',
}

const MODEL_OPTIONS = Object.entries(KNOWN_MODELS)

type TabId = 'info' | 'prices' | 'config' | 'prompts'
const TABS: { id: TabId; label: string }[] = [
  { id: 'info', label: 'פרטי מוצר' },
  { id: 'prices', label: 'מחירים' },
  { id: 'config', label: 'הגדרות ניתוח' },
  { id: 'prompts', label: 'שרשראות Prompt' },
]

// ---------- Tab: Basic Info ----------

interface BasicInfoTabProps {
  product: ProductDetail
  productId: string
}

function BasicInfoTab({ product, productId }: BasicInfoTabProps): JSX.Element {
  const updateMutation = useUpdateProduct()
  const { data: allCategories } = useAllCategories()

  const [form, setForm] = useState({
    titleHe: product.title?.he ?? '',
    titleEn: product.title?.en ?? '',
    descHe: product.description?.he ?? '',
    descEn: product.description?.en ?? '',
    is_active: product.is_active,
    sort_order: product.sort_order,
    category_ids: product.categories?.map((c) => c.id) ?? [],
  })
  const [showEnglish, setShowEnglish] = useState(
    !!(product.title?.en || product.description?.en),
  )
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setForm({
      titleHe: product.title?.he ?? '',
      titleEn: product.title?.en ?? '',
      descHe: product.description?.he ?? '',
      descEn: product.description?.en ?? '',
      is_active: product.is_active,
      sort_order: product.sort_order,
      category_ids: product.categories?.map((c) => c.id) ?? [],
    })
    setShowEnglish(!!(product.title?.en || product.description?.en))
  }, [product])

  const handleSave = async (): Promise<void> => {
    const title: I18nField = { he: form.titleHe, en: form.titleEn || form.titleHe }
    const description: I18nField | undefined =
      form.descHe || form.descEn ? { he: form.descHe, en: form.descEn } : undefined
    await updateMutation.mutateAsync({
      productId,
      data: { title, description, is_active: form.is_active, sort_order: form.sort_order, category_ids: form.category_ids },
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const toggleCategory = (id: string): void => {
    setForm((prev) => ({
      ...prev,
      category_ids: prev.category_ids.includes(id)
        ? prev.category_ids.filter((cid) => cid !== id)
        : [...prev.category_ids, id],
    }))
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">שם המוצר (עברית)</label>
          <input
            type="text"
            dir="rtl"
            value={form.titleHe}
            onChange={(e) => setForm((p) => ({ ...p, titleHe: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">תיאור (עברית)</label>
          <textarea
            dir="rtl"
            rows={3}
            value={form.descHe}
            onChange={(e) => setForm((p) => ({ ...p, descHe: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            placeholder="תיאור קצר של המוצר..."
          />
        </div>
      </div>

      {!showEnglish ? (
        <button
          type="button"
          onClick={() => setShowEnglish(true)}
          className="text-sm text-indigo-600 hover:underline"
        >
          + הוסף תרגום לאנגלית
        </button>
      ) : (
        <div className="border border-dashed border-indigo-200 rounded-lg p-4 space-y-3 bg-indigo-50/30">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-indigo-700 uppercase tracking-wide">English</span>
            <button
              type="button"
              onClick={() => setShowEnglish(false)}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              הסתר
            </button>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Name (English)</label>
            <input
              type="text"
              dir="ltr"
              value={form.titleEn}
              onChange={(e) => setForm((p) => ({ ...p, titleEn: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              placeholder="Advanced Personality Assessment"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description (English)</label>
            <textarea
              dir="ltr"
              rows={3}
              value={form.descEn}
              onChange={(e) => setForm((p) => ({ ...p, descEn: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              placeholder="Short product description..."
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">סדר תצוגה</label>
          <input
            type="number"
            value={form.sort_order}
            onChange={(e) => setForm((p) => ({ ...p, sort_order: parseInt(e.target.value) || 0 }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="flex items-end pb-1">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
            />
            <span className="text-sm font-medium text-gray-700">מוצר פעיל</span>
          </label>
        </div>
      </div>

      {allCategories && allCategories.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">קטגוריות</label>
          <div className="flex flex-wrap gap-2">
            {allCategories.map((cat) => {
              const selected = form.category_ids.includes(cat.id)
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    selected
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-indigo-400'
                  }`}
                >
                  {cat.name?.he ?? cat.name}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 pt-2 border-t">
        <button
          disabled={updateMutation.isPending}
          onClick={handleSave}
          className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          {updateMutation.isPending ? 'שומר...' : 'שמור שינויים'}
        </button>
        {saved && <span className="text-sm text-green-600 flex items-center gap-1"><CheckCircle className="w-4 h-4" />נשמר בהצלחה</span>}
        {updateMutation.isError && <span className="text-sm text-red-600">שגיאה בשמירה</span>}
      </div>
    </div>
  )
}

// ---------- Tab: Prices ----------

interface PricesTabProps {
  product: ProductDetail
  productId: string
}

function PricesTab({ product, productId }: PricesTabProps): JSX.Element {
  const createPriceMutation = useCreatePrice()
  const updatePriceMutation = useUpdatePrice()

  const [showForm, setShowForm] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [ilsCents, setIlsCents] = useState<number | ''>('')
  const [usdCents, setUsdCents] = useState<number | ''>('')

  const activePrice = product.all_prices.find((p) => p.is_active)
  const ilsAmount = activePrice?.prices?.ILS ?? (activePrice?.currency === 'ILS' ? activePrice?.amount_cents : null)
  const usdAmount = activePrice?.prices?.USD ?? null
  const autoUSD = ilsAmount ? Math.ceil((ilsAmount * 0.28) / 100) * 100 : null

  const handleAdd = async (): Promise<void> => {
    if (ilsCents === '' || ilsCents <= 0) return
    await createPriceMutation.mutateAsync({
      productId,
      data: {
        ils_cents: ilsCents,
        usd_cents: usdCents !== '' ? usdCents : undefined,
        is_active: true,
      },
    })
    setShowForm(false)
    setIlsCents('')
    setUsdCents('')
  }

  const handleToggle = async (priceId: string, isActive: boolean): Promise<void> => {
    await updatePriceMutation.mutateAsync({ productId, priceId, data: { is_active: !isActive } })
  }

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className={`rounded-lg border p-4 ${ilsAmount != null ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-dashed border-gray-300'}`}>
          <div className="text-xs text-gray-500 mb-1">שקלים (ILS)</div>
          {ilsAmount != null ? (
            <div className="text-2xl font-bold text-green-700">₪{(ilsAmount / 100).toFixed(2)}</div>
          ) : (
            <div className="text-gray-400 text-sm italic">לא מוגדר</div>
          )}
        </div>
        <div className={`rounded-lg border p-4 ${usdAmount != null ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-dashed border-yellow-200'}`}>
          <div className="text-xs text-gray-500 mb-1">דולרים (USD)</div>
          {usdAmount != null ? (
            <div className="text-2xl font-bold text-green-700">${(usdAmount / 100).toFixed(2)}</div>
          ) : autoUSD ? (
            <div className="text-sm text-yellow-700">≈ ${(autoUSD / 100).toFixed(0)} <span className="text-xs text-gray-400">(המרה אוטומטית)</span></div>
          ) : (
            <div className="text-gray-400 text-sm italic">לא מוגדר</div>
          )}
        </div>
      </div>

      {/* Add form */}
      <button
        onClick={() => setShowForm((v) => !v)}
        className="flex items-center gap-1.5 text-sm bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700"
      >
        <Plus className="w-4 h-4" />
        הוסף מחיר חדש
      </button>

      {showForm && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">מחיר ₪ (אגורות) *</label>
              <input
                type="number"
                min={0}
                value={ilsCents}
                onChange={(e) => setIlsCents(e.target.value === '' ? '' : parseInt(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg"
                placeholder="9900"
              />
              {ilsCents !== '' && ilsCents > 0 && (
                <p className="text-xs text-gray-500 mt-0.5">₪{(ilsCents / 100).toFixed(2)}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">מחיר $ (סנטים)</label>
              <input
                type="number"
                min={0}
                value={usdCents}
                onChange={(e) => setUsdCents(e.target.value === '' ? '' : parseInt(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg"
                placeholder="2900"
              />
              {usdCents !== '' && usdCents > 0 && (
                <p className="text-xs text-gray-500 mt-0.5">${(usdCents / 100).toFixed(2)}</p>
              )}
              {usdCents === '' && ilsCents !== '' && ilsCents > 0 && (
                <p className="text-xs text-yellow-600 mt-0.5">
                  ריק = המרה אוטומטית ≈ ${(Math.ceil((ilsCents * 0.28) / 100)).toFixed(0)}
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAdd}
              disabled={createPriceMutation.isPending || ilsCents === '' || ilsCents <= 0}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              הוסף
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300">
              ביטול
            </button>
          </div>
        </div>
      )}

      {/* History toggle */}
      <button
        onClick={() => setShowHistory((v) => !v)}
        className="text-xs text-gray-500 hover:text-indigo-600 underline"
      >
        {showHistory ? 'הסתר היסטוריה' : 'הצג היסטוריית מחירים'}
      </button>

      {showHistory && (
        <div className="space-y-2">
          {product.all_prices.map((price) => (
            <div
              key={price.id}
              className={`flex items-center justify-between p-3 rounded-lg border ${
                price.is_active ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div className="flex items-center gap-3">
                {price.is_active ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-gray-400" />
                )}
                <div>
                  <div className="font-medium flex gap-3">
                    <span>₪{((price.prices?.ILS ?? price.amount_cents) / 100).toFixed(2)}</span>
                    {price.prices?.USD != null ? (
                      <span className="text-indigo-600">${(price.prices.USD / 100).toFixed(2)}</span>
                    ) : (
                      <span className="text-gray-400 text-xs self-center">(USD המרה אוטומטית)</span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500">{new Date(price.created_at).toLocaleDateString('he-IL')}</div>
                </div>
              </div>
              <button
                onClick={() => handleToggle(price.id, price.is_active)}
                disabled={updatePriceMutation.isPending}
                className={`text-sm px-3 py-1 rounded-lg ${
                  price.is_active
                    ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                } disabled:opacity-50`}
              >
                {price.is_active ? 'השבת' : 'הפעל'}
              </button>
            </div>
          ))}
          {product.all_prices.length === 0 && (
            <p className="text-sm text-gray-500 text-center py-4">אין מחירים. הוסף מחיר ראשון.</p>
          )}
        </div>
      )}
    </div>
  )
}

// ---------- Tab: Analysis Config ----------

interface LlmConfigSectionProps {
  title: string
  config: GeminiGenerationConfig
  onChange: (updated: GeminiGenerationConfig) => void
}

function LlmConfigSection({ title, config, onChange }: LlmConfigSectionProps): JSX.Element {
  const [expanded, setExpanded] = useState(false)
  const set = (key: keyof GeminiGenerationConfig, value: GeminiGenerationConfig[keyof GeminiGenerationConfig]): void =>
    onChange({ ...config, [key]: value })
  const nullOrFloat = (v: string): number | null => (v === '' ? null : parseFloat(v))
  const nullOrInt = (v: string): number | null => (v === '' ? null : parseInt(v))

  return (
    <div className="border-t pt-3">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center justify-between w-full text-sm font-medium text-gray-700 hover:text-indigo-600"
      >
        <span>{title}</span>
        <span className="text-xs text-gray-400">{expanded ? '▲ הסתר' : '▼ הרחב'}</span>
      </button>
      {expanded && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {/* temperature */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">temperature (0–2)</label>
            <input
              type="number"
              dir="ltr"
              min={0}
              max={2}
              step={0.05}
              value={config.temperature}
              onChange={(e) => set('temperature', parseFloat(e.target.value) || 0)}
              className="w-full px-2 py-1.5 border rounded-lg text-sm"
            />
          </div>
          {/* max_output_tokens */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">max_output_tokens</label>
            <input
              type="number"
              dir="ltr"
              min={1}
              max={65536}
              step={256}
              value={config.max_output_tokens}
              onChange={(e) => set('max_output_tokens', parseInt(e.target.value) || 1)}
              className="w-full px-2 py-1.5 border rounded-lg text-sm"
            />
          </div>
          {/* top_p */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">top_p (0–1, ריק = ברירת מחדל)</label>
            <input
              type="number"
              dir="ltr"
              min={0}
              max={1}
              step={0.01}
              value={config.top_p ?? ''}
              onChange={(e) => set('top_p', nullOrFloat(e.target.value))}
              placeholder="default"
              className="w-full px-2 py-1.5 border rounded-lg text-sm"
            />
          </div>
          {/* top_k */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">top_k (ריק = ברירת מחדל)</label>
            <input
              type="number"
              dir="ltr"
              min={1}
              step={1}
              value={config.top_k ?? ''}
              onChange={(e) => set('top_k', nullOrInt(e.target.value))}
              placeholder="default"
              className="w-full px-2 py-1.5 border rounded-lg text-sm"
            />
          </div>
          {/* thinking_budget */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">thinking_budget (ריק = ללא חשיבה)</label>
            <input
              type="number"
              dir="ltr"
              min={0}
              max={32768}
              step={512}
              value={config.thinking_budget ?? ''}
              onChange={(e) => set('thinking_budget', nullOrInt(e.target.value))}
              placeholder="null"
              className="w-full px-2 py-1.5 border rounded-lg text-sm"
            />
          </div>
          {/* candidate_count */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">candidate_count (1–8)</label>
            <input
              type="number"
              dir="ltr"
              min={1}
              max={8}
              step={1}
              value={config.candidate_count}
              onChange={(e) => set('candidate_count', parseInt(e.target.value) || 1)}
              className="w-full px-2 py-1.5 border rounded-lg text-sm"
            />
          </div>
          {/* presence_penalty */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">presence_penalty (-2 עד 2, ריק = ברירת מחדל)</label>
            <input
              type="number"
              dir="ltr"
              min={-2}
              max={2}
              step={0.1}
              value={config.presence_penalty ?? ''}
              onChange={(e) => set('presence_penalty', nullOrFloat(e.target.value))}
              placeholder="default"
              className="w-full px-2 py-1.5 border rounded-lg text-sm"
            />
          </div>
          {/* frequency_penalty */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">frequency_penalty (-2 עד 2, ריק = ברירת מחדל)</label>
            <input
              type="number"
              dir="ltr"
              min={-2}
              max={2}
              step={0.1}
              value={config.frequency_penalty ?? ''}
              onChange={(e) => set('frequency_penalty', nullOrFloat(e.target.value))}
              placeholder="default"
              className="w-full px-2 py-1.5 border rounded-lg text-sm"
            />
          </div>
          {/* seed */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">seed (ריק = אקראי)</label>
            <input
              type="number"
              dir="ltr"
              step={1}
              value={config.seed ?? ''}
              onChange={(e) => set('seed', nullOrInt(e.target.value))}
              placeholder="null"
              className="w-full px-2 py-1.5 border rounded-lg text-sm"
            />
          </div>
          {/* include_thoughts checkbox */}
          <div className="flex items-center gap-2 col-span-2">
            <input
              type="checkbox"
              id={`include_thoughts_${title}`}
              checked={config.include_thoughts}
              onChange={(e) => set('include_thoughts', e.target.checked)}
              className="w-4 h-4 text-indigo-600 rounded"
            />
            <label htmlFor={`include_thoughts_${title}`} className="text-xs font-medium text-gray-600 cursor-pointer">
              include_thoughts — כלול שלבי חשיבה בתשובה
            </label>
          </div>
        </div>
      )}
    </div>
  )
}

interface ConfigFormState {
  frame_count: number
  frame_interval_ms: number
  include_openface: boolean
  default_model: string
  pre_analysis_model: string
  result_layout: string
  requires_shipping: boolean
  show_summary_cards: boolean
  cover_template: string | null
  layout_template: string | null
  diagnosis_content_template_html: string | null
  front_cover_pdf_media_id: string | null
  back_cover_pdf_media_id: string | null
  bookpod_config: BookPodConfig | null
  book_layout_config: BookLayoutConfig | null
  video_slots: VideoSlotConfig[]
  llm_generation_config: GeminiGenerationConfig
  pre_analysis_llm_config: GeminiGenerationConfig
}

const DEFAULT_LLM_GENERATION_CONFIG: GeminiGenerationConfig = {
  temperature: 0.7,
  max_output_tokens: 4096,
  top_p: null,
  top_k: null,
  thinking_budget: 24576,
  include_thoughts: true,
  candidate_count: 1,
  presence_penalty: null,
  frequency_penalty: null,
  seed: null,
  stop_sequences: null,
}

const DEFAULT_PRE_ANALYSIS_LLM_CONFIG: GeminiGenerationConfig = {
  temperature: 0.0,
  max_output_tokens: 200,
  top_p: null,
  top_k: null,
  thinking_budget: null,
  include_thoughts: false,
  candidate_count: 1,
  presence_penalty: null,
  frequency_penalty: null,
  seed: null,
  stop_sequences: null,
}

const DEFAULT_CONFIG_FORM: ConfigFormState = {
  frame_count: 10,
  frame_interval_ms: 1000,
  include_openface: false,
  default_model: 'gemini-3-flash-preview',
  pre_analysis_model: 'gemini-3-pro-preview',
  result_layout: 'slides',
  requires_shipping: false,
  show_summary_cards: true,
  cover_template: null,
  layout_template: null,
  diagnosis_content_template_html: null,
  front_cover_pdf_media_id: null,
  back_cover_pdf_media_id: null,
  bookpod_config: null,
  book_layout_config: null,
  video_slots: [{ slot_number: 1, label: 'סרטון' }],
  llm_generation_config: DEFAULT_LLM_GENERATION_CONFIG,
  pre_analysis_llm_config: DEFAULT_PRE_ANALYSIS_LLM_CONFIG,
}

interface AnalysisTabProps {
  product: ProductDetail
  productId: string
}

function configToFormState(config: ProductAnalysisConfig): ConfigFormState {
  return {
    frame_count: config.frame_count,
    frame_interval_ms: config.frame_interval_ms,
    include_openface: config.include_openface,
    default_model: config.default_model,
    pre_analysis_model: config.pre_analysis_model,
    result_layout: config.result_layout,
    requires_shipping: config.requires_shipping,
    show_summary_cards: config.show_summary_cards,
    cover_template: config.cover_template,
    layout_template: config.layout_template,
    diagnosis_content_template_html: config.diagnosis_content_template_html,
    front_cover_pdf_media_id: config.front_cover_pdf_media_id,
    back_cover_pdf_media_id: config.back_cover_pdf_media_id,
    bookpod_config: config.bookpod_config,
    book_layout_config: config.book_layout_config,
    video_slots:
      config.video_slots && config.video_slots.length > 0
        ? config.video_slots.map((s) => ({ ...s }))
        : [{ slot_number: 1, label: 'סרטון' }],
    llm_generation_config: { ...DEFAULT_LLM_GENERATION_CONFIG, ...config.llm_generation_config },
    pre_analysis_llm_config: {
      ...DEFAULT_PRE_ANALYSIS_LLM_CONFIG,
      ...config.pre_analysis_llm_config,
    },
  }
}

function AnalysisTab({ product, productId }: AnalysisTabProps): JSX.Element {
  const { t } = useTranslation('admin')
  const { handleError } = useErrorHandler()
  const createConfigMutation = useCreateConfig()
  const updateConfigMutation = useUpdateConfig()
  const [showForm, setShowForm] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [showCreateMenu, setShowCreateMenu] = useState(false)
  const [editingConfigId, setEditingConfigId] = useState<string | null>(null)
  const [form, setForm] = useState<ConfigFormState>(DEFAULT_CONFIG_FORM)
  const [isCustomModel, setIsCustomModel] = useState(false)
  const [isCustomPreAnalysisModel, setIsCustomPreAnalysisModel] = useState(false)
  const [frontCoverUploading, setFrontCoverUploading] = useState(false)
  const [backCoverUploading, setBackCoverUploading] = useState(false)
  const [templateDownloading, setTemplateDownloading] = useState(false)
  const createMenuRef = useRef<HTMLDivElement>(null)

  const activeConfig = product.all_configs.find((c) => c.is_active) ?? null
  const hasActiveConfig = activeConfig !== null
  const isEditing = editingConfigId !== null

  // Click-away for create menu
  useEffect(() => {
    if (!showCreateMenu) return
    const handler = (e: MouseEvent): void => {
      if (createMenuRef.current && !createMenuRef.current.contains(e.target as Node)) {
        setShowCreateMenu(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showCreateMenu])

  const resetForm = (): void => {
    setForm(DEFAULT_CONFIG_FORM)
    setIsCustomModel(false)
    setIsCustomPreAnalysisModel(false)
    setEditingConfigId(null)
  }

  const loadFormFromConfig = (config: ProductAnalysisConfig): void => {
    const next = configToFormState(config)
    setForm(next)
    setIsCustomModel(!(next.default_model in KNOWN_MODELS))
    setIsCustomPreAnalysisModel(!(next.pre_analysis_model in KNOWN_MODELS))
  }

  const handleStartEdit = (config: ProductAnalysisConfig): void => {
    loadFormFromConfig(config)
    setEditingConfigId(config.id)
    setShowForm(true)
    setShowCreateMenu(false)
  }

  const handleStartCreate = (mode: 'blank' | 'fromActive'): void => {
    if (mode === 'fromActive' && activeConfig) {
      loadFormFromConfig(activeConfig)
    } else {
      setForm(DEFAULT_CONFIG_FORM)
      setIsCustomModel(false)
      setIsCustomPreAnalysisModel(false)
    }
    setEditingConfigId(null)
    setShowForm(true)
    setShowCreateMenu(false)
  }

  const handleCancelForm = (): void => {
    setShowForm(false)
    resetForm()
  }

  const handleSaveConfig = async (): Promise<void> => {
    if (editingConfigId) {
      await updateConfigMutation.mutateAsync({
        productId,
        configId: editingConfigId,
        data: { ...form },
      })
    } else {
      await createConfigMutation.mutateAsync({
        productId,
        data: { ...form, is_active: true },
      })
    }
    setShowForm(false)
    resetForm()
  }

  const handleToggleConfig = async (config: ProductAnalysisConfig): Promise<void> => {
    await updateConfigMutation.mutateAsync({ productId, configId: config.id, data: { is_active: !config.is_active } })
  }

  const addVideoSlot = (): void => {
    const next = form.video_slots.length + 1
    setForm((p) => ({ ...p, video_slots: [...p.video_slots, { slot_number: next, label: `סרטון ${next}` }] }))
  }

  const removeSlot = (idx: number): void => {
    const filtered = form.video_slots.filter((_, i) => i !== idx).map((s, i) => ({ ...s, slot_number: i + 1 }))
    setForm((p) => ({ ...p, video_slots: filtered }))
  }

  const humanModel = (m: string): string => KNOWN_MODELS[m] ?? m

  const handleUploadCoverPdf = async (
    file: File,
    side: 'front' | 'back',
  ): Promise<void> => {
    if (!editingConfigId) return
    const setUploading = side === 'front' ? setFrontCoverUploading : setBackCoverUploading
    setUploading(true)
    try {
      const upload = await initiateCoverPdfUpload(productId, editingConfigId, file.name, file.size)
      await uploadToS3(upload.upload_url, upload.upload_fields, file)
      const asset = await completeUpload(upload.upload_id)
      setForm((p) =>
        side === 'front'
          ? { ...p, front_cover_pdf_media_id: asset.id }
          : { ...p, back_cover_pdf_media_id: asset.id },
      )
    } catch (err: unknown) {
      handleError(err)
    } finally {
      setUploading(false)
    }
  }

  const handleDownloadStarterTemplate = async (): Promise<void> => {
    setTemplateDownloading(true)
    try {
      await downloadDiagnosisContentTemplate()
    } catch (err: unknown) {
      handleError(err)
    } finally {
      setTemplateDownloading(false)
    }
  }

  const handleDownloadGoldTemplate = async (): Promise<void> => {
    setTemplateDownloading(true)
    try {
      await downloadDiagnosisContentTemplateGold()
    } catch (err: unknown) {
      handleError(err)
    } finally {
      setTemplateDownloading(false)
    }
  }

  return (
    <div className="space-y-5">
      {!showForm && (
        <div className="relative inline-block" ref={createMenuRef}>
          <button
            onClick={() => {
              if (hasActiveConfig) {
                setShowCreateMenu((v) => !v)
              } else {
                handleStartCreate('blank')
              }
            }}
            className="flex items-center gap-1.5 text-sm bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" />
            הגדרה חדשה
          </button>
          {showCreateMenu && hasActiveConfig && (
            <div className="absolute z-10 mt-1 right-0 w-64 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
              <button
                onClick={() => handleStartCreate('fromActive')}
                className="w-full text-right px-3 py-2 text-sm hover:bg-indigo-50 border-b border-gray-100"
              >
                <div className="font-medium text-gray-900">העתק מהפעילה וערוך</div>
                <div className="text-xs text-gray-500">התחל מהערכים של ההגדרה הפעילה</div>
              </button>
              <button
                onClick={() => handleStartCreate('blank')}
                className="w-full text-right px-3 py-2 text-sm hover:bg-indigo-50"
              >
                <div className="font-medium text-gray-900">התחל מטופס ריק</div>
                <div className="text-xs text-gray-500">ערכי ברירת מחדל</div>
              </button>
            </div>
          )}
        </div>
      )}

      {showForm && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700">
              {isEditing ? 'עריכת הגדרה קיימת' : 'הגדרה חדשה'}
            </h3>
            {isEditing && (
              <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                מצב עריכה
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">מספר פריימים לניתוח</label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.frame_count}
                onChange={(e) => setForm((p) => ({ ...p, frame_count: parseInt(e.target.value) || 1 }))}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                מרווח בין פריימים{' '}
                <span className="text-gray-400 font-normal">
                  ({(form.frame_interval_ms / 1000).toFixed(1)} שניות)
                </span>
              </label>
              <input
                type="number"
                min={100}
                max={10000}
                step={100}
                value={form.frame_interval_ms}
                onChange={(e) => setForm((p) => ({ ...p, frame_interval_ms: parseInt(e.target.value) || 100 }))}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">מודל בינה מלאכותית</label>
            <select
              value={isCustomModel ? '__custom__' : form.default_model}
              onChange={(e) => {
                if (e.target.value === '__custom__') {
                  setIsCustomModel(true)
                  setForm((p) => ({ ...p, default_model: '' }))
                } else {
                  setIsCustomModel(false)
                  setForm((p) => ({ ...p, default_model: e.target.value }))
                }
              }}
              className="w-full px-3 py-2 border rounded-lg"
            >
              {MODEL_OPTIONS.map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
              <option value="__custom__">אחר (הזן ידנית)...</option>
            </select>
            {isCustomModel && (
              <input
                type="text"
                dir="ltr"
                value={form.default_model}
                onChange={(e) => setForm((p) => ({ ...p, default_model: e.target.value }))}
                placeholder="שם מודל..."
                className="w-full mt-2 px-3 py-2 border rounded-lg"
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">מודל בחירת חלון 15 שניות</label>
            <select
              value={isCustomPreAnalysisModel ? '__custom__' : form.pre_analysis_model}
              onChange={(e) => {
                if (e.target.value === '__custom__') {
                  setIsCustomPreAnalysisModel(true)
                  setForm((p) => ({ ...p, pre_analysis_model: '' }))
                } else {
                  setIsCustomPreAnalysisModel(false)
                  setForm((p) => ({ ...p, pre_analysis_model: e.target.value }))
                }
              }}
              className="w-full px-3 py-2 border rounded-lg"
            >
              {MODEL_OPTIONS.map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
              <option value="__custom__">אחר (הזן ידנית)...</option>
            </select>
            {isCustomPreAnalysisModel && (
              <input
                type="text"
                dir="ltr"
                value={form.pre_analysis_model}
                onChange={(e) => setForm((p) => ({ ...p, pre_analysis_model: e.target.value }))}
                placeholder="שם מודל..."
                className="w-full mt-2 px-3 py-2 border rounded-lg"
              />
            )}
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.include_openface}
              onChange={(e) => setForm((p) => ({ ...p, include_openface: e.target.checked }))}
              className="w-4 h-4 text-indigo-600 rounded"
            />
            <span className="text-sm font-medium">OpenFace — ניתוח פנים מתקדם</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.show_summary_cards}
              onChange={(e) => setForm((p) => ({ ...p, show_summary_cards: e.target.checked }))}
              className="w-4 h-4 text-indigo-600 rounded"
            />
            <span className="text-sm font-medium">הצג כרטיסי סיכום — יצירה והצגה של כרטיסיות</span>
          </label>

          {/* Result layout + shipping */}
          <div className="grid grid-cols-2 gap-3 border-t pt-3">
            <div>
              <label className="block text-sm font-medium mb-1">פורמט תוצאה</label>
              <select
                value={form.result_layout}
                onChange={(e) => {
                  const nextLayout = e.target.value
                  setForm((p) => ({
                    ...p,
                    result_layout: nextLayout,
                    requires_shipping: nextLayout === 'book' ? p.requires_shipping : false,
                  }))
                }}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="slides">מצגת (Slides)</option>
                <option value="book">ספר (Book)</option>
              </select>
            </div>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.requires_shipping}
                  disabled={form.result_layout !== 'book'}
                  onChange={(e) => setForm((p) => ({ ...p, requires_shipping: e.target.checked }))}
                  className="w-4 h-4 text-indigo-600 rounded"
                />
                <span className="text-sm font-medium">דורש משלוח פיזי</span>
              </label>
            </div>
          </div>

          {/* Book templates — only shown for book layout */}
          {form.result_layout === 'book' && (
            <div className="border-t pt-3 space-y-3">
              <p className="text-sm font-semibold text-amber-700">תבניות ספר</p>

              {/* Cover template */}
              <div>
                <label className="block text-sm font-medium mb-1">תבנית כריכה (HTML)</label>
                <p className="text-xs text-gray-500 mb-1">
                  משתנים זמינים: <code className="bg-gray-100 px-1 rounded">{"{{ user_name }}"}</code>{' '}
                  <code className="bg-gray-100 px-1 rounded">{"{{ analysis_name }}"}</code>{' '}
                  <code className="bg-gray-100 px-1 rounded">{"{{ diagnosis_date }}"}</code>
                </p>
                <div className="flex items-center gap-2">
                  <label className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded cursor-pointer hover:bg-amber-200">
                    העלה קובץ HTML
                    <input
                      type="file"
                      accept=".html,.htm"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const reader = new FileReader()
                        reader.onload = (ev) => setForm((p) => ({ ...p, cover_template: ev.target?.result as string ?? null }))
                        reader.readAsText(file)
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {form.cover_template && (
                    <>
                      <span className="text-xs text-gray-500">{form.cover_template.length.toLocaleString()} תווים</span>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, cover_template: null }))}
                        className="text-xs text-red-500 hover:text-red-700"
                      >
                        נקה
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Layout template */}
              <div>
                <label className="block text-sm font-medium mb-1">תבנית עימוד (HTML)</label>
                <p className="text-xs text-gray-500 mb-1">
                  משתנים זמינים: <code className="bg-gray-100 px-1 rounded">{"{{ user_name }}"}</code>{' '}
                  <code className="bg-gray-100 px-1 rounded">{"{{ analysis_name }}"}</code>{' '}
                  <code className="bg-gray-100 px-1 rounded">{"{{ diagnosis_date }}"}</code>{' '}
                  <code className="bg-gray-100 px-1 rounded">{"{{ slides_html }}"}</code>
                </p>
                <div className="flex items-center gap-2 mb-1">
                  <label className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded cursor-pointer hover:bg-amber-200">
                    העלה קובץ HTML
                    <input
                      type="file"
                      accept=".html,.htm"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const reader = new FileReader()
                        reader.onload = (ev) => setForm((p) => ({ ...p, layout_template: ev.target?.result as string ?? null }))
                        reader.readAsText(file)
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {form.layout_template && (
                    <>
                      <span className="text-xs text-gray-500">{form.layout_template.length.toLocaleString()} תווים</span>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, layout_template: null }))}
                        className="text-xs text-red-500 hover:text-red-700"
                      >
                        נקה
                      </button>
                    </>
                  )}
                </div>
                <textarea
                  dir="ltr"
                  rows={8}
                  value={form.layout_template ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, layout_template: e.target.value || null }))}
                  placeholder="הכנס HTML לתבנית עימוד, או העלה קובץ HTML למעלה..."
                  className="w-full px-3 py-2 border rounded-lg font-mono text-xs"
                />
              </div>

              <BookPodConfigSection
                value={form.bookpod_config}
                onChange={(next) => setForm((p) => ({ ...p, bookpod_config: next }))}
              />

              <BookLayoutConfigSection
                productId={productId}
                value={form.book_layout_config}
                onChange={(next) => setForm((p) => ({ ...p, book_layout_config: next }))}
              />
            </div>
          )}

          {/* Slides PDF templates — only shown for slides layout */}
          {form.result_layout === 'slides' && (
            <div className="border-t pt-3 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-indigo-700">
                  {t('diagnosisPdfTemplates.sectionTitle')}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={templateDownloading}
                    onClick={handleDownloadStarterTemplate}
                    className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-200 disabled:opacity-50"
                  >
                    {t('diagnosisPdfTemplates.downloadStarterTemplate')}
                  </button>
                  <button
                    type="button"
                    disabled={templateDownloading}
                    onClick={handleDownloadGoldTemplate}
                    className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded hover:bg-yellow-200 disabled:opacity-50"
                  >
                    {t('diagnosisPdfTemplates.downloadGoldTemplate')}
                  </button>
                </div>
              </div>
              <p className="text-xs text-gray-500">{t('diagnosisPdfTemplates.sectionHint')}</p>

              {/* HTML content template */}
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <label className="text-sm font-medium">
                    {t('diagnosisPdfTemplates.contentTemplateLabel')}
                  </label>
                  <label className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded cursor-pointer hover:bg-indigo-200">
                    העלה קובץ HTML
                    <input
                      type="file"
                      accept=".html,.htm"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const reader = new FileReader()
                        reader.onload = (ev) =>
                          setForm((p) => ({
                            ...p,
                            diagnosis_content_template_html: ev.target?.result as string ?? null,
                          }))
                        reader.readAsText(file)
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {form.diagnosis_content_template_html && (
                    <>
                      <span className="text-xs text-gray-500">
                        {form.diagnosis_content_template_html.length.toLocaleString()} תווים
                      </span>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, diagnosis_content_template_html: null }))}
                        className="text-xs text-red-500 hover:text-red-700"
                      >
                        נקה
                      </button>
                    </>
                  )}
                </div>
                <p className="text-xs text-gray-500 mb-1">
                  {t('diagnosisPdfTemplates.contentTemplateHint')}
                </p>
                {form.diagnosis_content_template_html &&
                  !form.diagnosis_content_template_html.includes('{{ slides_html }}') && (
                    <p className="text-xs text-red-600 mb-1">
                      {t('diagnosisPdfTemplates.missingPlaceholderError')}
                    </p>
                  )}
                <textarea
                  dir="ltr"
                  rows={8}
                  value={form.diagnosis_content_template_html ?? ''}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, diagnosis_content_template_html: e.target.value || null }))
                  }
                  placeholder={t('diagnosisPdfTemplates.contentTemplatePlaceholder')}
                  className="w-full px-3 py-2 border rounded-lg font-mono text-xs"
                />
              </div>

              {/* Front cover PDF */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  {t('diagnosisPdfTemplates.frontCoverPdfLabel')}
                </label>
                <div className="flex items-center gap-2">
                  <label className={`text-xs px-2 py-1 rounded cursor-pointer ${frontCoverUploading ? 'bg-gray-100 text-gray-400' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'}`}>
                    {frontCoverUploading ? 'מעלה...' : t('diagnosisPdfTemplates.uploadPdf')}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      disabled={frontCoverUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) void handleUploadCoverPdf(file, 'front')
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {form.front_cover_pdf_media_id && (
                    <>
                      <span className="text-xs text-green-600">✓ PDF מועלה</span>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, front_cover_pdf_media_id: null }))}
                        className="text-xs text-red-500 hover:text-red-700"
                      >
                        {t('diagnosisPdfTemplates.removePdf')}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Back cover PDF */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  {t('diagnosisPdfTemplates.backCoverPdfLabel')}
                </label>
                <div className="flex items-center gap-2">
                  <label className={`text-xs px-2 py-1 rounded cursor-pointer ${backCoverUploading ? 'bg-gray-100 text-gray-400' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'}`}>
                    {backCoverUploading ? 'מעלה...' : t('diagnosisPdfTemplates.uploadPdf')}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      disabled={backCoverUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) void handleUploadCoverPdf(file, 'back')
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {form.back_cover_pdf_media_id && (
                    <>
                      <span className="text-xs text-green-600">✓ PDF מועלה</span>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, back_cover_pdf_media_id: null }))}
                        className="text-xs text-red-500 hover:text-red-700"
                      >
                        {t('diagnosisPdfTemplates.removePdf')}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Video slots */}
          <div className="border-t pt-3">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">סרטוני וידאו ({form.video_slots.length})</label>
              <button
                type="button"
                onClick={addVideoSlot}
                className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200"
              >
                <Plus className="w-3 h-3 inline ml-1" />
                הוסף סרטון
              </button>
            </div>
            <div className="space-y-2">
              {form.video_slots.map((slot, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-white border rounded-lg p-2">
                  <span className="text-xs font-bold text-gray-400 w-6">#{slot.slot_number}</span>
                  <input
                    type="text"
                    value={slot.label}
                    onChange={(e) => {
                      const updated = [...form.video_slots]
                      updated[idx] = { ...updated[idx], label: e.target.value }
                      setForm((p) => ({ ...p, video_slots: updated }))
                    }}
                    placeholder="תווית"
                    className="flex-1 px-2 py-1 border rounded text-sm"
                  />
                  <input
                    type="text"
                    value={slot.instructions ?? ''}
                    onChange={(e) => {
                      const updated = [...form.video_slots]
                      updated[idx] = { ...updated[idx], instructions: e.target.value || undefined }
                      setForm((p) => ({ ...p, video_slots: updated }))
                    }}
                    placeholder="הוראות (אופציונלי)"
                    className="flex-1 px-2 py-1 border rounded text-sm"
                  />
                  {form.video_slots.length > 1 && (
                    <button type="button" onClick={() => removeSlot(idx)} className="text-red-400 hover:text-red-600 p-1">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* LLM Generation Config — main analysis */}
          <LlmConfigSection
            title="הגדרות Gemini — ניתוח ראשי"
            config={form.llm_generation_config}
            onChange={(updated) => setForm((p) => ({ ...p, llm_generation_config: updated }))}
          />

          {/* LLM Generation Config — pre-analysis */}
          <LlmConfigSection
            title="הגדרות Gemini — בחירת חלון (Pre-Analysis)"
            config={form.pre_analysis_llm_config}
            onChange={(updated) => setForm((p) => ({ ...p, pre_analysis_llm_config: updated }))}
          />

          <div className="flex gap-2">
            <button
              onClick={handleSaveConfig}
              disabled={
                createConfigMutation.isPending ||
                updateConfigMutation.isPending ||
                !form.default_model.trim() ||
                !form.pre_analysis_model.trim()
              }
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {isEditing ? 'שמור שינויים' : 'שמור הגדרה'}
            </button>
            <button onClick={handleCancelForm} className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300">
              ביטול
            </button>
          </div>
        </div>
      )}

      {/* Active config */}
      {(() => {
        const active = activeConfig
        if (!active) return <p className="text-sm text-gray-400 py-2">אין הגדרה פעילה. הוסף הגדרה ראשונה.</p>
        return (
          <div className="p-4 rounded-xl border bg-green-50 border-green-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                <div>
                  <div className="font-medium text-gray-900">{humanModel(active.default_model)}</div>
                  <div className="text-sm text-gray-600 mt-0.5">
                    {active.frame_count} פריימים •{' '}
                    {(active.frame_interval_ms / 1000).toFixed(1)} שניות בין פריים
                    {` • מודל בחירה: ${humanModel(active.pre_analysis_model)}`}
                    {active.include_openface && ' • OpenFace מופעל'}
                    {active.video_slots?.length > 1 && ` • ${active.video_slots.length} סרטונים`}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      active.result_layout === 'book' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {active.result_layout === 'book' ? '📚 ספר' : '🖥 מצגת'}
                    </span>
                    {active.requires_shipping && (
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-purple-100 text-purple-700">🚚 משלוח</span>
                    )}
                    {!active.show_summary_cards && (
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-500">🚫 כרטיסים מבוטלים</span>
                    )}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {new Date(active.created_at).toLocaleDateString('he-IL')}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleToggleConfig(active)}
                  disabled={updateConfigMutation.isPending}
                  className="text-sm px-3 py-1 rounded-lg bg-yellow-100 text-yellow-700 hover:bg-yellow-200 disabled:opacity-50"
                >
                  השבת
                </button>
                <button
                  onClick={() => handleStartEdit(active)}
                  disabled={showForm}
                  title="ערוך"
                  className="text-sm px-3 py-1 rounded-lg bg-indigo-100 text-indigo-700 hover:bg-indigo-200 disabled:opacity-50 flex items-center gap-1"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  ערוך
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* History toggle */}
      <button
        onClick={() => setShowHistory((v) => !v)}
        className="text-xs text-gray-500 hover:text-indigo-600 underline"
      >
        {showHistory ? 'הסתר היסטוריה' : 'הצג היסטוריית הגדרות'}
      </button>

      {showHistory && (
        <div className="space-y-2">
          {product.all_configs.filter((c) => !c.is_active).map((config) => (
            <div key={config.id} className="p-4 rounded-xl border bg-gray-50 border-gray-200">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <XCircle className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <div className="font-medium text-gray-900">{humanModel(config.default_model)}</div>
                    <div className="text-sm text-gray-600 mt-0.5">
                      {config.frame_count} פריימים •{' '}
                      {(config.frame_interval_ms / 1000).toFixed(1)} שניות בין פריים
                      {` • מודל בחירה: ${humanModel(config.pre_analysis_model)}`}
                      {config.include_openface && ' • OpenFace מופעל'}
                      {config.video_slots?.length > 1 && ` • ${config.video_slots.length} סרטונים`}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        config.result_layout === 'book' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {config.result_layout === 'book' ? '📚 ספר' : '🖥 מצגת'}
                      </span>
                      {config.requires_shipping && (
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-purple-100 text-purple-700">🚚 משלוח</span>
                      )}
                      {!config.show_summary_cards && (
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-500">🚫 כרטיסים מבוטלים</span>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      {new Date(config.created_at).toLocaleDateString('he-IL')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleConfig(config)}
                    disabled={updateConfigMutation.isPending}
                    className="text-sm px-3 py-1 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 disabled:opacity-50"
                  >
                    הפעל
                  </button>
                  <button
                    onClick={() => handleStartEdit(config)}
                    disabled={showForm}
                    title="ערוך"
                    className="text-sm px-3 py-1 rounded-lg bg-indigo-100 text-indigo-700 hover:bg-indigo-200 disabled:opacity-50 flex items-center gap-1"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    ערוך
                  </button>
                </div>
              </div>
            </div>
          ))}
          {product.all_configs.filter((c) => !c.is_active).length === 0 && (
            <p className="text-sm text-gray-400 py-2">אין הגדרות קודמות</p>
          )}
        </div>
      )}

      {/* Email Attachments — shown when there is an active config */}
      {activeConfig && (
        <EmailAttachmentsSection
          productId={productId}
          config={activeConfig}
        />
      )}
    </div>
  )
}

// ---------- Email Attachments Section ----------

interface EmailAttachmentsSectionProps {
  productId: string
  config: ProductAnalysisConfig
}

function EmailAttachmentsSection({ productId, config }: EmailAttachmentsSectionProps): JSX.Element {
  const queryClient = useQueryClient()
  const [uploading, setUploading] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const attachments: ProductEmailAttachment[] = config.email_attachments ?? []

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      await uploadEmailAttachment(productId, config.id, file)
      await queryClient.invalidateQueries({ queryKey: ['admin-product', productId] })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'שגיאה בהעלאת הקובץ')
    } finally {
      setUploading(false)
    }
  }

  const handleRemove = async (s3Key: string): Promise<void> => {
    setRemoving(s3Key)
    setError(null)
    try {
      await removeEmailAttachment(productId, config.id, s3Key)
      await queryClient.invalidateQueries({ queryKey: ['admin-product', productId] })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'שגיאה במחיקת הקובץ')
    } finally {
      setRemoving(null)
    }
  }

  return (
    <div className="border-t pt-4 mt-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="text-sm font-semibold text-gray-800">קבצים מצורפים לאימייל</p>
          <p className="text-xs text-gray-500 mt-0.5">
            קבצים אלו יצורפו אוטומטית לאימייל שנשלח בסיום כל אבחון עבור מוצר זה (לצד קובץ ה-PDF של האבחון).
          </p>
        </div>
        <label className={`text-xs px-3 py-1.5 rounded-lg cursor-pointer font-medium ${uploading ? 'bg-gray-100 text-gray-400' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
          {uploading ? 'מעלה...' : '+ הוסף קובץ'}
          <input
            type="file"
            className="hidden"
            disabled={uploading}
            onChange={handleUpload}
          />
        </label>
      </div>
      {error && <p className="text-xs text-red-600 mb-2">{error}</p>}
      {attachments.length === 0 ? (
        <p className="text-xs text-gray-400 py-2">אין קבצים מצורפים</p>
      ) : (
        <div className="space-y-1">
          {attachments.map((att) => (
            <div key={att.s3_key} className="flex items-center justify-between bg-gray-50 border rounded-lg px-3 py-2">
              <div className="min-w-0">
                <span className="text-sm font-medium text-gray-700 truncate block">{att.filename}</span>
                <span className="text-xs text-gray-400">{att.content_type}</span>
              </div>
              <button
                type="button"
                disabled={removing === att.s3_key}
                onClick={() => handleRemove(att.s3_key)}
                className="text-red-400 hover:text-red-600 disabled:opacity-40 p-1 shrink-0"
                title="הסר קובץ"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------- Tab: Prompt Chains ----------

interface PromptChainsTabProps {
  product: ProductDetail
  productId: string
}

function PromptChainsTab({ product, productId }: PromptChainsTabProps): JSX.Element {
  const createPromptChainMutation = useCreatePromptChain()
  const updateAllPromptStepsMutation = useUpdateAllPromptSteps()
  const deletePromptChainMutation = useDeletePromptChain()
  const { handleError } = useErrorHandler()
  const [showForm, setShowForm] = useState(false)
  const [showVersions, setShowVersions] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [viewingChainId, setViewingChainId] = useState<string | null>(null)

  const generation = product.all_prompt_chains.filter((c) => c.purpose === 'generation')
  const latestForCopy = generation.find((c) => c.published_at) ?? generation[0] ?? null

  const handleCreate = async (mode: 'blank' | 'fromLatest'): Promise<void> => {
    setSeeding(true)
    try {
      const newChain = await createPromptChainMutation.mutateAsync({
        productId,
        data: { purpose: 'generation' },
      })
      if (mode === 'fromLatest' && latestForCopy) {
        const source = await getPromptChain(productId, latestForCopy.id)
        if (source.steps.length > 0) {
          await updateAllPromptStepsMutation.mutateAsync({
            productId,
            chainId: newChain.id,
            data: {
              steps: source.steps.map((s) => ({
                step_no: s.step_no,
                role: s.role,
                title: s.title,
                template_text: s.template_text,
              })),
            },
          })
        }
      }
      setShowForm(false)
      setViewingChainId(newChain.id)
    } catch (err: unknown) {
      handleError(err)
    } finally {
      setSeeding(false)
    }
  }

  const handleDelete = async (chain: PromptChainVersionList): Promise<void> => {
    if (!confirm(`האם למחוק שרשרת גרסה ${chain.version_no}?`)) return
    try {
      await deletePromptChainMutation.mutateAsync({ productId, chainId: chain.id })
    } catch (err: unknown) {
      handleError(err)
    }
  }

  const renderChain = (chain: PromptChainVersionList): JSX.Element => (
    <div key={chain.id} className="p-3 rounded-xl border bg-white border-gray-200 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <MessageSquare className="w-4 h-4 text-indigo-500 shrink-0" />
        <div>
          <div className="flex items-center gap-2 text-sm font-medium">
            גרסה {chain.version_no}
            {chain.published_at ? (
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">פורסם</span>
            ) : (
              <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">טיוטה</span>
            )}
          </div>
          <div className="text-xs text-gray-400">
            {chain.step_count} צעדים • {new Date(chain.created_at).toLocaleDateString('he-IL')}
            {chain.published_at && ` • פורסם ${new Date(chain.published_at).toLocaleDateString('he-IL')}`}
          </div>
        </div>
      </div>
      <div className="flex gap-1">
        <button
          onClick={() => setViewingChainId(chain.id)}
          className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
          title={chain.published_at ? 'פתח עורך (לקריאה בלבד)' : 'ערוך'}
        >
          {chain.published_at ? <Eye className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
        </button>
        {!chain.published_at && (
          <button
            onClick={() => handleDelete(chain)}
            className="p-1.5 rounded-lg bg-red-50 text-red-500 hover:bg-red-100"
            title="מחק"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )

  return (
    <div className="space-y-5">
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 text-sm bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          גרסה חדשה
        </button>
      )}

      {showForm && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
          <p className="text-sm text-gray-600">
            {latestForCopy
              ? 'בחר כיצד ליצור גרסה חדשה של שרשרת היצירה.'
              : 'תיווצר גרסה ראשונה של שרשרת היצירה.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {latestForCopy && (
              <button
                onClick={() => handleCreate('fromLatest')}
                disabled={createPromptChainMutation.isPending || seeding}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {seeding ? 'יוצר...' : `העתק מגרסה ${latestForCopy.version_no} וערוך`}
              </button>
            )}
            <button
              onClick={() => handleCreate('blank')}
              disabled={createPromptChainMutation.isPending || seeding}
              className="px-4 py-2 bg-white border border-indigo-600 text-indigo-700 rounded-lg hover:bg-indigo-50 disabled:opacity-50"
            >
              {latestForCopy ? 'התחל מגרסה ריקה' : 'צור גרסה ראשונה'}
            </button>
            <button
              onClick={() => setShowForm(false)}
              disabled={seeding}
              className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 disabled:opacity-50"
            >
              ביטול
            </button>
          </div>
        </div>
      )}

      {/* Latest published chain */}
      {(() => {
        const latest = generation.find((c) => c.published_at) ?? generation[0]
        if (!latest) return <p className="text-sm text-gray-400 py-2">אין גרסאות עדיין. צור גרסה ראשונה למעלה.</p>
        return renderChain(latest)
      })()}

      {/* Versions toggle */}
      {generation.length > 1 && (
        <button
          onClick={() => setShowVersions((v) => !v)}
          className="text-xs text-gray-500 hover:text-indigo-600 underline"
        >
          {showVersions ? 'הסתר גרסאות' : `הצג כל הגרסאות (${generation.length})`}
        </button>
      )}

      {showVersions && (
        <div className="space-y-2">
          {generation.slice(1).map(renderChain)}
        </div>
      )}

      {viewingChainId && (
        <PromptChainEditor
          productId={productId}
          chainId={viewingChainId}
          isOpen={!!viewingChainId}
          onClose={() => setViewingChainId(null)}
        />
      )}
    </div>
  )
}

// ---------- Main Page ----------

export default function AdminProductDetailPage(): JSX.Element {
  const { productId } = useParams<{ productId: string }>()
  const navigate = useNavigate()
  const { data: product, isLoading, error } = useProduct(productId ?? '')
  const [activeTab, setActiveTab] = useState<TabId>('info')

  if (!productId) {
    return <div className="p-8 text-center text-red-600">מזהה מוצר חסר</div>
  }

  if (isLoading) {
    return <div className="p-8 text-center text-gray-500">טוען מוצר...</div>
  }

  if (error || !product) {
    return <div className="p-8 text-center text-red-600">שגיאה בטעינת המוצר</div>
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/admin/products')}
            className="p-2 hover:bg-gray-100 rounded-lg text-gray-500"
            title="חזרה לרשימה"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900">{product.title?.he}</h1>
              <span
                className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  product.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {product.is_active ? 'פעיל' : 'לא פעיל'}
              </span>
            </div>
            <p className="text-sm text-gray-500 font-mono mt-0.5">{product.slug}</p>
          </div>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-3 flex-wrap">
          <StatChip label="רכישות" value={String(product.total_purchases)} color="blue" />
          <StatChip label="הרצות" value={String(product.total_runs)} color="violet" />
          <StatChip
            label="הכנסות"
            value={`₪${(product.total_revenue_cents / 100).toLocaleString('he-IL')}`}
            color="green"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="border-b border-gray-100 px-2 flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'info' && <BasicInfoTab product={product} productId={productId} />}
          {activeTab === 'prices' && <PricesTab product={product} productId={productId} />}
          {activeTab === 'config' && <AnalysisTab product={product} productId={productId} />}
          {activeTab === 'prompts' && <PromptChainsTab product={product} productId={productId} />}
        </div>
      </div>
    </div>
  )
}

function StatChip({
  label,
  value,
  color,
}: {
  label: string
  value: string
  color: 'blue' | 'violet' | 'green'
}): JSX.Element {
  const palette = {
    blue: 'bg-blue-50 text-blue-700',
    violet: 'bg-violet-50 text-violet-700',
    green: 'bg-green-50 text-green-700',
  }
  return (
    <div className={`rounded-xl px-4 py-2 text-center min-w-24 ${palette[color]}`}>
      <div className="text-xs text-gray-500 mb-0.5">{label}</div>
      <div className="text-lg font-bold leading-none">{value}</div>
    </div>
  )
}
