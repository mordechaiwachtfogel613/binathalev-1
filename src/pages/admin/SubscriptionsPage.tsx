import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import {
  listPlans,
  createPlan,
  updatePlan,
  deletePlan,
  listSubscriptions,
  assignSubscription,
  type CreatePlanRequest,
  type AssignSubscriptionRequest,
  type SubscriptionPlan,
} from '@/api/admin/subscriptions'
import { getUsers, type UserListItem } from '@/api/admin/users'
import { useState, useEffect, useRef } from 'react'
import {
  Plus,
  Edit3,
  Trash2,
  Infinity,
  Check,
  X,
  UserPlus,
  Search,
  Loader2,
} from 'lucide-react'

function PlanForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<CreatePlanRequest>
  onSubmit: (data: CreatePlanRequest) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState<CreatePlanRequest>({
    name: initial?.name ?? '',
    slug: initial?.slug ?? '',
    description: initial?.description ?? '',
    monthly_price_cents: initial?.monthly_price_cents ?? 0,
    prices: initial?.prices ?? null,
    diagnostics_per_month: initial?.diagnostics_per_month ?? 1,
    stripe_price_id: initial?.stripe_price_id ?? undefined,
    features: initial?.features ?? [],
    sort_order: initial?.sort_order ?? 0,
    is_active: initial?.is_active ?? true,
  })
  const [featureInput, setFeatureInput] = useState('')

  const addFeature = () => {
    if (featureInput.trim()) {
      setForm({ ...form, features: [...(form.features ?? []), featureInput.trim()] })
      setFeatureInput('')
    }
  }

  const removeFeature = (idx: number) => {
    setForm({ ...form, features: (form.features ?? []).filter((_, i) => i !== idx) })
  }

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
          <label className="block text-sm font-medium text-gray-700 mb-1">Slug *</label>
          <input
            type="text"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">מחיר חודשי בשקלים (אגורות) *</label>
          <input
            type="number"
            value={form.monthly_price_cents}
            onChange={(e) => {
              const v = Number(e.target.value)
              setForm({ ...form, monthly_price_cents: v, prices: { ...(form.prices ?? {}), ILS: v } })
            }}
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
          <p className="text-xs text-gray-400 mt-0.5">₪{(form.monthly_price_cents / 100).toFixed(0)} לחודש</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">מחיר חודשי בדולרים (סנטים)</label>
          <input
            type="number"
            value={form.prices?.USD ?? ''}
            onChange={(e) => {
              const v = e.target.value === '' ? undefined : Number(e.target.value)
              const newPrices: Record<string, number> = { ...(form.prices ?? {}), ILS: form.monthly_price_cents }
              if (v !== undefined) newPrices.USD = v; else delete newPrices.USD
              setForm({ ...form, prices: newPrices })
            }}
            placeholder="לדוגמה: 2900"
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
          <p className="text-xs text-gray-400 mt-0.5">
            {form.prices?.USD ? `$${(form.prices.USD / 100).toFixed(0)} / month` : 'לא הוגדר – יוצג מחיר בשקלים'}
          </p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">אבחונים לחודש (-1 = ללא הגבלה)</label>
          <input
            type="number"
            value={form.diagnostics_per_month}
            onChange={(e) => setForm({ ...form, diagnostics_per_month: Number(e.target.value) })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Stripe Price ID</label>
          <input
            type="text"
            value={form.stripe_price_id ?? ''}
            onChange={(e) => setForm({ ...form, stripe_price_id: e.target.value || undefined })}
            placeholder="price_xxxx"
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">סדר מיון</label>
          <input
            type="number"
            value={form.sort_order}
            onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
            dir="ltr"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">תיאור</label>
          <input
            type="text"
            value={form.description ?? ''}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        {/* Features */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">תכונות</label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={featureInput}
              onChange={(e) => setFeatureInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature())}
              placeholder="הוסף תכונה..."
              className="flex-1 border rounded-lg px-3 py-2 text-sm"
            />
            <button onClick={addFeature} className="px-3 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200">+</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(form.features ?? []).map((f, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">
                {f}
                <button onClick={() => removeFeature(i)} className="hover:text-red-600"><X className="w-3 h-3" /></button>
              </span>
            ))}
          </div>
        </div>
        <div className="md:col-span-2">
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
          disabled={!form.name || !form.slug}
          className="px-4 py-2 text-sm text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          שמור
        </button>
      </div>
    </div>
  )
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  active: { label: 'פעיל', color: 'bg-green-100 text-green-700' },
  past_due: { label: 'באיחור', color: 'bg-yellow-100 text-yellow-700' },
  cancelled: { label: 'בוטל', color: 'bg-gray-100 text-gray-600' },
  expired: { label: 'פג תוקף', color: 'bg-red-100 text-red-700' },
}

