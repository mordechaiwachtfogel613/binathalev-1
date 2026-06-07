import { useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useModal } from '@/contexts/ModalContext'
import HomePage from '@/pages/HomePage'

/**
 * Wrapper page for /login route.
 * Renders HomePage in background and opens LoginModal automatically.
 * Handles redirect params and already-logged-in users.
 */
export default function LoginPage() {
  const { user, loading: authLoading } = useAuth()
  const { openLoginModal } = useModal()
  const navigate = useNavigate()
  const location = useLocation()
  const hasOpenedModalRef = useRef(false)

  // Redirect if already logged in
  useEffect(() => {
    if (!authLoading && user) {
      const searchParams = new URLSearchParams(location.search)
      const redirect = searchParams.get('redirect')
      if (redirect) {
        navigate(decodeURIComponent(redirect))
      } else {
        const allowedAdminRoles = ['admin', 'super_admin', 'support', 'analyst']
        if (allowedAdminRoles.includes(user.role)) {
          navigate('/admin')
        } else {
          navigate('/products', { replace: true })
        }
      }
    }
  }, [user, authLoading, navigate, location])

  // Open login modal on mount
  useEffect(() => {
    if (!authLoading && !user && !hasOpenedModalRef.current) {
      hasOpenedModalRef.current = true
      const searchParams = new URLSearchParams(location.search)
      const redirect = searchParams.get('redirect')
      openLoginModal(redirect ? decodeURIComponent(redirect) : undefined)
    }
  }, [authLoading, user, openLoginModal, location])

  return <HomePage />
}
