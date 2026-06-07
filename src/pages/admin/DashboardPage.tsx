import { useQuery } from '@tanstack/react-query'
import { getDashboardStats, getRunsByDay, getRevenueByDay } from '@/api/admin/dashboard'
import { 
  Users, 
  ShoppingCart, 
  PlayCircle, 
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  Database,
  Zap,
  Ticket,
  CreditCard,
  UserPlus,
  ArrowLeft,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ComponentType<{ className?: string }>
  color: string
}

function StatCard({ title, value, subtitle, icon: Icon, color }: StatCardProps) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-medium text-gray-600">{title}</h3>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {subtitle && (
        <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
      )}
    </div>
  )
}

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: getDashboardStats,
    staleTime: 2 * 60 * 1000,    // consider fresh for 2 minutes
    refetchInterval: 5 * 60 * 1000, // background refetch every 5 minutes (was 30s)
    refetchIntervalInBackground: false, // only while tab is active
  })

  const { data: runsByDay } = useQuery({
    queryKey: ['runs-by-day'],
    queryFn: () => getRunsByDay(30),
    staleTime: 5 * 60 * 1000,
  })

  const { data: revenueByDay } = useQuery({
    queryKey: ['revenue-by-day'],
    queryFn: () => getRevenueByDay(30),
    staleTime: 5 * 60 * 1000,
  })

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">טוען נתונים...</div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-red-600">שגיאה בטעינת נתונים</div>
      </div>
    )
  }

  const formatCurrency = (cents: number) => {
    return `₪${(cents / 100).toLocaleString('he-IL')}`
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">לוח בקרה</h1>
        <p className="text-gray-600 mt-1">סקירת מערכת ונתונים</p>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="סה״כ משתמשים"
          value={stats.total_users.toLocaleString('he-IL')}
          subtitle={`${stats.new_users_this_month} חדשים החודש`}
          icon={Users}
          color="text-blue-600"
        />
        <StatCard
          title="הזמנות"
          value={stats.total_orders.toLocaleString('he-IL')}
          subtitle={`${stats.completed_orders} הושלמו`}
          icon={ShoppingCart}
          color="text-green-600"
        />
        <StatCard
          title="הרצות אבחון"
          value={stats.total_diagnosis_runs.toLocaleString('he-IL')}
          subtitle={`${stats.runs_today} היום`}
          icon={PlayCircle}
          color="text-purple-600"
        />
        <StatCard
          title="הכנסות"
          value={formatCurrency(stats.total_revenue_cents)}
          subtitle={
            stats.revenue_by_currency && Object.keys(stats.revenue_by_currency).length > 1
              ? Object.entries(stats.revenue_by_currency)
                  .map(([cur, cents]) => {
                    const sym = cur === 'USD' ? '$' : cur === 'EUR' ? '€' : '₪'
                    return `${sym}${((cents as number) / 100).toLocaleString('he-IL')}`
                  })
                  .join(' | ')
              : `${formatCurrency(stats.revenue_this_month_cents)} החודש`
          }
          icon={TrendingUp}
          color="text-emerald-600"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Success Rate"
          value={`${stats.success_rate}%`}
          subtitle={`${stats.completed_runs} מתוך ${stats.total_diagnosis_runs}`}
          icon={CheckCircle}
          color="text-green-600"
        />
        <StatCard
          title="הרצות בעיבוד"
          value={stats.processing_runs}
          subtitle={`${stats.failed_runs} נכשלו`}
          icon={Clock}
          color="text-yellow-600"
        />
        <StatCard
          title="זמן עיבוד ממוצע"
          value={stats.avg_processing_time_seconds ? `${Math.round(stats.avg_processing_time_seconds)}s` : 'N/A'}
          subtitle="לכל הרצה"
          icon={Zap}
          color="text-gray-600"
        />
        <StatCard
          title="נפח אחסון"
          value={formatBytes(stats.total_storage_bytes)}
          subtitle={`${stats.total_media_files} קבצים`}
          icon={Database}
          color="text-indigo-600"
        />
      </div>

      {/* LLM Stats */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">סטטיסטיקות LLM</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-gray-600">סה״כ קריאות</p>
            <p className="text-2xl font-bold text-gray-900">
              {stats.total_llm_calls.toLocaleString('he-IL')}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">סה״כ Tokens</p>
            <p className="text-2xl font-bold text-gray-900">
              {stats.total_tokens_used.toLocaleString('he-IL')}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">ממוצע לקריאה</p>
            <p className="text-2xl font-bold text-gray-900">
              {stats.total_llm_calls > 0 
                ? Math.round(stats.total_tokens_used / stats.total_llm_calls).toLocaleString('he-IL')
                : 0
              }
            </p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Runs by Day Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">הרצות אבחון לפי יום</h2>
          {runsByDay && runsByDay.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={runsByDay}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="total" stroke="#404040" name="סה״כ" />
                <Line type="monotone" dataKey="completed" stroke="#10b981" name="הושלמו" />
                <Line type="monotone" dataKey="failed" stroke="#ef4444" name="נכשלו" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-8">אין נתונים להצגה</p>
          )}
        </div>

        {/* Revenue by Day Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">הכנסות לפי יום</h2>
          {revenueByDay && revenueByDay.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={revenueByDay.map(d => ({
                ...d,
                amount: d.amount_cents / 100
              }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip formatter={(value) => `₪${value}`} />
                <Legend />
                <Line type="monotone" dataKey="amount" stroke="#059669" name="הכנסות (₪)" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-8">אין נתונים להצגה</p>
          )}
        </div>
      </div>

      {/* Quick Links: Coupons, Subscriptions, Affiliates */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">קופונים, מנויים ושותפים</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/admin/coupons"
            className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors group"
          >
            <div className="p-3 rounded-lg bg-purple-100 text-purple-600">
              <Ticket className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-gray-900">קופונים</h3>
              <p className="text-sm text-gray-500">ניהול קופונים, הנחות וחבילות</p>
            </div>
            <ArrowLeft className="w-4 h-4 text-gray-400 group-hover:text-indigo-500" />
          </Link>
          <Link
            to="/admin/subscriptions"
            className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors group"
          >
            <div className="p-3 rounded-lg bg-blue-100 text-blue-600">
              <CreditCard className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-gray-900">מנויים</h3>
              <p className="text-sm text-gray-500">תוכניות מנוי ומנויים פעילים</p>
            </div>
            <ArrowLeft className="w-4 h-4 text-gray-400 group-hover:text-indigo-500" />
          </Link>
          <Link
            to="/admin/affiliates"
            className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors group"
          >
            <div className="p-3 rounded-lg bg-green-100 text-green-600">
              <UserPlus className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-gray-900">שותפים</h3>
              <p className="text-sm text-gray-500">ניהול שותפים ומעקב הפניות</p>
            </div>
            <ArrowLeft className="w-4 h-4 text-gray-400 group-hover:text-indigo-500" />
          </Link>
        </div>
      </div>

      {/* Alerts */}
      {(stats.failed_runs > 0 || stats.pending_orders > 0) && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-yellow-900">התראות</h3>
              <ul className="mt-2 space-y-1 text-sm text-yellow-800">
                {stats.failed_runs > 0 && (
                  <li>• {stats.failed_runs} הרצות אבחון נכשלו ומחכות לטיפול</li>
                )}
                {stats.pending_orders > 0 && (
                  <li>• {stats.pending_orders} הזמנות ממתינות לאישור תשלום</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
