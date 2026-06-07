import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { getProductById } from '@/api/products'
import { useTranslation } from 'react-i18next'
import { PageLayout } from '@/components/ui'
import { ArrowLeft, Clock, Shield, FileText, Monitor, Mail, CheckCircle, BookOpen, Truck } from 'lucide-react'
import { formatPrice } from '@/utils/formatPrice'
import { isBookProduct } from '@/utils/product'

function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation(['products', 'common'])

  const { data: product, isLoading, error } = useQuery({
    queryKey: ['product', productId, i18n.language],
    queryFn: () => getProductById(productId!),
    enabled: !!productId,
    staleTime: 10 * 60 * 1000, // 10 minutes
  })

  const handlePurchase = () => {
    navigate(`/checkout/${productId}`)
  }

  if (isLoading) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-500 font-medium">{t('common:loading')}</p>
          </div>
        </div>
      </PageLayout>
    )
  }

  if (error || !product) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <p className="text-red-600 font-semibold mb-4">{t('products:detail.productNotFound')}</p>
            <Link
              to="/products"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              {t('products:detail.backToCatalog')}
            </Link>
          </div>
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Back link */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-800 transition-colors mb-8"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm font-medium">{t('products:detail.back')}</span>
        </button>

        {/* Main two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
          {/* Left: Image placeholder */}
          <div className="bg-gray-100 rounded-2xl aspect-[4/3] flex items-center justify-center">
            <div className="text-center text-gray-400">
              <div className="w-20 h-20 bg-gray-200 rounded-full mx-auto mb-3 flex items-center justify-center">
                <FileText className="w-10 h-10 text-gray-400" />
              </div>
            </div>
          </div>

          {/* Right: Product info */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {product.title}
            </h1>

            {isBookProduct(product) && (
              <div className="mb-5 rounded-xl border-2 border-purple-200 bg-purple-50 p-4 flex items-start gap-3">
                <BookOpen className="w-6 h-6 text-purple-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-purple-900">
                    {t('products:detail.bookBanner.title')}
                  </p>
                  <p className="text-sm text-purple-800 mt-1">
                    {t('products:detail.bookBanner.description')}
                  </p>
                  <p className="text-xs text-purple-700 mt-2 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" />
                    {t('products:detail.bookBanner.shippingNote')}
                  </p>
                </div>
              </div>
            )}

            {product.description && (
              <p className="text-gray-600 leading-relaxed mb-6">
                {product.description}
              </p>
            )}

            {/* Price card */}
            <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
              {product.price && (
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-4xl font-bold text-gray-900">
                    {formatPrice(product.price.amount_cents, product.price.currency, i18n.language)}
                  </span>
                </div>
              )}
              <button
                onClick={handlePurchase}
                className="w-full py-3.5 bg-blue-600 text-white rounded-lg font-semibold text-lg hover:bg-blue-700 transition-colors"
              >
                {t('products:detail.proceedToPayment')}
              </button>
              <p className="text-center text-xs text-gray-400 mt-2">{t('products:detail.securePayment')}</p>
            </div>

            {/* Benefits bar */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <span>{t('products:detail.benefit30sec')}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <CheckCircle className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <span>{t('products:detail.benefitResults')}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Shield className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <span>{t('products:detail.benefitSecure')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* What you will get */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">
            {t('products:detail.whatYouGet')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border border-gray-200 rounded-xl p-6">
              <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">
                {t('products:detail.getPptxTitle')}
              </h3>
              <p className="text-sm text-gray-500">
                {t('products:detail.getPptxDesc')}
              </p>
            </div>
            <div className="border border-gray-200 rounded-xl p-6">
              <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center mb-4">
                <Monitor className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">
                {t('products:detail.getOnlineTitle')}
              </h3>
              <p className="text-sm text-gray-500">
                {t('products:detail.getOnlineDesc')}
              </p>
            </div>
            <div className="border border-gray-200 rounded-xl p-6">
              <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center mb-4">
                <Mail className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">
                {t('products:detail.getEmailTitle')}
              </h3>
              <p className="text-sm text-gray-500">
                {t('products:detail.getEmailDesc')}
              </p>
            </div>
          </div>
        </section>

        {/* Features list */}
        {product.features && product.features.length > 0 && (
          <section className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {t('products:detail.fullReport')}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {product.features.map((feature, index) => (
                <div key={index} className="flex items-center gap-3 py-2">
                  <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  <span className="text-gray-700">{feature}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Who is this for */}
        <section className="bg-gray-50 rounded-2xl p-8 mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            {t('products:detail.whoIsFor')}
          </h2>
          <ul className="space-y-3">
            <li className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0" />
              <span className="text-gray-700">{t('products:detail.forProfessionals')}</span>
            </li>
            <li className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0" />
              <span className="text-gray-700">{t('products:detail.forStudents')}</span>
            </li>
            <li className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0" />
              <span className="text-gray-700">{t('products:detail.forGrowth')}</span>
            </li>
            <li className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0" />
              <span className="text-gray-700">{t('products:detail.forCoaches')}</span>
            </li>
          </ul>
        </section>

        {/* Bottom CTA */}
        <section className="text-center mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {t('products:detail.getReportCta')}
          </h2>
          <p className="text-gray-500 mb-6">{t('products:detail.takesMinutes')}</p>
          {product.price && (
            <p className="text-3xl font-bold text-gray-900 mb-4">
              {formatPrice(product.price.amount_cents, product.price.currency, i18n.language)}
            </p>
          )}
          <button
            onClick={handlePurchase}
            className="px-10 py-3.5 bg-blue-600 text-white rounded-lg font-semibold text-lg hover:bg-blue-700 transition-colors"
          >
            {t('products:detail.buyNow')}
          </button>
        </section>
      </main>

    </PageLayout>
  )
}

export default ProductDetailPage