/* ─── User Search Picker ──────────────────────────── */
function UserSearchPicker({ onSelect }: { onSelect: (user: UserListItem) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<UserListItem[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    if (!query.trim() || query.length < 2) { setResults([]); return }
    setLoading(true)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await getUsers({ search: query, page_size: 8 })
        const items = Array.isArray(res) ? res : (res as any).items ?? []
        setResults(items)
        setOpen(true)
      } catch { setResults([]) }
      finally { setLoading(false) }
    }, 350)
    return () => clearTimeout(debounceRef.current)
  }, [query])

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="חפש לפי אימייל או שם..."
          className="w-full px-3 py-2 pr-9 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        {loading && <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" />}
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {results.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => { onSelect(u); setQuery(u.email || u.full_name || ''); setOpen(false) }}
              className="w-full text-right px-3 py-2 hover:bg-indigo-50 text-sm flex flex-col"
            >
              <span className="font-medium text-gray-900">{u.full_name || 'ללא שם'}</span>
              <span className="text-gray-500 text-xs">{u.email}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Assign Subscription Form ──────────────────── */
function AssignSubscriptionForm({
  plans,
  onSubmit,
  onCancel,
}: {
  plans: SubscriptionPlan[]
  onSubmit: (data: AssignSubscriptionRequest) => void
  onCancel: () => void
}) {
  const [userId, setUserId] = useState('')
  const [selectedUser, setSelectedUser] = useState<UserListItem | null>(null)
  const [planId, setPlanId] = useState(plans[0]?.id ?? '')
  const [months, setMonths] = useState(1)
  const [couponCode, setCouponCode] = useState('')

  const activePlans = plans.filter((p) => p.is_active)

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 space-y-4">
      <h3 className="text-sm font-bold text-blue-900 flex items-center gap-2">
        <UserPlus className="w-4 h-4" />
        שייך מנוי למשתמש
      </h3>

      {/* User search */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">משתמש</label>
        <UserSearchPicker
          onSelect={(u) => { setUserId(u.id); setSelectedUser(u) }}
        />
        {selectedUser && (
          <p className="text-xs text-green-700 mt-1">
            ✓ {selectedUser.full_name || selectedUser.email} ({selectedUser.email})
          </p>
        )}
      </div>

      {/* Plan */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">תוכנית מנוי</label>
        <select
          value={planId}
          onChange={(e) => setPlanId(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
        >
          {activePlans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — ₪{(p.monthly_price_cents / 100).toFixed(0)}/חודש ({p.diagnostics_per_month === -1 ? 'ללא הגבלה' : `${p.diagnostics_per_month} אבחונים`})
            </option>
          ))}
        </select>
      </div>

      {/* Months */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">משך (חודשים)</label>
        <input
          type="number"
          min={1}
          max={24}
          value={months}
          onChange={(e) => setMonths(Number(e.target.value))}
          className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
      </div>

      {/* Coupon code (optional) */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">קוד קופון (אופציונלי)</label>
        <input
          type="text"
          value={couponCode}
          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
          placeholder="COUPON2026"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
      </div>

      <div className="flex gap-2 pt-2">
        <button
          onClick={() => {
            if (!userId || !planId) return
            onSubmit({
              user_id: userId,
              plan_id: planId,
              months,
              ...(couponCode ? { coupon_code: couponCode } : {}),
            })
          }}
          disabled={!userId || !planId}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          שייך מנוי
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200"
        >
          ביטול
        </button>
      </div>
    </div>
  )
}

export default function SubscriptionsPage() {
  const queryClient = useQueryClient()
  const { handleError } = useErrorHandler()
  const [showCreatePlan, setShowCreatePlan] = useState(false)
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null)
  const [tab, setTab] = useState<'plans' | 'subscribers'>('plans')
  const [showAssignForm, setShowAssignForm] = useState(false)

  const { data: plans = [], isLoading: plansLoading } = useQuery({
    queryKey: ['admin-subscription-plans'],
    queryFn: () => listPlans({ include_inactive: true }),
  })

  const { data: subscriptions = [], isLoading: subsLoading } = useQuery({
    queryKey: ['admin-subscriptions'],
    queryFn: () => listSubscriptions(),
    enabled: tab === 'subscribers',
  })

  const createPlanMutation = useMutation({
    mutationFn: createPlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subscription-plans'] })
      setShowCreatePlan(false)
    },
  })

  const updatePlanMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => updatePlan(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subscription-plans'] })
      setEditingPlanId(null)
    },
  })

  const deletePlanMutation = useMutation({
    mutationFn: deletePlan,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-subscription-plans'] }),
  })

  const assignMutation = useMutation({
    mutationFn: assignSubscription,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subscriptions'] })
      queryClient.invalidateQueries({ queryKey: ['admin-subscription-plans'] })
      setShowAssignForm(false)
    },
    onError: (err: unknown) => {
      handleError(err)
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">מנויים</h1>
          <p className="text-gray-600 mt-1">ניהול תוכניות מנוי ומנויים פעילים</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 max-w-xs">
        <button
          onClick={() => setTab('plans')}
          className={`flex-1 px-3 py-1.5 rounded text-sm font-medium ${tab === 'plans' ? 'bg-white shadow text-indigo-600' : 'text-gray-600'}`}
        >
          תוכניות
        </button>
        <button
          onClick={() => setTab('subscribers')}
          className={`flex-1 px-3 py-1.5 rounded text-sm font-medium ${tab === 'subscribers' ? 'bg-white shadow text-indigo-600' : 'text-gray-600'}`}
        >
          מנויים
        </button>
      </div>

      {/* Plans tab */}
      {tab === 'plans' && (
        <>
          <div className="flex justify-end">
            <button
              onClick={() => { setShowCreatePlan(true); setEditingPlanId(null) }}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
            >
              <Plus className="w-4 h-4" />
              תוכנית חדשה
            </button>
          </div>

          {showCreatePlan && (
            <PlanForm
              onSubmit={(data) => createPlanMutation.mutate(data)}
              onCancel={() => setShowCreatePlan(false)}
            />
          )}

          {plansLoading ? (
            <div className="text-center text-gray-600 py-8">טוען...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plans.map((plan) => (
                <div key={plan.id} className={`bg-white rounded-lg shadow p-6 border-2 ${plan.is_active ? 'border-transparent' : 'border-gray-200 opacity-60'}`}>
                  {editingPlanId === plan.id ? (
                    <PlanForm
                      initial={plan}
                      onSubmit={(data) => updatePlanMutation.mutate({ id: plan.id, data })}
                      onCancel={() => setEditingPlanId(null)}
                    />
                  ) : (
                    <>
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">{plan.name}</h3>
                          <p className="text-sm text-gray-500">{plan.slug}</p>
                        </div>
                        <div className="flex gap-1">
                          <button onClick={() => setEditingPlanId(plan.id)} className="p-1.5 text-gray-400 hover:text-blue-600">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => { if (confirm(`למחוק את התוכנית "${plan.name}"?`)) deletePlanMutation.mutate(plan.id) }}
                            className="p-1.5 text-gray-400 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-3xl font-bold text-indigo-600 mt-4">
                        ₪{(plan.monthly_price_cents / 100).toFixed(0)}
                        <span className="text-sm font-normal text-gray-400"> / חודש</span>
                        {plan.prices?.USD && (
                          <span className="text-sm font-normal text-gray-400 mr-2">
                            (${(plan.prices.USD / 100).toFixed(0)})
                          </span>
                        )}
                      </p>
                      <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                        {plan.diagnostics_per_month === -1 ? (
                          <><Infinity className="w-4 h-4" /> ללא הגבלה</>
                        ) : (
                          <>{plan.diagnostics_per_month} אבחונים לחודש</>
                        )}
                      </div>
                      {plan.description && (
                        <p className="mt-2 text-sm text-gray-500">{plan.description}</p>
                      )}
                      {plan.features && plan.features.length > 0 && (
                        <ul className="mt-3 space-y-1">
                          {plan.features.map((f, i) => (
                            <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                              <Check className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                              {f}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-4 flex items-center justify-between text-xs text-gray-400">
                        <span>{plan.is_active ? '✓ פעיל' : '✗ לא פעיל'}</span>
                        <span>{plan.active_subscribers} מנויים</span>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Subscribers tab */}
      {tab === 'subscribers' && (
        <>
          <div className="flex justify-end">
            <button
              onClick={() => setShowAssignForm(!showAssignForm)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
            >
              <UserPlus className="w-4 h-4" />
              שייך מנוי למשתמש
            </button>
          </div>

          {showAssignForm && (
            <AssignSubscriptionForm
              plans={plans}
              onSubmit={(data) => assignMutation.mutate(data)}
              onCancel={() => setShowAssignForm(false)}
            />
          )}

          {subsLoading ? (
          <div className="text-center text-gray-600 py-8">טוען...</div>
        ) : subscriptions.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
            אין מנויים עדיין
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">משתמש</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">תוכנית</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">סטטוס</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">אבחונים</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">תקופה</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {subscriptions.map((sub) => {
                  const statusInfo = STATUS_LABELS[sub.status] ?? { label: sub.status, color: 'bg-gray-100 text-gray-600' }
                  return (
                    <tr key={sub.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">{sub.user_email ?? sub.user_id.slice(0, 8)}</td>
                      <td className="px-4 py-3 text-sm font-medium">{sub.plan_name}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusInfo.color}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {sub.diagnostics_remaining === -1 ? '∞' : sub.diagnostics_remaining} נותרו
                        <span className="text-gray-400"> ({sub.diagnostics_used_this_period} נוצלו)</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {new Date(sub.current_period_start).toLocaleDateString('he-IL')} – {new Date(sub.current_period_end).toLocaleDateString('he-IL')}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        </>
      )}
    </div>
  )
}
