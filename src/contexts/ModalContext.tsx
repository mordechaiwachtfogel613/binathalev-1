import { createContext, useContext, useState, useCallback, ReactNode } from 'react'

export type ModalType = 'login' | 'signup' | 'add-video' | null

export interface ModalMetadata {
  /** Path to redirect to after successful login/signup */
  redirect?: string
  /** Product ID for the add-video dialog */
  productId?: string
  /** Paid order ID for the add-video dialog */
  orderId?: string
  /** When true, auth modal acts as a required step and cannot be dismissed manually */
  isRequired?: boolean
}

interface OpenAuthModalOptions {
  isRequired?: boolean
}

interface ModalContextType {
  activeModal: ModalType
  metadata: ModalMetadata
  openLoginModal: (redirect?: string, options?: OpenAuthModalOptions) => void
  openSignupModal: (redirect?: string, options?: OpenAuthModalOptions) => void
  openAddVideoDialog: (productId: string, orderId?: string) => void
  closeModal: () => void
  /** Switch between login and signup modals, preserving metadata */
  switchToLogin: () => void
  switchToSignup: () => void
}

const ModalContext = createContext<ModalContextType | undefined>(undefined)

export function ModalProvider({ children }: { children: ReactNode }) {
  const [activeModal, setActiveModal] = useState<ModalType>(null)
  const [metadata, setMetadata] = useState<ModalMetadata>({})

  const openLoginModal = useCallback((redirect?: string, options?: OpenAuthModalOptions) => {
    setMetadata({
      redirect,
      isRequired: options?.isRequired ?? false,
    })
    setActiveModal('login')
  }, [])

  const openSignupModal = useCallback((redirect?: string, options?: OpenAuthModalOptions) => {
    setMetadata({
      redirect,
      isRequired: options?.isRequired ?? false,
    })
    setActiveModal('signup')
  }, [])

  const openAddVideoDialog = useCallback((productId: string, orderId?: string) => {
    setMetadata({ productId, orderId })
    setActiveModal('add-video')
  }, [])

  const closeModal = useCallback(() => {
    setActiveModal(null)
    setMetadata({})
  }, [])

  const switchToLogin = useCallback(() => {
    setActiveModal('login')
  }, [])

  const switchToSignup = useCallback(() => {
    setActiveModal('signup')
  }, [])

  return (
    <ModalContext.Provider
      value={{
        activeModal,
        metadata,
        openLoginModal,
        openSignupModal,
        openAddVideoDialog,
        closeModal,
        switchToLogin,
        switchToSignup,
      }}
    >
      {children}
    </ModalContext.Provider>
  )
}

export function useModal() {
  const context = useContext(ModalContext)
  if (context === undefined) {
    throw new Error('useModal must be used within a ModalProvider')
  }
  return context
}
