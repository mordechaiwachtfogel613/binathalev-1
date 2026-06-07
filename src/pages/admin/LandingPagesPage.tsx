/**
 * Admin: Landing Pages — list, create, edit, delete, toggle active.
 */
import { useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit3, Trash2, ExternalLink, Copy, Check, ToggleLeft, ToggleRight, Upload, X, FileCode, Download } from 'lucide-react'
import {
  listLandingPages,
  createLandingPage,
  updateLandingPage,
  deleteLandingPage,
  uploadLandingPageHtml,
  deleteLandingPageHtml,
  type AdminLandingPage,
  type AdminLandingPageWriteRequest,
  type LandingPageSource,
} from '@/api/admin/landingPages'
import { getProducts, type ProductListItem } from '@/api/admin/products'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import { useTranslation } from 'react-i18next'

// ─── Landing-page HTML template download ─────────────────────────────────────

const LANDING_PAGE_TEMPLATE = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>דף נחיתה</title>
  <!--
    ניתן לטעון כאן פונטים חיצוניים, CSS חיצוני וכדומה.
    דוגמה: <link href="https://fonts.googleapis.com/css2?family=Assistant:wght@400;700&display=swap" rel="stylesheet" />
  -->
  <style>
    /* ערוך עיצוב לפי רצונך */
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; background: #f5f5f5; padding: 2rem 1rem; }
    .card { background: #fff; border-radius: 1rem; padding: 2rem; max-width: 480px; margin: auto; box-shadow: 0 2px 12px rgba(0,0,0,.08); }
    h1 { margin-bottom: .5rem; }
    p { color: #555; margin-bottom: 1.5rem; }
    label { display: block; font-size: .875rem; font-weight: 600; margin-bottom: .3rem; }
    input[type="text"],
    input[type="email"] { width: 100%; padding: .7rem 1rem; border: 1.5px solid #ddd; border-radius: .5rem; font-size: 1rem; margin-bottom: 1rem; }
    button[type="submit"] { width: 100%; background: #4f46e5; color: #fff; border: none; border-radius: .5rem; padding: .85rem; font-size: 1rem; font-weight: 700; cursor: pointer; }
    button[type="submit"]:disabled { opacity: .5; cursor: not-allowed; }
  </style>
</head>
<body>
  <div class="card">
    <!-- ערוך את הכותרת, הטקסט והמחיר לפי הצורך -->
    <h1>שם הקורס / המוצר</h1>
    <p>תיאור קצר של מה שהלקוח מקבל.</p>

    <!--
      חובה: data-bhl-checkout-form על הטופס.
      המערכת תיירט את ה-submit ותשלח למערכת התשלום.
    -->
    <form data-bhl-checkout-form>

      <!-- חובה: name="fullName" -->
      <label for="fullName">שם מלא</label>
      <input id="fullName" name="fullName" type="text" placeholder="ישראל ישראלי" required minlength="2" maxlength="120" />

      <!-- חובה: name="email" -->
      <label for="email">כתובת מייל</label>
      <input id="email" name="email" type="email" placeholder="israel@example.com" required />

      <!-- כפתור submit — יוחלש אוטומטית בזמן עיבוד -->
      <button type="submit">לרכישה עכשיו</button>

    </form>
  </div>
</body>
</html>
`

function downloadTemplate(): void {
  const blob = new Blob([LANDING_PAGE_TEMPLATE], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'landing-page-template.html'
  a.click()
  URL.revokeObjectURL(url)
}

// ─── HTML Upload sub-component ────────────────────────────────────────────────

interface HtmlUploadSectionProps {
  page: AdminLandingPage | null
  onUploaded: (updated: AdminLandingPage) => void
  onRemoved: () => void
}

function HtmlUploadSection({ page, onUploaded, onRemoved }: HtmlUploadSectionProps): JSX.Element {
  const { t } = useTranslation('admin')
  const { handleError } = useErrorHandler()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [confirmRemove, setConfirmRemove] = useState(false)

  const uploadMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      uploadLandingPageHtml(id, file, setUploadProgress),
    onSuccess: (updated) => {
      setUploadProgress(null)
      onUploaded(updated)
    },
    onError: (err: unknown) => {
      setUploadProgress(null)
      handleError(err)
    },
  })

  const removeMutation = useMutation({
    mutationFn: (id: string) => deleteLandingPageHtml(id),
    onSuccess: () => {
      setConfirmRemove(false)
      onRemoved()
    },
    onError: (err: unknown) => {
      setConfirmRemove(false)
      handleError(err)
    },
  })

  if (!page) {
    return (
      <p className="text-xs text-gray-400">{t('landingPages.html.onlyInternal')}</p>
    )
  }

  const htmlFile = page.htmlFile
  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-gray-800">{t('landingPages.html.sectionTitle')}</h3>
        <p className="text-xs text-gray-500 mt-0.5">{t('landingPages.html.sectionHint')}</p>
      </div>

      {/* Current file info */}
      {htmlFile && (
        <div className="flex items-start justify-between gap-3 bg-green-50 border border-green-200 rounded-lg p-3">
          <div className="flex items-start gap-2 min-w-0">
            <FileCode className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
            <div className="min-w-0 text-sm space-y-0.5">
              <p className="font-medium text-green-800 truncate">{htmlFile.originalFilename}</p>
              <p className="text-xs text-green-600">
                {formatBytes(htmlFile.sizeBytes)} &middot; {new Date(htmlFile.uploadedAt).toLocaleDateString('he-IL')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <a
              href={`/lp/${page.slug}`}
              target="_blank"
              rel="noreferrer"
              className="p-1 text-green-600 hover:text-green-800 rounded"
              title={t('landingPages.html.previewLink')}
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            {confirmRemove ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => removeMutation.mutate(page.id)}
                  disabled={removeMutation.isPending}
                  className="text-xs text-red-600 hover:underline"
                >
                  {removeMutation.isPending ? t('landingPages.html.removing') : 'כן'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemove(false)}
                  className="text-xs text-gray-500 hover:underline"
                >
                  ביטול
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmRemove(true)}
                className="p-1 text-gray-400 hover:text-red-600 rounded"
                title={t('landingPages.html.removeBtn')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Upload control */}
      <div className="flex items-center gap-2 flex-wrap">
        <input
          ref={fileInputRef}
          type="file"
          accept=".html,text/html"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) uploadMutation.mutate({ id: page.id, file: f })
            e.target.value = ''
          }}
        />
        <button
          type="button"
          disabled={uploadMutation.isPending}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-50"
        >
          <Upload className="w-3.5 h-3.5" />
          {uploadMutation.isPending
            ? `${t('landingPages.html.uploading')} ${uploadProgress ?? 0}%`
            : htmlFile
              ? 'החלף קובץ'
              : t('landingPages.html.uploadBtn')}
        </button>
        <button
          type="button"
          onClick={downloadTemplate}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border rounded-lg hover:bg-gray-50 text-gray-600"
          title="הורד תבנית HTML בסיסית לעריכה"
        >
          <Download className="w-3.5 h-3.5" />
          הורד תבנית
        </button>
        {uploadProgress !== null && (
          <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Form ─────────────────────────────────────────────────────────────────────

type FormState = AdminLandingPageWriteRequest

function emptyForm(): FormState {
  return {
    slug: '',
    productId: '',
    source: 'internal',
    externalProvider: null,
    defaultCouponCode: null,
    isActive: true,
  }
}

function fromPage(p: AdminLandingPage): FormState {
  return {
    slug: p.slug,
    productId: p.productId,
    source: p.source,
    externalProvider: p.externalProvider,
    defaultCouponCode: p.defaultCouponCode,
    isActive: p.isActive,
  }
}

function LandingPageForm({
  initial,
  page,
  onSubmit,
  onCancel,
  onHtmlUploaded,
  onHtmlRemoved,
  submitting,
}: {
  initial: FormState
  page: AdminLandingPage | null
  onSubmit: (data: AdminLandingPageWriteRequest) => void
  onCancel: () => void
  onHtmlUploaded: (updated: AdminLandingPage) => void
  onHtmlRemoved: () => void
  submitting: boolean
}): JSX.Element {
  const [form, setForm] = useState<FormState>(initial)
  const set = <K extends keyof FormState>(k: K, v: FormState[K]): void =>
    setForm((prev) => ({ ...prev, [k]: v }))

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['admin', 'products-list'],
    queryFn: () => getProducts({ page_size: 100, is_active: true }),
  })
  const products: ProductListItem[] = productsData?.items ?? []

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault()
    onSubmit(form)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white rounded-xl shadow p-6" dir="rtl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* slug */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">כתובת הדף (slug) *</label>
          <input
            required
            type="text"
            value={form.slug}
            onChange={(e) => set('slug', e.target.value.toLowerCase().trim())}
            placeholder="my-landing-page"
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
          <p className="text-xs text-gray-400 mt-1">האותיות הקטנות שמופיעות בקישור, למשל: binat-halev</p>
        </div>

        {/* productId */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">מוצר *</label>
          <select
            required
            value={form.productId}
            onChange={(e) => set('productId', e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm bg-white disabled:opacity-50"
            disabled={productsLoading}
          >
            <option value="">{productsLoading ? 'טוען...' : '— בחר מוצר —'}</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title.he || p.title.en}
              </option>
            ))}
          </select>
        </div>

        {/* source */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">מקור</label>
          <select
            value={form.source}
            onChange={(e) => set('source', e.target.value as LandingPageSource)}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          >
            <option value="internal">פנימי (דף נחיתה שלנו)</option>
            <option value="external">חיצוני (ספק צד שלישי)</option>
          </select>
        </div>

        {/* externalProvider — only for EXTERNAL */}
        {form.source === 'external' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">שם ספק חיצוני</label>
            <input
              type="text"
              value={form.externalProvider ?? ''}
              onChange={(e) => set('externalProvider', e.target.value || null)}
              placeholder="rav-messer / teachable / ..."
              className="w-full border rounded-lg px-3 py-2 text-sm"
              dir="ltr"
            />
          </div>
        )}

        {/* defaultCouponCode */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">קוד קופון ברירת מחדל</label>
          <input
            type="text"
            value={form.defaultCouponCode ?? ''}
            onChange={(e) => set('defaultCouponCode', e.target.value.toUpperCase() || null)}
            placeholder="LANDING10"
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>

        {/* isActive */}
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="is_active"
            checked={form.isActive ?? true}
            onChange={(e) => set('isActive', e.target.checked)}
            className="w-4 h-4"
          />
          <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
            פעיל
          </label>
        </div>
      </div>

      {/* HTML Upload — only shown for internal pages that already exist (have an id) */}
      {form.source === 'internal' && page && (
        <div className="border-t pt-4">
          <HtmlUploadSection
            page={page}
            onUploaded={onHtmlUploaded}
            onRemoved={onHtmlRemoved}
          />
        </div>
      )}

      <div className="flex gap-3 justify-end pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50"
        >
          ביטול
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? 'שומר...' : 'שמור'}
        </button>
      </div>
    </form>
  )
}

// ─── Row ──────────────────────────────────────────────────────────────────────

function CopiedBadge({ text }: { text: string }): JSX.Element {
  const [copied, setCopied] = useState(false)
  const copy = (): void => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    })
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
      title={text}
    >
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      {text.length > 40 ? `${text.slice(0, 40)}…` : text}
    </button>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function LandingPagesPage(): JSX.Element {
  const qc = useQueryClient()
  const { handleError } = useErrorHandler()

  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const { data: pages = [], isLoading } = useQuery({
    queryKey: ['admin', 'landing-pages'],
    queryFn: listLandingPages,
  })

  const { data: productsData } = useQuery({
    queryKey: ['admin', 'products-list'],
    queryFn: () => getProducts({ page_size: 100, is_active: true }),
  })
  const productMap = Object.fromEntries(
    (productsData?.items ?? []).map((p) => [p.id, p.title.he || p.title.en]),
  )

  const createMutation = useMutation({
    mutationFn: createLandingPage,
    onSuccess: (newPage) => {
      qc.setQueryData<AdminLandingPage[]>(
        ['admin', 'landing-pages'],
        (old) => old ? [...old, newPage] : [newPage],
      )
      void qc.invalidateQueries({ queryKey: ['admin', 'landing-pages'] })
      setCreating(false)
      setEditingId(newPage.id)
    },
    onError: handleError,
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<AdminLandingPageWriteRequest> }) =>
      updateLandingPage(id, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'landing-pages'] })
      setEditingId(null)
    },
    onError: handleError,
  })

  const deleteMutation = useMutation({
    mutationFn: deleteLandingPage,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'landing-pages'] })
      setDeletingId(null)
    },
    onError: handleError,
  })

  const toggleActive = (page: AdminLandingPage): void => {
    updateMutation.mutate({ id: page.id, body: { isActive: !page.isActive } })
  }

  return (
    <div className="p-6 space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">דפי נחיתה</h1>
        {!creating && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            דף נחיתה חדש
          </button>
        )}
      </div>

      {/* Create form */}
      {creating && (
        <LandingPageForm
          initial={emptyForm()}
          page={null}
          onSubmit={(body) => createMutation.mutate(body)}
          onCancel={() => setCreating(false)}
          onHtmlUploaded={() => void qc.invalidateQueries({ queryKey: ['admin', 'landing-pages'] })}
          onHtmlRemoved={() => void qc.invalidateQueries({ queryKey: ['admin', 'landing-pages'] })}
          submitting={createMutation.isPending}
        />
      )}

      {/* Table */}
      {isLoading ? (
        <div className="text-center py-10 text-gray-500">טוען...</div>
      ) : pages.length === 0 ? (
        <div className="text-center py-10 text-gray-400 text-sm">
          לא נמצאו דפי נחיתה. לחץ &ldquo;דף נחיתה חדש&rdquo; כדי ליצור.
        </div>
      ) : (
        <div className="space-y-3">
          {pages.map((page) => (
            <div key={page.id}>
              {editingId === page.id ? (
                <LandingPageForm
                  initial={fromPage(page)}
                  page={page}
                  onSubmit={(body) => updateMutation.mutate({ id: page.id, body })}
                  onCancel={() => setEditingId(null)}
                  onHtmlUploaded={(updated) => {
                    void qc.invalidateQueries({ queryKey: ['admin', 'landing-pages'] })
                    // Update local list so the section reflects the new file instantly
                    qc.setQueryData<AdminLandingPage[]>(
                      ['admin', 'landing-pages'],
                      (old) => old?.map((p) => (p.id === updated.id ? updated : p)) ?? [updated],
                    )
                  }}
                  onHtmlRemoved={() => void qc.invalidateQueries({ queryKey: ['admin', 'landing-pages'] })}
                  submitting={updateMutation.isPending}
                />
              ) : (
                <div className="bg-white rounded-xl shadow p-4">
                  <div className="flex items-start justify-between gap-4">
                    {/* Left: info */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-900 text-sm">
                          {productMap[page.productId] ?? page.slug}
                        </span>
                        <span className="text-xs font-mono text-gray-400">{page.slug}</span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full ${
                            page.source === 'internal'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {page.source === 'internal' ? 'פנימי' : 'חיצוני'}
                          {page.externalProvider ? ` — ${page.externalProvider}` : ''}
                        </span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full ${
                            page.isActive
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {page.isActive ? 'פעיל' : 'לא פעיל'}
                        </span>
                      </div>

                      <div className="text-xs text-gray-400 flex gap-4 flex-wrap">
                        {page.defaultCouponCode && (
                          <span>קופון: <span className="font-mono">{page.defaultCouponCode}</span></span>
                        )}
                        <span>URL תשלום:</span>
                        <CopiedBadge text={page.checkoutPostUrl} />
                      </div>
                    </div>

                    {/* Right: actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`/lp/${page.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 text-gray-400 hover:text-blue-600 rounded"
                        title="פתח דף נחיתה"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>

                      <button
                        type="button"
                        onClick={() => toggleActive(page)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 rounded"
                        title={page.isActive ? 'השבת' : 'הפעל'}
                      >
                        {page.isActive ? (
                          <ToggleRight className="w-5 h-5 text-green-500" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-gray-400" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingId(page.id)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 rounded"
                        title="ערוך"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      {deletingId === page.id ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-red-600">למחוק?</span>
                          <button
                            type="button"
                            onClick={() => deleteMutation.mutate(page.id)}
                            disabled={deleteMutation.isPending}
                            className="text-xs text-red-600 hover:underline"
                          >
                            כן
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingId(null)}
                            className="text-xs text-gray-500 hover:underline"
                          >
                            ביטול
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeletingId(page.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded"
                          title="מחק"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
