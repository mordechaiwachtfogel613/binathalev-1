import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useModal } from '@/contexts/ModalContext'
import { useTranslation } from 'react-i18next'

const ADMIN_ROLES = ['admin', 'super_admin', 'support', 'analyst'] as const

interface ProtectedRouteProps {
  requireAdmin?: boolean
}

export default function ProtectedRoute({ requireAdmin = false }: ProtectedRouteProps) {
  const { user, loading } = useAuth()
  const { openLoginModal, activeModal } = useModal()
  const location = useLocation()
  const { t } = useTranslation('common')

  // Open login modal when user is not authenticated
  useEffect(() => {
    if (!loading && !user && !activeModal) {
      const redirectPath = location.pathname + location.search
      openLoginModal(redirectPath, { isRequired: true })
    }
  }, [loading, user, activeModal, openLoginModal, location])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">{t('loading')}</p>
        </div>
      </div>
    )
  }

  if (!user) {
    // Show a minimal placeholder while the login modal is open
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-500 font-medium">{t('loginRequired')}</p>
        </div>
      </div>
    )
  }

  if (requireAdmin && !ADMIN_ROLES.includes(user.role as typeof ADMIN_ROLES[number])) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
