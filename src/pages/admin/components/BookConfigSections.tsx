/**
 * Admin UI sections for configuring book products.
 *
 * Two collapsible sections rendered inside the AnalysisTab when
 * `result_layout === 'book'`:
 *   - BookPodConfigSection: print parameters sent to BookPod's /books endpoint.
 *   - BookLayoutConfigSection: custom fonts, page numbers, front/back matter.
 */
import { useRef, useState } from 'react'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import type {
  BookFontDefinition,
  BookLayoutConfig,
  BookPodConfig,
} from '../../../api/admin/products'
import { uploadBookFont } from '../../../api/admin/products'
import {
  BOOKPOD_FINISHES,
  BOOKPOD_LAMINATIONS,
  BOOKPOD_LANGUAGES,
  BOOKPOD_PRINT_COLORS,
  BOOKPOD_READING_DIRECTIONS,
  BOOKPOD_SHEET_TYPES,
  PAGE_NUMBER_FORMATS,
  PAGE_NUMBER_POSITIONS,
} from '../../../constants/bookpodCategories'

export const EMPTY_BOOKPOD_CONFIG: BookPodConfig = {
  author: 'Binat HaLev',
  printcolor: 'bw',
  sheettype: 'white80',
  laminationtype: 'none',
  finishtype: 'soft',
  width: 15.0,
  height: 22.0,
  bleed: false,
  status: false,
}

export const EMPTY_BOOK_LAYOUT_CONFIG: BookLayoutConfig = {
  fonts: [],
  page_numbers: {
    enabled: false,
    format: 'decimal',
    start_from_page: 1,
    position: 'bottom-center',
  },
  front_matter_html: null,
  back_matter_html: null,
}

interface BookPodConfigSectionProps {
  value: BookPodConfig | null
  onChange: (next: BookPodConfig) => void
}

