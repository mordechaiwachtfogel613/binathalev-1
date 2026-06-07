import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from 'react-i18next'
import { useModal } from '@/contexts/ModalContext'
import { Globe, Menu, X } from 'lucide-react'
import { useState } from 'react'

export default function Navbar() {
  const { user, logout, loading } = useAuth()
  const { t, i18n } = useTranslation('common')
  const { openLoginModal } = useModal()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const toggleLanguage = () => {
    i18n.changeLanguage(i18n.language === 'he' ? 'en' : 'he')
  }

  const navLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/about', label: t('nav.about') },
    { to: '/research', label: t('nav.research') },
    { to: '/contact', label: t('nav.contact') },
  ]

  if (loading) {
    return (
      <header className="sticky top-0 bg-white border-b border-gray-200 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <Link to="/" className="text-2xl font-bold text-gray-900">
            {t('brand')}
          </Link>
          <div className="flex gap-4 items-center">
            <div className="h-4 w-16 bg-gray-200 rounded animate-pulse"></div>
          </div>
        </div>
      </header>
    )
  }

  return (
    <header className="sticky top-0 bg-white border-b border-gray-200 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-gray-900 hover:opacity-80 transition-opacity">
          {t('brand')}
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="px-3 py-2 text-base text-gray-700 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right Section */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="px-3 py-2 text-base font-semibold text-gray-700 hover:text-gray-900 transition-colors"
              >
                {t('nav.dashboard')}
              </Link>
              {['admin', 'super_admin', 'support', 'analyst'].includes(user.role) && (
                <Link
                  to="/admin"
                  className="px-3 py-2 text-base font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                >
                  {t('nav.admin')}
                </Link>
              )}
              <span className="text-sm text-gray-500 px-2">
                {user.full_name || user.email}
              </span>
              <button
                onClick={handleLogout}
                className="text-gray-600 hover:text-red-600 text-sm font-medium transition-colors"
              >
                {t('nav.logout')}
              </button>
            </>
          ) : (
            <button
              onClick={() => openLoginModal()}
              className="px-4 py-2 text-base font-[Inter] text-gray-700 hover:text-gray-900 transition-colors"
            >
              {t('nav.login')}
            </button>
          )}

          {/* Language Toggle */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-2 px-3 py-2 text-base text-gray-600 hover:text-gray-900 transition-colors"
            title={i18n.language === 'he' ? 'Switch to English' : 'עבור לעברית'}
          >
            <Globe className="w-4 h-4" />
            <span className="font-[Inter]">{i18n.language === 'he' ? 'English' : 'עברית'}</span>
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 text-gray-700"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 px-4 py-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-base text-gray-700 hover:bg-gray-50 rounded-lg"
            >
              {link.label}
            </Link>
          ))}
          <hr className="my-2" />
          {user ? (
            <>
              <Link to="/dashboard" className="block px-3 py-2 text-base text-gray-700 hover:bg-gray-50 rounded-lg">
                {t('nav.dashboard')}
              </Link>
              <button onClick={handleLogout} className="block w-full text-start px-3 py-2 text-base text-red-600 hover:bg-gray-50 rounded-lg">
                {t('nav.logout')}
              </button>
            </>
          ) : (
            <button onClick={() => { openLoginModal(); setMobileMenuOpen(false) }} className="block w-full text-start px-3 py-2 text-base text-gray-700 hover:bg-gray-50 rounded-lg">
              {t('nav.login')}
            </button>
          )}
          <button onClick={() => { toggleLanguage(); setMobileMenuOpen(false) }} className="flex items-center gap-2 px-3 py-2 text-base text-gray-600">
            <Globe className="w-4 h-4" />
            {i18n.language === 'he' ? 'English' : 'עברית'}
          </button>
        </div>
      )}
    </header>
  )
}

