import React from 'react'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { useTranslation } from 'react-i18next'

interface PageLayoutProps {
  children: React.ReactNode
  /** Hide footer — useful for flow pages that don't need it */
  noFooter?: boolean
  /** className applied to the inner content wrapper div (default: 'flex-1') */
  className?: string
  /** className for the outermost wrapper div (default: 'min-h-screen bg-white flex flex-col') */
  wrapperClassName?: string
}

/**
 * Standard page shell: sticky Navbar → scrollable content → Footer.
 * Handles dir="rtl/ltr" automatically based on the current locale.
 */
export function PageLayout({ children, noFooter = false, className, wrapperClassName }: PageLayoutProps) {
  const { i18n } = useTranslation()
  const dir = i18n.language === 'he' ? 'rtl' : 'ltr'

  return (
    <div className={wrapperClassName ?? 'min-h-screen bg-white flex flex-col'} dir={dir}>
      <Navbar />
      <div className={className ?? 'flex-1'}>
        {children}
      </div>
      {!noFooter && <Footer />}
    </div>
  )
}
