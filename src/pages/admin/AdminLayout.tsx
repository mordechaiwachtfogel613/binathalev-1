import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import {
  LayoutDashboard,
  Users,
  Package,
  Tag,
  ShoppingCart,
  PlayCircle,
  Image,
  MessageSquare,
  Bot,
  Share2,
  BarChart3,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  Globe,
  Ticket,
  CreditCard,
  UserPlus,
  BookOpen,
  MonitorPlay,
} from 'lucide-react'
import { useState } from 'react'

interface NavItem {
  name: string
  path: string
  icon: React.ComponentType<{ className?: string }>
  requiredRoles?: string[]
}

const navigation: NavItem[] = [
  { name: 'לוח בקרה', path: '/admin', icon: LayoutDashboard },
  { name: 'משתמשים', path: '/admin/users', icon: Users, requiredRoles: ['admin', 'super_admin'] },
  { name: 'מוצרים', path: '/admin/products', icon: Package, requiredRoles: ['admin', 'super_admin'] },
  { name: 'קטגוריות', path: '/admin/categories', icon: Tag, requiredRoles: ['admin', 'super_admin'] },
  { name: 'הזמנות', path: '/admin/orders', icon: ShoppingCart, requiredRoles: ['admin', 'super_admin', 'support'] },
  { name: 'הזמנות ספרים', path: '/admin/book-orders', icon: BookOpen, requiredRoles: ['admin', 'super_admin'] },
  { name: 'קופונים', path: '/admin/coupons', icon: Ticket, requiredRoles: ['admin', 'super_admin'] },
  { name: 'מנויים', path: '/admin/subscriptions', icon: CreditCard, requiredRoles: ['admin', 'super_admin'] },
  { name: 'שותפים', path: '/admin/affiliates', icon: UserPlus, requiredRoles: ['admin', 'super_admin'] },
  { name: 'בלוג', path: '/admin/blog', icon: FileText, requiredRoles: ['admin', 'super_admin'] },
  { name: 'דפי נחיתה', path: '/admin/landing-pages', icon: MonitorPlay, requiredRoles: ['admin', 'super_admin'] },
  { name: 'הרצות אבחון', path: '/admin/diagnosis', icon: PlayCircle },
  { name: 'מדיה', path: '/admin/media', icon: Image, requiredRoles: ['admin', 'super_admin'] },
  { name: 'פרומפטים', path: '/admin/prompts', icon: MessageSquare, requiredRoles: ['admin', 'super_admin'] },
  { name: 'LLM Pipeline', path: '/admin/llm', icon: Bot, requiredRoles: ['admin', 'super_admin'] },
  { name: 'שיתופים', path: '/admin/shares', icon: Share2 },
  { name: 'אנליטיקה', path: '/admin/analytics', icon: BarChart3, requiredRoles: ['admin', 'super_admin', 'analyst'] },
  { name: 'מסמכים משפטיים', path: '/admin/legal', icon: FileText, requiredRoles: ['admin', 'super_admin'] },
]

export default function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const isActive = (path: string) => {
    if (path === '/admin') {
      return location.pathname === '/admin'
    }
    return location.pathname.startsWith(path)
  }

  const canAccessRoute = (item: NavItem) => {
    if (!item.requiredRoles || item.requiredRoles.length === 0) {
      return true
    }
    return user && item.requiredRoles.includes(user.role)
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 right-0 h-full w-64 bg-white shadow-lg z-50
          transform transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : 'translate-x-full'}
          lg:translate-x-0
        `}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-4 border-b">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-gray-900">
                ניהול בינת הלב
              </h1>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1 rounded hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {user && (
              <div className="mt-3 text-sm">
                <div className="font-medium text-gray-900">{user.email}</div>
                <div className="text-gray-500 capitalize">{user.role.replace('_', ' ')}</div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4 space-y-1">
            {navigation.filter(canAccessRoute).map((item) => {
              const Icon = item.icon
              const active = isActive(item.path)
              
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium
                    transition-colors
                    ${active
                      ? 'bg-indigo-50 text-indigo-600'
                      : 'text-gray-700 hover:bg-gray-100'
                    }
                  `}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.name}</span>
                </Link>
              )
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t space-y-1">
            <Link
              to="/products"
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              <Globe className="w-5 h-5" />
              <span>לממשק הלקוח</span>
            </Link>
            <Link
              to="/admin/settings"
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              <Settings className="w-5 h-5" />
              <span>הגדרות</span>
            </Link>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
            >
              <LogOut className="w-5 h-5" />
              <span>התנתק</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:mr-64">
        {/* Mobile header */}
        <header className="lg:hidden bg-white shadow-sm sticky top-0 z-30">
          <div className="flex items-center justify-between p-4">
            <h1 className="text-lg font-bold text-gray-900">
              בינת הלב - ניהול
            </h1>
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded hover:bg-gray-100"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
