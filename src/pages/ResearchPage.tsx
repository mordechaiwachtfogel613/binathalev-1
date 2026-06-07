import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageLayout } from '@/components/ui'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getBlogPosts, getBlogCategories } from '@/api/blog'
import { normalizeMediaUrl } from '@/utils/mediaUrl'

const ITEMS_PER_PAGE = 4

export default function ResearchPage() {
  const { t, i18n } = useTranslation(['contact', 'common'])
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [currentPage, setCurrentPage] = useState(1)

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ['blog-categories', i18n.language],
    queryFn: getBlogCategories,
  })

  // Fetch posts
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['blog-posts', activeCategory, i18n.language],
    queryFn: () => getBlogPosts({
      category: activeCategory === 'all' ? undefined : activeCategory,
      limit: 50,
    }),
  })

  // Featured post - only shown on "all" view; when a category is active every post
  // must appear in the regular list so none get silently excluded.
  const featured = activeCategory === 'all'
    ? (posts.find((p) => p.is_featured) ?? (posts.length > 0 ? posts[0] : null))
    : null
  const nonFeatured = featured ? posts.filter((p) => p !== featured) : posts
  const totalPages = Math.max(1, Math.ceil(nonFeatured.length / ITEMS_PER_PAGE))
  const paged = nonFeatured.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  const handleCategoryChange = (slug: string) => {
    setActiveCategory(slug)
    setCurrentPage(1)
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString(i18n.language === 'he' ? 'he-IL' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  return (
    <PageLayout>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          {t('contact:research.title')}
        </h1>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <>
            {/* Featured Article */}
            {featured && activeCategory === 'all' && (
              <Link
                to={`/research/${featured.slug}`}
                className="block mb-10 rounded-xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="grid grid-cols-1 md:grid-cols-2">
                  {featured.featured_image_url ? (
                    <img
                      src={normalizeMediaUrl(featured.featured_image_url)}
                      alt={featured.title}
                      className="w-full h-full object-cover aspect-[16/10]"
                    />
                  ) : (
                    <div className="bg-gray-100 aspect-[16/10] flex items-center justify-center text-gray-400 text-sm">
                      {t('contact:research.articleImage')}
                    </div>
                  )}
                  <div className="p-8 flex flex-col justify-center">
                    {featured.category && (
                      <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full mb-3 w-fit">
                        {featured.category.name}
                      </span>
                    )}
                    <h2 className="text-2xl font-bold text-gray-900 mb-3">{featured.title}</h2>
                    <p className="text-gray-600 mb-4 leading-relaxed">{featured.excerpt}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-400">{formatDate(featured.published_at)}</span>
                      <span className="text-blue-600 font-semibold text-sm hover:underline">
                        {t('contact:research.readMore')}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Article List */}
              <div className="lg:col-span-3">
                <div className="space-y-6">
                  {paged.length === 0 ? (
                    <div className="text-center py-16 text-gray-400">
                      {t('contact:research.noArticles')}
                    </div>
                  ) : (
                    paged.map((article) => (
                      <Link
                        key={article.id}
                        to={`/research/${article.slug}`}
                        className="flex gap-5 border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow"
                      >
                        {article.featured_image_url ? (
                          <img
                            src={normalizeMediaUrl(article.featured_image_url)}
                            alt={article.title}
                            className="w-48 flex-shrink-0 object-cover"
                          />
                        ) : (
                          <div className="w-48 flex-shrink-0 bg-gray-100 flex items-center justify-center text-gray-400 text-xs">
                            {t('contact:research.articleImage')}
                          </div>
                        )}
                        <div className="py-5 pe-5 flex flex-col justify-center flex-1">
                          {article.category && (
                            <span className="inline-block px-2.5 py-0.5 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full mb-2 w-fit">
                              {article.category.name}
                            </span>
                          )}
                          <h3 className="text-lg font-bold text-gray-900 mb-1">{article.title}</h3>
                          <p className="text-sm text-gray-600 mb-2 line-clamp-2">{article.excerpt}</p>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-400">{formatDate(article.published_at)}</span>
                            <span className="text-blue-600 font-semibold text-sm hover:underline">
                              {t('contact:research.readMore')}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))
                  )}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => (
                      <button
                        key={i + 1}
                        onClick={() => setCurrentPage(i + 1)}
                        className={`w-9 h-9 rounded-lg text-sm font-semibold transition-colors ${
                          currentPage === i + 1
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Category Sidebar */}
              <aside className="lg:col-span-1 sticky top-6 self-start">
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  {t('contact:research.categories')}
                </h3>
                <ul className="space-y-1">
                  <li>
                    <button
                      onClick={() => handleCategoryChange('all')}
                      className={`w-full text-start px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        activeCategory === 'all'
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {t('contact:research.catAll')}
                    </button>
                  </li>
                  {categories.map((cat) => (
                    <li key={cat.id}>
                      <button
                        onClick={() => handleCategoryChange(cat.slug)}
                        className={`w-full text-start px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                          activeCategory === cat.slug
                            ? 'bg-blue-50 text-blue-700 font-semibold'
                            : 'text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {cat.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          </>
        )}
      </main>

    </PageLayout>
  )
}
