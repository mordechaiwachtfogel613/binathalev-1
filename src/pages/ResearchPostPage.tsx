import DOMPurify from 'dompurify'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { PageLayout } from '@/components/ui'
import { ArrowLeft, ArrowRight, Calendar, User } from 'lucide-react'
import { getBlogPost } from '@/api/blog'
import { normalizeMediaUrl } from '@/utils/mediaUrl'

export default function ResearchPostPage() {
  const { slug } = useParams<{ slug: string }>()
  const { t, i18n } = useTranslation(['contact', 'common'])
  const dir = i18n.language === 'he' ? 'rtl' : 'ltr'
  const BackArrow = dir === 'rtl' ? ArrowRight : ArrowLeft

  const { data: post, isLoading, error } = useQuery({
    queryKey: ['blog-post', slug, i18n.language],
    queryFn: () => getBlogPost(slug!),
    enabled: !!slug,
  })

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString(i18n.language === 'he' ? 'he-IL' : 'en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  return (
    <PageLayout>

      <main className="max-w-4xl mx-auto px-6 py-10">
        {/* Back Link */}
        <Link
          to="/research"
          className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium mb-8"
        >
          <BackArrow className="w-4 h-4" />
          {t('contact:research.backToArticles')}
        </Link>

        {isLoading && (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
          </div>
        )}

        {error && (
          <div className="text-center py-20">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {t('contact:research.articleNotFound')}
            </h2>
            <p className="text-gray-500 mb-6">
              {t('contact:research.articleNotFoundDesc')}
            </p>
            <Link
              to="/research"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <BackArrow className="w-4 h-4" />
              {t('contact:research.backToArticles')}
            </Link>
          </div>
        )}

        {post && (
          <article>
            {/* Category Badge */}
            {post.category && (
              <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full mb-4">
                {post.category.name}
              </span>
            )}

            {/* Title */}
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 leading-tight">
              {post.title}
            </h1>

            {/* Meta */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-8">
              {post.author_name && (
                <div className="flex items-center gap-1.5">
                  <User className="w-4 h-4" />
                  <span>{post.author_name}</span>
                </div>
              )}
              {post.published_at && (
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>{formatDate(post.published_at)}</span>
                </div>
              )}
            </div>

            {/* Featured Image */}
            {post.featured_image_url && (
              <figure className="mb-8 overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                <img
                  src={normalizeMediaUrl(post.featured_image_url)}
                  alt={post.title}
                  className="w-full object-cover aspect-[2/1]"
                  loading="eager"
                  decoding="async"
                />
              </figure>
            )}

            {/* Content */}
            <div
              className="prose prose-lg max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-a:text-blue-600 prose-img:rounded-xl prose-img:my-8 prose-img:w-full prose-img:max-w-full"
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.content) }}
            />
          </article>
        )}
      </main>

    </PageLayout>
  )
}