export function BookPodConfigSection({
  value,
  onChange,
}: BookPodConfigSectionProps): JSX.Element {
  const [open, setOpen] = useState(false)
  const cfg = value ?? EMPTY_BOOKPOD_CONFIG
  const set = <K extends keyof BookPodConfig>(key: K, v: BookPodConfig[K]): void => {
    onChange({ ...cfg, [key]: v })
  }

  return (
    <div className="border-t pt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-between w-full text-sm font-semibold text-amber-700"
      >
        <span>📦 פרמטרי BookPod (הדפסה)</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="מחבר">
              <input
                type="text"
                value={cfg.author ?? ''}
                onChange={(e) => set('author', e.target.value || null)}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </Field>
            <Field label="הוצאה לאור">
              <input
                type="text"
                value={cfg.publisher ?? ''}
                onChange={(e) => set('publisher', e.target.value || null)}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </Field>
            <Field label="שפה">
              <select
                value={cfg.language ?? ''}
                onChange={(e) => set('language', e.target.value || null)}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">(ברירת מחדל לפי המשתמש)</option>
                {BOOKPOD_LANGUAGES.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </Field>
            <Field label="כיוון קריאה">
              <select
                value={cfg.readingdirection ?? ''}
                onChange={(e) => set('readingdirection', (e.target.value || null) as BookPodConfig['readingdirection'])}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">(אוטומטי לפי שפה)</option>
                {BOOKPOD_READING_DIRECTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </Field>
            <Field label="צבע הדפסה">
              <select
                value={cfg.printcolor ?? 'bw'}
                onChange={(e) => set('printcolor', e.target.value as BookPodConfig['printcolor'])}
                className="w-full px-3 py-2 border rounded-lg"
              >
                {BOOKPOD_PRINT_COLORS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </Field>
            <Field label="סוג נייר">
              <select
                value={cfg.sheettype ?? 'white80'}
                onChange={(e) => set('sheettype', e.target.value as BookPodConfig['sheettype'])}
                className="w-full px-3 py-2 border rounded-lg"
              >
                {BOOKPOD_SHEET_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </Field>
            <Field label="ציפוי כריכה">
              <select
                value={cfg.laminationtype ?? 'none'}
                onChange={(e) => set('laminationtype', e.target.value as BookPodConfig['laminationtype'])}
                className="w-full px-3 py-2 border rounded-lg"
              >
                {BOOKPOD_LAMINATIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </Field>
            <Field label="סוג כריכה">
              <select
                value={cfg.finishtype ?? 'soft'}
                onChange={(e) => set('finishtype', e.target.value as BookPodConfig['finishtype'])}
                className="w-full px-3 py-2 border rounded-lg"
              >
                {BOOKPOD_FINISHES.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </Field>
            <Field label="רוחב (ס״מ, 10.5–22)">
              <input
                type="number"
                step={0.1}
                min={10.5}
                max={22.0}
                value={cfg.width ?? 15.0}
                onChange={(e) => set('width', parseFloat(e.target.value) || null)}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </Field>
            <Field label="גובה (ס״מ, 14.8–29.7)">
              <input
                type="number"
                step={0.1}
                min={14.8}
                max={29.7}
                value={cfg.height ?? 22.0}
                onChange={(e) => set('height', parseFloat(e.target.value) || null)}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </Field>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!cfg.bleed}
                onChange={(e) => set('bleed', e.target.checked)}
                className="w-4 h-4"
              />
              הגדרת bleed (גלישת הדפסה)
            </label>
          </div>
        </div>
      )}
    </div>
  )
}

interface BookLayoutConfigSectionProps {
  productId: string
  value: BookLayoutConfig | null
  onChange: (next: BookLayoutConfig) => void
}

export function BookLayoutConfigSection({
  productId,
  value,
  onChange,
}: BookLayoutConfigSectionProps): JSX.Element {
  const [open, setOpen] = useState(false)
  const { handleError } = useErrorHandler()
  const cfg = value ?? EMPTY_BOOK_LAYOUT_CONFIG
  const fontFileRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)

  const updateFont = (idx: number, patch: Partial<BookFontDefinition>): void => {
    const next = cfg.fonts.map((f, i) => (i === idx ? { ...f, ...patch } : f))
    onChange({ ...cfg, fonts: next })
  }
  const removeFont = (idx: number): void =>
    onChange({ ...cfg, fonts: cfg.fonts.filter((_, i) => i !== idx) })

  const handleFontUpload = async (file: File): Promise<void> => {
    setUploading(true)
    try {
      const url = await uploadBookFont(productId, file)
      const family = file.name.replace(/\.[^.]+$/, '')
      onChange({
        ...cfg,
        fonts: [
          ...cfg.fonts,
          { family, url, weight: '400', style: 'normal' },
        ],
      })
    } catch (err) {
      handleError(err)
    } finally {
      setUploading(false)
    }
  }

  const setMatter = (which: 'front_matter_html' | 'back_matter_html', text: string | null): void =>
    onChange({ ...cfg, [which]: text })

  return (
    <div className="border-t pt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-between w-full text-sm font-semibold text-amber-700"
      >
        <span>🎨 תבנית ספר מתקדמת (גופנים, מספור, עמודי פתיחה/סיום)</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="mt-3 space-y-4">
          {/* Fonts */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">גופנים מותאמים אישית</label>
              <label className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded cursor-pointer hover:bg-amber-200">
                {uploading ? 'מעלה...' : 'העלה גופן'}
                <input
                  ref={fontFileRef}
                  type="file"
                  accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void handleFontUpload(file)
                    e.target.value = ''
                  }}
                />
              </label>
            </div>
            <p className="text-xs text-gray-500 mb-2">
              קבצי .woff2 / .woff / .ttf / .otf (עד 10MB). האנקור{' '}
              <code className="bg-gray-100 px-1 rounded">{'<!-- @binat:fonts -->'}</code>{' '}
              בתבנית ה-HTML יוחלף בהצהרות @font-face. אם האנקור חסר, ההזרקה תתבצע אוטומטית בתוך &lt;head&gt;.
            </p>
            {cfg.fonts.length === 0 && (
              <p className="text-xs text-gray-400 italic">לא הוגדרו גופנים מותאמים.</p>
            )}
            <div className="space-y-2">
              {cfg.fonts.map((font, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-white border rounded-lg p-2">
                  <input
                    type="text"
                    placeholder="שם משפחה"
                    value={font.family}
                    onChange={(e) => updateFont(idx, { family: e.target.value })}
                    className="col-span-3 px-2 py-1 border rounded text-sm"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="weight (400)"
                    value={font.weight ?? ''}
                    onChange={(e) => updateFont(idx, { weight: e.target.value || null })}
                    className="col-span-2 px-2 py-1 border rounded text-sm"
                  />
                  <select
                    value={font.style ?? 'normal'}
                    onChange={(e) => updateFont(idx, { style: e.target.value as BookFontDefinition['style'] })}
                    className="col-span-2 px-2 py-1 border rounded text-sm"
                  >
                    <option value="normal">normal</option>
                    <option value="italic">italic</option>
                    <option value="oblique">oblique</option>
                  </select>
                  <input
                    type="text"
                    dir="ltr"
                    value={font.url}
                    onChange={(e) => updateFont(idx, { url: e.target.value })}
                    className="col-span-4 px-2 py-1 border rounded text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => removeFont(idx)}
                    className="col-span-1 text-xs text-red-500 hover:text-red-700"
                  >
                    הסר
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Page numbers */}
          <div className="border-t pt-3">
            <label className="flex items-center gap-2 text-sm font-medium mb-2">
              <input
                type="checkbox"
                checked={cfg.page_numbers.enabled}
                onChange={(e) =>
                  onChange({
                    ...cfg,
                    page_numbers: { ...cfg.page_numbers, enabled: e.target.checked },
                  })
                }
                className="w-4 h-4"
              />
              הפעל מספור עמודים
            </label>
            {cfg.page_numbers.enabled && (
              <div className="grid grid-cols-3 gap-3">
                <Field label="פורמט מספור">
                  <select
                    value={cfg.page_numbers.format}
                    onChange={(e) =>
                      onChange({
                        ...cfg,
                        page_numbers: {
                          ...cfg.page_numbers,
                          format: e.target.value as BookLayoutConfig['page_numbers']['format'],
                        },
                      })
                    }
                    className="w-full px-2 py-1 border rounded text-sm"
                  >
                    {PAGE_NUMBER_FORMATS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </Field>
                <Field label="התחל ממספר">
                  <input
                    type="number"
                    min={1}
                    value={cfg.page_numbers.start_from_page}
                    onChange={(e) =>
                      onChange({
                        ...cfg,
                        page_numbers: {
                          ...cfg.page_numbers,
                          start_from_page: Math.max(1, parseInt(e.target.value) || 1),
                        },
                      })
                    }
                    className="w-full px-2 py-1 border rounded text-sm"
                  />
                </Field>
                <Field label="מיקום">
                  <select
                    value={cfg.page_numbers.position}
                    onChange={(e) =>
                      onChange({
                        ...cfg,
                        page_numbers: {
                          ...cfg.page_numbers,
                          position: e.target.value as BookLayoutConfig['page_numbers']['position'],
                        },
                      })
                    }
                    className="w-full px-2 py-1 border rounded text-sm"
                  >
                    {PAGE_NUMBER_POSITIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </Field>
              </div>
            )}
            <p className="text-xs text-gray-500 mt-1">
              האנקור <code className="bg-gray-100 px-1 rounded">{'<!-- @binat:page-numbers -->'}</code> יוחלף ב-CSS מתאים, אחרת יוזרק אוטומטית ב-&lt;head&gt;.
            </p>
          </div>

          {/* Front matter */}
          <MatterEditor
            label="עמודי פתיחה (front matter)"
            anchor="<!-- @binat:front-matter -->"
            value={cfg.front_matter_html}
            onChange={(text) => setMatter('front_matter_html', text)}
          />

          {/* Back matter */}
          <MatterEditor
            label="עמודי סיום (back matter)"
            anchor="<!-- @binat:back-matter -->"
            value={cfg.back_matter_html}
            onChange={(text) => setMatter('back_matter_html', text)}
          />
        </div>
      )}
    </div>
  )
}

// ── Internal helpers ────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }): JSX.Element {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      {children}
    </div>
  )
}

function MatterEditor({
  label,
  anchor,
  value,
  onChange,
}: {
  label: string
  anchor: string
  value: string | null
  onChange: (text: string | null) => void
}): JSX.Element {
  return (
    <div className="border-t pt-3">
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-medium">{label}</label>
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
              reader.onload = (ev) => onChange((ev.target?.result as string) || null)
              reader.readAsText(file)
              e.target.value = ''
            }}
          />
        </label>
      </div>
      <p className="text-xs text-gray-500 mb-1">
        אנקור: <code className="bg-gray-100 px-1 rounded">{anchor}</code>. אם חסר, יוזרק אוטומטית.
      </p>
      <textarea
        dir="ltr"
        rows={4}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
        placeholder="<section>...</section>"
        className="w-full px-3 py-2 border rounded-lg font-mono text-xs"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="text-xs text-red-500 hover:text-red-700 mt-1"
        >
          נקה
        </button>
      )}
    </div>
  )
}
