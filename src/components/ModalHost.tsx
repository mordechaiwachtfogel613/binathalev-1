import { useEffect } from 'react'
import { useModal } from '@/contexts/ModalContext'
import LoginModal from '@/components/modals/LoginModal'
import SignupModal from '@/components/modals/SignupModal'
import AddVideoDialog from '@/components/modals/AddVideoDialog'

/**
 * Global modal renderer. Place this once inside <App> (within ModalProvider + AuthProvider).
 * Renders the currently active modal as an overlay with backdrop.
 */
export default function ModalHost() {
  const { activeModal, closeModal, metadata } = useModal()
  const isBlockingAuthModal =
    metadata.isRequired === true && (activeModal === 'login' || activeModal === 'signup')

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (activeModal) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [activeModal])

  if (!activeModal) return null

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (isBlockingAuthModal) return
    if (e.target === e.currentTarget) {
      closeModal()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in"
      onClick={handleBackdropClick}
      dir="rtl"
    >
      {activeModal === 'login' && <LoginModal />}
      {activeModal === 'signup' && <SignupModal />}
      {activeModal === 'add-video' && <AddVideoDialog />}
    </div>
  )
}
