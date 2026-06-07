import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  listCoupons,
  getCouponRedemptions,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  type Coupon,
  type CreateCouponRequest,
  type CouponDiscountType,
} from '@/api/admin/coupons'
import { useState } from 'react'
import {
  Plus,
  Search,
  Trash2,
  Edit3,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Users,
  Percent,
  DollarSign,
  Package,
  Tag,
} from 'lucide-react'

const DISCOUNT_TYPE_LABELS: Record<CouponDiscountType, string> = {
  percentage: 'אחוז הנחה',
  fixed_amount: 'סכום קבוע',
  override_price: 'מחיר מיוחד',
  package: 'חבילת אבחונים',
}

const DISCOUNT_TYPE_ICONS: Record<CouponDiscountType, React.ComponentType<{ className?: string }>> = {
  percentage: Percent,
  fixed_amount: DollarSign,
  override_price: Tag,
  package: Package,
}

function formatDiscountValue(coupon: Coupon): string {
  switch (coupon.discount_type) {
    case 'percentage':
      return `${(coupon.discount_value ?? 0) / 100}%`
    case 'fixed_amount':
      return `₪${((coupon.discount_value ?? 0) / 100).toFixed(0)}`
    case 'override_price':
      return `₪${((coupon.discount_value ?? 0) / 100).toFixed(0)} (מחיר קבוע)`
    case 'package':
      return `${coupon.package_diagnostics_count ?? 0} אבחונים / ${coupon.package_validity_days ?? 0} ימים`
    default:
      return '-'
  }
}

function CouponForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<CreateCouponRequest>
  onSubmit: (data: CreateCouponRequest) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState<CreateCouponRequest>({
    code: initial?.code ?? '',
    description: initial?.description ?? '',
    discount_type: initial?.discount_type ?? 'percentage',
    discount_value: initial?.discount_value ?? undefined,
    package_diagnostics_count: initial?.package_diagnostics_count ?? undefined,
    package_validity_days: initial?.package_validity_days ?? undefined,
    max_redemptions: initial?.max_redemptions ?? undefined,
    max_per_user: initial?.max_per_user ?? 1,
    min_order_amount_cents: initial?.min_order_amount_cents ?? 0,
    stackable: initial?.stackable ?? false,
    new_users_only: initial?.new_users_only ?? false,
    applies_to_subscriptions: initial?.applies_to_subscriptions ?? false,
    valid_until: initial?.valid_until ?? undefined,
    is_active: initial?.is_active ?? true,
  })

  const isPackage = form.discount_type === 'package'

  return (
    <div className="bg-white rounded-lg shadow p-6 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Code */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">קוד קופון *</label>
          <input
            type="text"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            placeholder="SUMMER25"
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>

        {/* Discount Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">סוג הנחה *</label>
          <select
            value={form.discount_type}
            onChange={(e) => setForm({ ...form, discount_type: e.target.value as CouponDiscountType })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          >
            {Object.entries(DISCOUNT_TYPE_LABELS).map(([val, label]) => (
              <option key={val} value={val}>{label}</option>
            ))}
          </select>
        </div>

        {/* Discount Value (not for package) */}
        {!isPackage && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {form.discount_type === 'percentage' ? 'אחוז (x100, למשל 2500 = 25%)' : 'סכום באגורות'}
            </label>
            <input
              type="number"
              value={form.discount_value ?? ''}
              onChange={(e) => setForm({ ...form, discount_value: e.target.value ? Number(e.target.value) : undefined })}
              className="w-full border rounded-lg px-3 py-2 text-sm"
              dir="ltr"
            />
          </div>
        )}

        {/* Package fields */}
        {isPackage && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">מספר אבחונים בחבילה</label>
              <input
                type="number"
                value={form.package_diagnostics_count ?? ''}
                onChange={(e) => setForm({ ...form, package_diagnostics_count: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">תוקף (ימים)</label>
              <input
                type="number"
                value={form.package_validity_days ?? ''}
                onChange={(e) => setForm({ ...form, package_validity_days: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
                dir="ltr"
              />
            </div>
          </>
        )}

        {/* Description */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">תיאור</label>
          <input
            type="text"
            value={form.description ?? ''}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>

        {/* Limits */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">מקסימום מימושים (ריק = ללא הגבלה)</label>
          <input
            type="number"
            value={form.max_redemptions ?? ''}
            onChange={(e) => setForm({ ...form, max_redemptions: e.target.value ? Number(e.target.value) : undefined })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">מקסימום למשתמש</label>
          <input
            type="number"
            value={form.max_per_user ?? 1}
            onChange={(e) => setForm({ ...form, max_per_user: Number(e.target.value) })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>

        {/* Valid until */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">תוקף עד (ריק = ללא הגבלה)</label>
          <input
            type="datetime-local"
            value={form.valid_until ? form.valid_until.slice(0, 16) : ''}
            onChange={(e) => setForm({ ...form, valid_until: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>

        {/* Flags */}
        <div className="flex flex-wrap items-center gap-4 md:col-span-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.stackable} onChange={(e) => setForm({ ...form, stackable: e.target.checked })} />
            ניתן לשילוב עם קופונים אחרים
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.new_users_only} onChange={(e) => setForm({ ...form, new_users_only: e.target.checked })} />
            משתמשים חדשים בלבד
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.applies_to_subscriptions} onChange={(e) => setForm({ ...form, applies_to_subscriptions: e.target.checked })} />
            חל על מנויים
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            פעיל
          </label>
        </div>
      </div>

      <div className="flex gap-2 justify-end pt-2">
        <button onClick={onCancel} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
          ביטול
        </button>
        <button
          onClick={() => onSubmit(form)}
          disabled={!form.code}
          className="px-4 py-2 text-sm text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          שמור
        </button>
      </div>
    </div>
  )
}

export default function CouponsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  const { data: coupons = [], isLoading } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: () => listCoupons(),
  })

  const { data: redemptions } = useQuery({
    queryKey: ['admin-coupon-redemptions', expandedId],
    queryFn: () => getCouponRedemptions(expandedId!, { limit: 20 }),
    enabled: !!expandedId,
  })

  const createMutation = useMutation({
    mutationFn: createCoupon,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] })
      setShowCreate(false)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => updateCoupon(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] })
      setEditingId(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteCoupon,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-coupons'] }),
  })

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    setCopiedCode(code)
    setTimeout(() => setCopiedCode(null), 2000)
  }

  const filtered = coupons.filter(
    (c) =>
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      (c.description ?? '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">קופונים</h1>
          <p className="text-gray-600 mt-1">ניהול קופונים, הנחות וחבילות</p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setEditingId(null) }}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
        >
          <Plus className="w-4 h-4" />
          קופון חדש
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <CouponForm
          onSubmit={(data) => createMutation.mutate(data)}
          onCancel={() => setShowCreate(false)}
        />
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="חיפוש לפי קוד או תיאור..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full border rounded-lg pr-10 pl-3 py-2 text-sm"
        />
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-indigo-600">{coupons.length}</p>
          <p className="text-sm text-gray-600">סה״כ קופונים</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-green-600">{coupons.filter((c) => c.is_active).length}</p>
          <p className="text-sm text-gray-600">פעילים</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-purple-600">
            {coupons.reduce((sum, c) => sum + c.total_redemptions, 0)}
          </p>
          <p className="text-sm text-gray-600">סה״כ מימושים</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-orange-600">
            {coupons.filter((c) => c.discount_type === 'package').length}
          </p>
          <p className="text-sm text-gray-600">חבילות</p>
        </div>
      </div>

      {/* Coupons table */}
      {isLoading ? (
        <div className="flex items-center justify-center h-32 text-gray-600">טוען...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
          {search ? 'לא נמצאו קופונים התואמים לחיפוש' : 'אין קופונים עדיין. לחצו על "קופון חדש" כדי להתחיל.'}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">קוד</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">סוג</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">ערך</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">מימושים</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">סטטוס</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">תוקף</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">פעולות</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((coupon) => {
                const TypeIcon = DISCOUNT_TYPE_ICONS[coupon.discount_type]
                const isExpired = coupon.valid_until && new Date(coupon.valid_until) < new Date()
                const isExpanded = expandedId === coupon.id

                return (
                  <>
                    <tr key={coupon.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <code className="bg-gray-100 px-2 py-0.5 rounded text-sm font-mono">{coupon.code}</code>
                          <button
                            onClick={() => handleCopyCode(coupon.code)}
                            className="text-gray-400 hover:text-gray-600"
                            title="העתק קוד"
                          >
                            {copiedCode === coupon.code ? (
                              <Check className="w-3.5 h-3.5 text-green-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        {coupon.description && (
                          <p className="text-xs text-gray-500 mt-0.5">{coupon.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-sm">
                          <TypeIcon className="w-4 h-4 text-gray-400" />
                          {DISCOUNT_TYPE_LABELS[coupon.discount_type]}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">{formatDiscountValue(coupon)}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className="font-medium">{coupon.total_redemptions}</span>
                        {coupon.max_redemptions && (
                          <span className="text-gray-400"> / {coupon.max_redemptions}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isExpired ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                            פג תוקף
                          </span>
                        ) : coupon.is_active ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                            פעיל
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                            לא פעיל
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {coupon.valid_until
                          ? new Date(coupon.valid_until).toLocaleDateString('he-IL')
                          : 'ללא הגבלה'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : coupon.id)}
                            className="p-1.5 text-gray-400 hover:text-gray-600 rounded"
                            title="מימושים"
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => {
                              setEditingId(coupon.id)
                              setShowCreate(false)
                            }}
                            className="p-1.5 text-gray-400 hover:text-blue-600 rounded"
                            title="עריכה"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`למחוק את הקופון ${coupon.code}?`))
                                deleteMutation.mutate(coupon.id)
                            }}
                            className="p-1.5 text-gray-400 hover:text-red-600 rounded"
                            title="מחיקה"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Expanded: edit form */}
                    {editingId === coupon.id && (
                      <tr key={`edit-${coupon.id}`}>
                        <td colSpan={7} className="px-4 py-4 bg-gray-50">
                          <CouponForm
                            initial={coupon}
                            onSubmit={(data) => updateMutation.mutate({ id: coupon.id, data })}
                            onCancel={() => setEditingId(null)}
                          />
                        </td>
                      </tr>
                    )}

                    {/* Expanded: redemptions */}
                    {isExpanded && (
                      <tr key={`details-${coupon.id}`}>
                        <td colSpan={7} className="px-4 py-4 bg-blue-50">
                          <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                            <Users className="w-4 h-4" />
                            מימושים אחרונים
                          </h4>
                          {redemptions && redemptions.length > 0 ? (
                            <div className="space-y-1">
                              {redemptions.map((r) => (
                                <div key={r.id} className="flex items-center gap-3 text-sm text-gray-600">
                                  <span>{r.user_email ?? r.user_id.slice(0, 8)}</span>
                                  <span className="text-gray-400">•</span>
                                  <span>₪{(r.discount_applied_cents / 100).toFixed(0)} הנחה</span>
                                  <span className="text-gray-400">•</span>
                                  <span>{new Date(r.redeemed_at).toLocaleDateString('he-IL')}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500">אין מימושים עדיין</p>
                          )}
                        </td>
                      </tr>
                    )}
                  </>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
