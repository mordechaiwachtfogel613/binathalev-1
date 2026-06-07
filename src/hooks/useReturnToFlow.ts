import { useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

// Storage keys
const RETURN_TO_KEY = 'binat-halev-return-to'
const PRESERVED_STATE_KEY = 'binat-halev-preserved-state'

export interface PreservedState {
  mediaId?: string
  mediaItems?: Array<{ media_id: string; slot_number: number }>
  completedMediaItems?: Array<{ media_id: string; slot_number: number }>
  productId?: string
  orderId?: string
  formData?: Record<string, any>
  timestamp: number
}

/**
 * Hook to manage preserving and restoring user flow state across authentication
 * Automatically cleans up after successful restoration
 */
export function useReturnToFlow() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  /**
   * Save current location and optional state to sessionStorage
   * Call this before redirecting to login/register
   */
  const saveFlowState = useCallback((state?: Omit<PreservedState, 'timestamp'>) => {
    // Save current path
    const returnPath = location.pathname + location.search
    sessionStorage.setItem(RETURN_TO_KEY, returnPath)

    // Save additional state if provided
    if (state) {
      const preservedState: PreservedState = {
        ...state,
        timestamp: Date.now()
      }
      sessionStorage.setItem(PRESERVED_STATE_KEY, JSON.stringify(preservedState))
    }

    console.log('[useReturnToFlow] Saved flow state:', { returnPath, state })
  }, [location])

  /**
   * Get saved state without clearing it
   */
  const getSavedState = useCallback((): { returnPath: string | null; state: PreservedState | null } => {
    const returnPath = sessionStorage.getItem(RETURN_TO_KEY)
    const stateStr = sessionStorage.getItem(PRESERVED_STATE_KEY)
    
    let state: PreservedState | null = null
    if (stateStr) {
      try {
        state = JSON.parse(stateStr)
      } catch {
        // Saved state is malformed — discard and continue
      }
    }

    return { returnPath, state }
  }, [])

  /**
   * Clear saved state from sessionStorage
   */
  const clearSavedState = useCallback(() => {
    sessionStorage.removeItem(RETURN_TO_KEY)
    sessionStorage.removeItem(PRESERVED_STATE_KEY)
    console.log('[useReturnToFlow] Cleared saved state')
  }, [])

  /**
   * Restore flow state after authentication
   * Returns the preserved state if any, and automatically navigates to saved location
   */
  const restoreFlowState = useCallback((): PreservedState | null => {
    const { returnPath, state } = getSavedState()

    if (returnPath) {
      console.log('[useReturnToFlow] Restoring flow to:', returnPath, 'with state:', state)
      
      // Clear the saved state before navigating to prevent loops
      clearSavedState()
      
      // Navigate to saved path
      navigate(returnPath)
      
      return state
    }

    return null
  }, [getSavedState, clearSavedState, navigate])

  /**
   * Check if user just authenticated and restore their flow
   * This runs automatically when the component mounts
   */
  useEffect(() => {
    if (user) {
      const { returnPath } = getSavedState()
      
      // Only restore if we're not already on the target path
      // and there's a saved path to restore
      if (returnPath && returnPath !== location.pathname + location.search) {
        restoreFlowState()
      }
    }
  }, [user, location, getSavedState, restoreFlowState])

  return {
    saveFlowState,
    restoreFlowState,
    getSavedState,
    clearSavedState
  }
}
