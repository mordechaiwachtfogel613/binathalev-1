import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  listAffiliates,
  createAffiliate,
  updateAffiliate,
  deleteAffiliate,
  getAffiliateStats,
  getAffiliateReferrals,
  createAffiliateCoupon,
  type Affiliate,
  type CreateAffiliateRequest,
} from '@/api/admin/affiliates'
import { useState } from 'react'
import {
  UserPlus,
  Plus,
  Edit3,
  Trash2,
  ChevronDown,
  ChevronUp,
  Ticket,
  TrendingUp,
  Users,
  DollarSign,
} from 'lucide-react'
import type { CreateAffiliateCouponRequest } from '@/api/admin/affiliates'

function AffiliateForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<CreateAffiliateRequest>
  onSubmit: (data: CreateAffiliateRequest) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState<CreateAffiliateRequest>({
    name: initial?.name ?? '',
    email: initial?.email ?? '',
    company: initial?.company ?? '',
    commission_percent: initial?.commission_percent ?? undefined,
    notes: initial?.notes ?? '',
    is_active: initial?.is_active ?? true,
  })

  return (
    <div className="bg-white rounded-lg shadow p-6 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">שם *</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">אימייל *</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">חברה</label>
          <input
            type="text"
            value={form.company ?? ''}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">אחוז עמלה</label>
          <input
            type="number"
            step="0.01"
            value={form.commission_percent ?? ''}
            onChange={(e) => setForm({ ...form, commission_percent: e.target.value ? Number(e.target.value) : undefined })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">הערות</label>
          <textarea
            value={form.notes ?? ''}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            rows={2}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            פעיל
          </label>
        </div>
      </div>
      <div className="flex gap-2 justify-end pt-2">
        <button onClick={onCancel} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">ביטול</button>
        <button
          onClick={() => onSubmit(form)}
          disabled={!form.name || !form.email}
          className="px-4 py-2 text-sm text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          שמור
        </button>
      </div>
    </div>
  )
}

type AffiliateCouponDiscountType = CreateAffiliateCouponRequest['discount_type']

const AFFILIATE_DISCOUNT_TYPE_LABELS: Record<AffiliateCouponDiscountType, string> = {
  percentage: 'אחוז הנחה',
  fixed_amount: 'סכום קבוע',
  override_price: 'מחיר מיוחד',
  package: 'חבילת אבחונים',
}

