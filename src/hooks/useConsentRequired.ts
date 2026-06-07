/**
 * Hook to check if user needs to consent to legal documents
 */
import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getActiveDocuments } from '@/api/legal'
import { useAuth } from '@/contexts/AuthContext'

export function useConsentRequired() {
  const { user } = useAuth()
  const [showConsentModal, setShowConsentModal] = useState(false)

  const { data: documents } = useQuery({
    queryKey: ['active-documents'],
    queryFn: getActiveDocuments,
    enabled: !!user,
    retry: false,
  })

  useEffect(() => {
    if (user && documents && !documents.user_has_consented) {
      setShowConsentModal(true)
    } else {
      setShowConsentModal(false)
    }
  }, [user, documents])

  const handleConsented = () => {
    setShowConsentModal(false)
  }

  return {
    showConsentModal,
    needsConsent: documents ? !documents.user_has_consented : false,
    handleConsented,
  }
}
