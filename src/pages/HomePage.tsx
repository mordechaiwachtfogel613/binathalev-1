import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from 'react-i18next'
import { Container, PageLayout } from '@/components/ui'
import { useQuery } from '@tanstack/react-query'
import { getProducts } from '@/api/products'
import { ArrowRight, FileText, Monitor, Mail, Star } from 'lucide-react'
import DiagnosisTypeCard from '@/components/DiagnosisTypeCard'

export default function HomePage() {
  const { loading } = useAuth()
  const { t, i18n } = useTranslation(['home', 'common'])

  const { data: products } = useQuery({
    queryKey: ['homepage-products', i18n.language],
    queryFn: () => getProducts(),
  })

  // Show first 3 products as "Popular Packages"
  const popularProducts = products?.slice(0, 3)

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  return (
    <PageLayout>

      {/* Hero Section */}
      <section className="py-20 bg-white">
        <Container>
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1 max-w-2xl">
              <h1 className="text-5xl md:text-6xl font-bold text-gray-900 leading-tight mb-6">
                {t('home:hero.title')}
              </h1>
              <p className="text-xl md:text-2xl text-gray-600 mb-10 leading-relaxed">
                {t('home:hero.desc')}
              </p>
              <Link to="/products">
                <button className="inline-flex items-center gap-2 px-8 py-4 bg-gray-900 text-white text-lg font-bold rounded-lg hover:bg-gray-800 transition-colors">
                  {t('home:hero.cta')}
                  <ArrowRight className="w-5 h-5" />
                </button>
              </Link>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <div className="w-80 h-80 bg-gray-100 rounded-2xl flex items-center justify-center">
                <span className="text-gray-400 font-bold text-lg">A relevant graphic here</span>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Stats Bar */}
      <section className="py-8 bg-gray-50">
        <Container>
          <div className="flex flex-col md:flex-row justify-around items-center gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-gray-900">{t('home:stats.microExpressions')}</div>
              <div className="text-gray-600">{t('home:stats.microExpressionsLabel')}</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-gray-900">{t('home:stats.pages')}</div>
              <div className="text-gray-600">{t('home:stats.pagesLabel')}</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-gray-900">{t('home:stats.calculations')}</div>
              <div className="text-gray-600">{t('home:stats.calculationsLabel')}</div>
            </div>
          </div>
        </Container>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-white">
        <Container>
          <h2 className="text-4xl font-bold text-gray-900 text-center mb-16">
            {t('home:howItWorks.title')}
          </h2>

          <div className="grid md:grid-cols-3 gap-10">
            {[
              { num: 1, title: t('home:howItWorks.step1Title'), desc: t('home:howItWorks.step1Desc') },
              { num: 2, title: t('home:howItWorks.step2Title'), desc: t('home:howItWorks.step2Desc') },
              { num: 3, title: t('home:howItWorks.step3Title'), desc: t('home:howItWorks.step3Desc') },
            ].map((step) => (
              <div key={step.num} className="text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-2xl font-bold text-gray-900">{step.num}</span>
                </div>
                <h3 className="text-xl font-medium text-gray-900 mb-3">{step.title}</h3>
                <p className="text-gray-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Popular Packages Section */}
      <section className="py-20 bg-gray-50">
        <Container>
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-4">
            {t('home:popularPackages.title')}
          </h2>

          {/* Trust Badge */}
          <p className="text-center text-gray-600 font-bold mb-12">
            {t('home:popularPackages.trustBadge')}
          </p>

          {/* Package Cards */}
          <div className="grid md:grid-cols-3 gap-8 mb-10">
            {popularProducts && popularProducts.map((product) => (
              <Link key={product.id} to={`/products/${product.id}`}>
                <DiagnosisTypeCard product={product} variant="grid">
                  <button className="w-full py-3 bg-gray-900 text-white font-bold font-[Inter] rounded-lg hover:bg-gray-800 transition-colors">
                    {t('home:popularPackages.start')}
                  </button>
                </DiagnosisTypeCard>
              </Link>
            ))}
          </div>

          {/* View All Packages */}
          <div className="text-center">
            <Link to="/products">
              <button className="inline-flex items-center gap-2 px-8 py-4 bg-gray-900 text-white font-bold rounded-lg hover:bg-gray-800 transition-colors">
                {t('home:popularPackages.viewAll')}
                <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
          </div>
        </Container>
      </section>

      {/* What You Will Get Section */}
      <section className="py-20 bg-white">
        <Container>
          <h2 className="text-3xl font-bold text-gray-900 mb-12">
            {t('home:whatYouGet.title')}
          </h2>

          <div className="space-y-8">
            {[
              { icon: FileText, title: t('home:whatYouGet.item1Title'), desc: t('home:whatYouGet.item1Desc') },
              { icon: Monitor, title: t('home:whatYouGet.item2Title'), desc: t('home:whatYouGet.item2Desc') },
              { icon: Mail, title: t('home:whatYouGet.item3Title'), desc: t('home:whatYouGet.item3Desc') },
            ].map((item, index) => (
              <div key={index} className="flex items-start gap-6">
                <div className="w-14 h-14 bg-gray-100 rounded-xl flex items-center justify-center shrink-0">
                  <item.icon className="w-7 h-7 text-gray-700" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{item.title}</h3>
                  <p className="text-gray-600 text-lg">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-gray-50">
        <Container>
          <h2 className="text-3xl font-bold text-gray-900 mb-12">
            {t('home:testimonials.title')}
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              t('home:testimonials.person1'),
              t('home:testimonials.person2'),
              t('home:testimonials.person3'),
            ].map((name, index) => (
              <div key={index} className="bg-white border border-gray-200 rounded-2xl p-8">
                {/* Stars */}
                <div className="flex gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-600 mb-6 leading-relaxed">
                  {t('home:testimonials.review')}
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                  <span className="font-bold text-gray-900">{name}</span>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Final CTA Section */}
      <section className="py-16 bg-white">
        <Container>
          <div className="text-center">
            <Link to="/products">
              <button className="inline-flex items-center gap-2 px-10 py-5 bg-gray-900 text-white text-xl font-bold rounded-lg hover:bg-gray-800 transition-colors">
                {t('home:cta.button')}
                <ArrowRight className="w-6 h-6" />
              </button>
            </Link>
          </div>
        </Container>
      </section>

    </PageLayout>
  )
}
