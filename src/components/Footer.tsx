import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function Footer() {
  const { t } = useTranslation('common')
  const year = new Date().getFullYear()

  return (
    <footer className="bg-gray-900 text-white">
      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row justify-between gap-10">
          {/* Brand + Tagline */}
          <div className="space-y-2">
            <h3 className="text-2xl font-bold">{t('brand')}</h3>
            <p className="text-gray-400 text-base">{t('footer.tagline')}</p>
          </div>

          {/* Links */}
          <div className="flex flex-wrap gap-6 items-start">
            <Link to="/terms" className="text-gray-400 hover:text-white transition-colors text-base">
              {t('footer.terms')}
            </Link>
            <Link to="/privacy" className="text-gray-400 hover:text-white transition-colors text-base">
              {t('footer.privacy')}
            </Link>
            <Link to="/accessibility" className="text-gray-400 hover:text-white transition-colors text-base">
              {t('footer.accessibility')}
            </Link>
            <Link to="/contact" className="text-gray-400 hover:text-white transition-colors text-base">
              {t('footer.contact')}
            </Link>
          </div>

          {/* Contact Info */}
          <div className="text-gray-400 text-base space-y-1">
            <p>Email {t('footer.email')}</p>
            <p>Phone {t('footer.phone')}</p>
            <p>Address {t('footer.address')}</p>
          </div>
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-center text-gray-500 text-sm">
            {t('footer.copyright', { year })}
          </p>
        </div>
      </div>
    </footer>
  )
}
