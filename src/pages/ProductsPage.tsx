import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getProducts, getCategories } from '@/api/products'
import { useTranslation } from 'react-i18next'
import { Container, Badge } from '@/components/ui'
import { PageLayout } from '@/components/ui'
import { Search, ArrowRight, BookOpen } from 'lucide-react'
import { formatPrice } from '@/utils/formatPrice'
import { isBookProduct } from '@/utils/product'

function ProductsPage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const { t, i18n } = useTranslation(['products', 'common'])

  const { data: categories } = useQuery({
    queryKey: ['public-categories', i18n.language],
    queryFn: getCategories,
    staleTime: 5 * 60 * 1000, // 5 minutes — categories rarely change
  })

  const { data: products, isLoading, error } = useQuery({
    queryKey: ['products', selectedCategory, i18n.language],
    queryFn: () => getProducts(selectedCategory || undefined),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  // Client-side search filter
  const filteredProducts = products?.filter(p => {
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    return (
      p.title?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q)
    )
  })

  if (isLoading) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
        </div>
      </PageLayout>
    )
  }

  if (error) {
    return (
      <PageLayout noFooter>
        <Container>
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <p className="text-red-600 font-semibold mb-4">{t('common:error')}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-gray-900 text-white font-bold rounded-lg hover:bg-gray-800 transition-colors"
              >
                {t('common:tryAgain')}
              </button>
            </div>
          </div>
        </Container>
      </PageLayout>
    )
  }

  return (
    <PageLayout>

      <main className="py-8">
        <Container>
          {/* Page Header + Search */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-10">
            <h1 className="text-4xl font-bold text-gray-900">
              {t('products:discoverTitle')}
            </h1>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('products:searchPackage')}
                className="pl-10 pr-4 py-3 border border-gray-300 rounded-lg text-base font-[Inter] text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-transparent w-72"
              />
            </div>
          </div>

          <div className="flex gap-8">
            {/* Categories Sidebar */}
            <aside className="w-56 shrink-0 hidden md:block">
              <div className="space-y-1">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className={`block w-full text-start px-4 py-3 rounded-lg text-base transition-colors ${
                    selectedCategory === null
                      ? 'font-bold text-gray-900 bg-gray-100'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {t('products:allCategories')}
                </button>
                {categories && categories.map(cat => (
                  <button
                    key={cat.slug}
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`block w-full text-start px-4 py-3 rounded-lg text-base transition-colors ${
                      selectedCategory === cat.slug
                        ? 'font-bold text-gray-900 bg-gray-100'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </aside>

            {/* Mobile Category Filter */}
            <div className="md:hidden mb-6 flex flex-wrap gap-2 w-full">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  selectedCategory === null
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                }`}
              >
                {t('products:allCategories')}
              </button>
              {categories && categories.map(cat => (
                <button
                  key={cat.slug}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                    selectedCategory === cat.slug
                      ? 'bg-gray-900 text-white border-gray-900'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Products Grid */}
            <div className="flex-1">
              {filteredProducts && filteredProducts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition-shadow flex flex-col"
                    >
                      {/* Placeholder image area */}
                      <div className="w-full h-40 bg-gray-100 rounded-xl mb-5"></div>

                      <h3 className="text-xl font-bold text-gray-900 mb-2">
                        {product.title}
                      </h3>

                      {isBookProduct(product) && (
                        <div className="mb-2">
                          <Badge variant="purple" size="sm" pill uppercase={false}>
                            <BookOpen className="w-3.5 h-3.5 me-1" />
                            {t('products:bookBadge')}
                          </Badge>
                        </div>
                      )}

                      {/* Category Tags */}
                      {product.categories && product.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {product.categories.map(cat => (
                            <span
                              key={cat.slug}
                              className="inline-block px-2.5 py-0.5 text-xs font-medium text-gray-500 bg-gray-50 border border-gray-200 rounded-full"
                            >
                              {cat.name}
                            </span>
                          ))}
                        </div>
                      )}

                      {product.description && (
                        <p className="text-gray-600 mb-4 line-clamp-2">
                          {product.description}
                        </p>
                      )}

                      {/* Price */}
                      {product.price && (
                        <p className="text-2xl font-bold text-gray-900 mb-4">
                          {formatPrice(product.price.amount_cents, product.price.currency, i18n.language)}
                        </p>
                      )}

                      <Link to={`/products/${product.id}`} className="block mt-auto">
                        <button className="w-full py-3 bg-gray-900 text-white font-bold font-[Inter] rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2">
                          <span>{t('products:start')}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500 text-lg font-medium">
                    {searchQuery
                      ? t('common:noResults')
                      : selectedCategory
                        ? t('products:noProductsInCategory')
                        : t('products:noProducts')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </Container>
      </main>

    </PageLayout>
  )
}

export default ProductsPage