function CreateCouponModal({
  affiliateId,
  onClose,
}: {
  affiliateId: string
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<CreateAffiliateCouponRequest>({
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: undefined,
    package_diagnostics_count: undefined,
    package_validity_days: undefined,
    max_redemptions: undefined,
    max_per_user: 1,
    min_order_amount_cents: 0,
    stackable: false,
    new_users_only: false,
    applies_to_subscriptions: false,
    valid_until: undefined,
    is_active: true,
  })

  const isPackage = form.discount_type === 'package'

  const mutation = useMutation({
    mutationFn: () => createAffiliateCoupon(affiliateId, form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-affiliates'] })
      onClose()
    },
  })

  return (
    <div className="bg-indigo-50 rounded-lg p-4 space-y-4">
      <h4 className="font-semibold text-sm text-indigo-900 flex items-center gap-2">
        <Ticket className="w-4 h-4" />
        יצירת קופון לשותף
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Code */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">קוד קופון *</label>
          <input
            type="text"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            placeholder="PARTNER25"
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>

        {/* Discount Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">סוג הנחה *</label>
          <select
            value={form.discount_type}
            onChange={(e) => setForm({ ...form, discount_type: e.target.value as AffiliateCouponDiscountType })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          >
            {Object.entries(AFFILIATE_DISCOUNT_TYPE_LABELS).map(([val, label]) => (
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
        <button onClick={onClose} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">ביטול</button>
        <button
          onClick={() => mutation.mutate()}
          disabled={!form.code}
          className="px-4 py-2 text-sm text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          צור קופון
        </button>
      </div>
    </div>
  )
}

function AffiliateDetail({ affiliate }: { affiliate: Affiliate }) {
  const [showCouponForm, setShowCouponForm] = useState(false)

  const { data: stats } = useQuery({
    queryKey: ['admin-affiliate-stats', affiliate.id],
    queryFn: () => getAffiliateStats(affiliate.id),
  })

  const { data: referrals } = useQuery({
    queryKey: ['admin-affiliate-referrals', affiliate.id],
    queryFn: () => getAffiliateReferrals(affiliate.id, { limit: 10 }),
  })

  return (
    <div className="space-y-4 p-4 bg-gray-50">
      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white rounded-lg p-3 text-center">
            <Users className="w-4 h-4 text-blue-500 mx-auto mb-1" />
            <p className="text-lg font-bold">{stats.total_referrals}</p>
            <p className="text-xs text-gray-500">הפניות</p>
          </div>
          <div className="bg-white rounded-lg p-3 text-center">
            <TrendingUp className="w-4 h-4 text-green-500 mx-auto mb-1" />
            <p className="text-lg font-bold">{stats.total_orders}</p>
            <p className="text-xs text-gray-500">הזמנות</p>
          </div>
          <div className="bg-white rounded-lg p-3 text-center">
            <DollarSign className="w-4 h-4 text-emerald-500 mx-auto mb-1" />
            <p className="text-lg font-bold">₪{(stats.total_revenue_cents / 100).toFixed(0)}</p>
            <p className="text-xs text-gray-500">הכנסות</p>
          </div>
          <div className="bg-white rounded-lg p-3 text-center">
            <Ticket className="w-4 h-4 text-purple-500 mx-auto mb-1" />
            <p className="text-lg font-bold">{stats.active_coupons_count}</p>
            <p className="text-xs text-gray-500">קופונים פעילים</p>
          </div>
        </div>
      )}

      {/* Create coupon button */}
      {!showCouponForm && (
        <button
          onClick={() => setShowCouponForm(true)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200"
        >
          <Plus className="w-3.5 h-3.5" />
          צור קופון לשותף
        </button>
      )}
      {showCouponForm && (
        <CreateCouponModal affiliateId={affiliate.id} onClose={() => setShowCouponForm(false)} />
      )}

      {/* Referrals */}
      {referrals && referrals.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-2">הפניות אחרונות</h4>
          <div className="space-y-1">
            {referrals.map((r) => (
              <div key={r.id} className="flex items-center gap-3 text-sm text-gray-600">
                <span>{r.referred_user_email ?? r.referred_user_id.slice(0, 8)}</span>
                {r.coupon_code && (
                  <>
                    <span className="text-gray-400">•</span>
                    <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">{r.coupon_code}</code>
                  </>
                )}
                {r.order_amount_cents != null && (
                  <>
                    <span className="text-gray-400">•</span>
                    <span>₪{(r.order_amount_cents / 100).toFixed(0)}</span>
                  </>
                )}
                <span className="text-gray-400">•</span>
                <span className="text-gray-400">{new Date(r.created_at).toLocaleDateString('he-IL')}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function AffiliatesPage() {
  const queryClient = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const { data: affiliates = [], isLoading } = useQuery({
    queryKey: ['admin-affiliates'],
    queryFn: () => listAffiliates(),
  })

  const createMutation = useMutation({
    mutationFn: createAffiliate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-affiliates'] })
      setShowCreate(false)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => updateAffiliate(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-affiliates'] })
      setEditingId(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteAffiliate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-affiliates'] }),
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">שותפים</h1>
          <p className="text-gray-600 mt-1">ניהול שותפים (Affiliates) ומעקב הפניות</p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setEditingId(null) }}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
        >
          <UserPlus className="w-4 h-4" />
          שותף חדש
        </button>
      </div>

      {showCreate && (
        <AffiliateForm
          onSubmit={(data) => createMutation.mutate(data)}
          onCancel={() => setShowCreate(false)}
        />
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-indigo-600">{affiliates.length}</p>
          <p className="text-sm text-gray-600">סה״כ שותפים</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-green-600">{affiliates.filter((a) => a.is_active).length}</p>
          <p className="text-sm text-gray-600">פעילים</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-purple-600">
            {affiliates.reduce((sum, a) => sum + a.total_referrals, 0)}
          </p>
          <p className="text-sm text-gray-600">סה״כ הפניות</p>
        </div>
      </div>

      {/* Affiliates list */}
      {isLoading ? (
        <div className="text-center text-gray-600 py-8">טוען...</div>
      ) : affiliates.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
          אין שותפים עדיין. לחצו על "שותף חדש" כדי להתחיל.
        </div>
      ) : (
        <div className="space-y-3">
          {affiliates.map((affiliate) => (
            <div key={affiliate.id} className="bg-white rounded-lg shadow overflow-hidden">
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold ${affiliate.is_active ? 'bg-indigo-500' : 'bg-gray-400'}`}>
                    {affiliate.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">{affiliate.name}</h3>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <span dir="ltr">{affiliate.email}</span>
                      {affiliate.company && (
                        <>
                          <span className="text-gray-300">•</span>
                          <span>{affiliate.company}</span>
                        </>
                      )}
                      {affiliate.commission_percent != null && (
                        <>
                          <span className="text-gray-300">•</span>
                          <span>{affiliate.commission_percent}% עמלה</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">{affiliate.total_referrals} הפניות</span>
                  <span className="text-sm text-gray-500">{affiliate.active_coupons_count} קופונים</span>
                  <button onClick={() => setExpandedId(expandedId === affiliate.id ? null : affiliate.id)} className="p-1.5 text-gray-400 hover:text-gray-600">
                    {expandedId === affiliate.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  <button onClick={() => { setEditingId(affiliate.id); setShowCreate(false) }} className="p-1.5 text-gray-400 hover:text-blue-600">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => { if (confirm(`למחוק את השותף "${affiliate.name}"?`)) deleteMutation.mutate(affiliate.id) }}
                    className="p-1.5 text-gray-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {editingId === affiliate.id && (
                <div className="border-t p-4">
                  <AffiliateForm
                    initial={affiliate}
                    onSubmit={(data) => updateMutation.mutate({ id: affiliate.id, data })}
                    onCancel={() => setEditingId(null)}
                  />
                </div>
              )}

              {expandedId === affiliate.id && (
                <div className="border-t">
                  <AffiliateDetail affiliate={affiliate} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
