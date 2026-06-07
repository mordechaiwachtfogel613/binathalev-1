import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  useBlogCategories,
  useBlogPosts,
  useBlogPost,
  useCreateBlogCategory,
  useUpdateBlogCategory,
  useDeleteBlogCategory,
  useCreateBlogPost,
  useUpdateBlogPost,
  useDeleteBlogPost,
} from '@/features/admin/blog/useBlog'
import {
  BlogCategory,
  BlogPostListItem,
  BlogPostStatus,
  BlogPostLanguage,
  I18nField,
} from '@/api/admin/blog'
import RichTextEditor from '@/components/RichTextEditor'
import ImageUploader from '@/components/ImageUploader'
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  FileText,
  Tag,
  CheckCircle,
  Clock,
  Archive,
  Star,
  StarOff,
  Eye,
} from 'lucide-react'

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) {
    return fallback
  }

  const responseData = error.response?.data as
    | { detail?: unknown; message?: unknown }
    | undefined

  if (typeof responseData?.detail === 'string' && responseData.detail.trim()) {
    return responseData.detail
  }

  if (typeof responseData?.message === 'string' && responseData.message.trim()) {
    return responseData.message
  }

  return fallback
}

function getPlainTextContent(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

// ─────────────────────────────────────────────────────────
// CATEGORY MODAL
// ─────────────────────────────────────────────────────────

interface CategoryModalProps {
  category?: BlogCategory
  isOpen: boolean
  onClose: () => void
}

function CategoryModal({ category, isOpen, onClose }: CategoryModalProps) {
  const [formData, setFormData] = useState({
    slug: '',
    name: { he: '', en: '' } as I18nField,
    description: { he: '', en: '' } as I18nField,
    sort_order: 0,
    is_active: true,
  })
  const [submitError, setSubmitError] = useState<string | null>(null)

  const createMutation = useCreateBlogCategory()
  const updateMutation = useUpdateBlogCategory()

  useEffect(() => {
    setSubmitError(null)
    if (category) {
      setFormData({
        slug: category.slug,
        name: category.name,
        description: category.description || { he: '', en: '' },
        sort_order: category.sort_order,
        is_active: category.is_active,
      })
    } else {
      setFormData({
        slug: '',
        name: { he: '', en: '' },
        description: { he: '', en: '' },
        sort_order: 0,
        is_active: true,
      })
    }
  }, [category, isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    try {
      if (category) {
        await updateMutation.mutateAsync({
          id: category.id,
          data: {
            slug: formData.slug,
            name: formData.name,
            description: (formData.description.he || formData.description.en) ? formData.description : undefined,
            sort_order: formData.sort_order,
            is_active: formData.is_active,
          },
        })
      } else {
        await createMutation.mutateAsync({
          slug: formData.slug,
          name: formData.name,
          description: (formData.description.he || formData.description.en) ? formData.description : undefined,
          sort_order: formData.sort_order,
          is_active: formData.is_active,
        })
      }
      onClose()
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'שמירת הקטגוריה נכשלה. נסה שוב.'))
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">
            {category ? 'עריכת קטגוריה' : 'קטגוריה חדשה'}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Slug (מזהה ייחודי)
            </label>
            <input
              type="text"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              required
              disabled={!!category}
              dir="ltr"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                שם (עברית)
              </label>
              <input
                type="text"
                value={formData.name.he}
                onChange={(e) => setFormData({ ...formData, name: { ...formData.name, he: e.target.value } })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name (English)
              </label>
              <input
                type="text"
                value={formData.name.en}
                onChange={(e) => setFormData({ ...formData, name: { ...formData.name, en: e.target.value } })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                dir="ltr"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                תיאור (עברית)
              </label>
              <textarea
                value={formData.description.he}
                onChange={(e) => setFormData({ ...formData, description: { ...formData.description, he: e.target.value } })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                rows={2}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description (English)
              </label>
              <textarea
                value={formData.description.en}
                onChange={(e) => setFormData({ ...formData, description: { ...formData.description, en: e.target.value } })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                rows={2}
                dir="ltr"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                סדר מיון
              </label>
              <input
                type="number"
                value={formData.sort_order}
                onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <span className="text-sm text-gray-700">פעיל</span>
              </label>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            {submitError && (
              <p className="w-full text-sm text-red-600">{submitError}</p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="flex-1 bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {category ? 'עדכן' : 'צור'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              ביטול
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────
// POST MODAL
// ─────────────────────────────────────────────────────────

interface PostModalProps {
  post?: BlogPostListItem
  categories: BlogCategory[]
  isOpen: boolean
  onClose: () => void
}

function PostModal({ post, categories, isOpen, onClose }: PostModalProps) {
  const [formData, setFormData] = useState({
    slug: '',
    title: { he: '', en: '' } as I18nField,
    excerpt: { he: '', en: '' } as I18nField,
    content: { he: '', en: '' } as I18nField,
    featured_image_url: '',
    author_name: { he: '', en: '' } as I18nField,
    language: 'he' as BlogPostLanguage,
    category_id: '' as string | null,
    status: 'draft' as BlogPostStatus,
    is_featured: false,
    meta_title: { he: '', en: '' } as I18nField,
    meta_description: { he: '', en: '' } as I18nField,
  })
  const [submitError, setSubmitError] = useState<string | null>(null)
  // Forces RichTextEditor to remount once post detail is loaded.
  const [contentVersion, setContentVersion] = useState(0)

  const createMutation = useCreateBlogPost()
  const updateMutation = useUpdateBlogPost()

  // Fetch full post detail (includes content + SEO fields) when editing
  const { data: postDetail, isLoading: loadingDetail, isError: detailError } = useBlogPost(
    post?.id ?? '',
    { enabled: !!post?.id && isOpen },
  )

  // Reset basic fields when modal opens / post changes
  useEffect(() => {
    setSubmitError(null)
    if (post) {
      setFormData({
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt || { he: '', en: '' },
        content: { he: '', en: '' },
        featured_image_url: post.featured_image_url || '',
        author_name: post.author_name || { he: '', en: '' },
        language: post.language,
        category_id: post.category_id,
        status: post.status,
        is_featured: post.is_featured,
        meta_title: { he: '', en: '' },
        meta_description: { he: '', en: '' },
      })
    } else {
      setFormData({
        slug: '',
        title: { he: '', en: '' },
        excerpt: { he: '', en: '' },
        content: { he: '', en: '' },
        featured_image_url: '',
        author_name: { he: '', en: '' },
        language: 'he',
        category_id: null,
        status: 'draft',
        is_featured: false,
        meta_title: { he: '', en: '' },
        meta_description: { he: '', en: '' },
      })
    }
  }, [post, isOpen])

  const languageLabel = formData.language === 'he' ? 'עברית' : 'English'

  // Populate content & SEO once full detail loads.
  useEffect(() => {
    if (postDetail) {
      setFormData((prev) => ({
        ...prev,
        content: postDetail.content || { he: '', en: '' },
        meta_title: postDetail.meta_title || { he: '', en: '' },
        meta_description: postDetail.meta_description || { he: '', en: '' },
      }))
      setContentVersion(v => v + 1)
    }
  }, [postDetail])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    const normalizedSlug = formData.slug.trim()
    const language = formData.language
    const languageTitle = formData.title[language].trim()
    const languageContent = getPlainTextContent(formData.content[language])

    const toSingleLanguageField = (value: string): I18nField => {
      if (language === 'he') {
        return { he: value, en: '' }
      }
      return { he: '', en: value }
    }

    if (!normalizedSlug) {
      setSubmitError('יש להזין slug חוקי לפני שמירה.')
      return
    }

    if (!languageTitle) {
      setSubmitError(`יש להזין כותרת ב${languageLabel} לפני שמירה.`)
      return
    }

    if (!languageContent) {
      setSubmitError(`יש להזין תוכן ב${languageLabel} לפני שמירה.`)
      return
    }

    try {
      const data = {
        slug: normalizedSlug,
        title: toSingleLanguageField(languageTitle),
        excerpt: formData.excerpt[language]?.trim()
          ? toSingleLanguageField(formData.excerpt[language].trim())
          : undefined,
        content: toSingleLanguageField(formData.content[language]),
        featured_image_url: formData.featured_image_url || undefined,
        author_name: formData.author_name[language]?.trim()
          ? toSingleLanguageField(formData.author_name[language].trim())
          : undefined,
        language,
        category_id: formData.category_id || undefined,
        status: formData.status,
        is_featured: formData.is_featured,
        meta_title: formData.meta_title[language]?.trim()
          ? toSingleLanguageField(formData.meta_title[language].trim())
          : undefined,
        meta_description: formData.meta_description[language]?.trim()
          ? toSingleLanguageField(formData.meta_description[language].trim())
          : undefined,
      }
      if (post) {
        await updateMutation.mutateAsync({ id: post.id, data })
      } else {
        await createMutation.mutateAsync(data)
      }
      onClose()
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'שמירת הפוסט נכשלה. נסה שוב.'))
    }
  }

  const SectionHeader = ({ label }: { label: string }) => (
    <div className="flex items-center gap-3 mb-3 mt-6">
      <h3 className="text-sm font-semibold text-gray-700 whitespace-nowrap">{label}</h3>
      <div className="flex-1 h-px bg-gray-200" />
    </div>
  )

  const inputClass =
    'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm'

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-5xl max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Sticky header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">
            {post ? 'עריכת פוסט' : 'פוסט חדש'}
          </h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pb-6 pt-2">
          {/* ── פרטים בסיסיים ── */}
          <SectionHeader label="פרטים בסיסיים" />
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Slug (כתובת URL) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                className={inputClass}
                required
                dir="ltr"
                placeholder="my-article-title"
                disabled={!!post}
              />
              {post && (
                <p className="mt-1 text-xs text-gray-400">לא ניתן לשנות slug לאחר יצירת הפוסט</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">שפת הפוסט <span className="text-red-500">*</span></label>
              <select
                value={formData.language}
                onChange={(e) => {
                  const nextLanguage = e.target.value as BlogPostLanguage
                  setFormData({ ...formData, language: nextLanguage })
                }}
                className={inputClass}
              >
                <option value="he">עברית</option>
                <option value="en">English</option>
              </select>
              <p className="mt-1 text-xs text-gray-500">הפוסט יוצג רק בשפת האתר המתאימה.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {formData.language === 'he' ? 'כותרת' : 'Title'} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.title[formData.language]}
                onChange={(e) => setFormData({
                  ...formData,
                  title: { ...formData.title, [formData.language]: e.target.value },
                })}
                className={inputClass}
                required
                dir={formData.language === 'he' ? 'rtl' : 'ltr'}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {formData.language === 'he' ? 'תקציר' : 'Excerpt'}
              </label>
              <textarea
                value={formData.excerpt[formData.language]}
                onChange={(e) => setFormData({
                  ...formData,
                  excerpt: { ...formData.excerpt, [formData.language]: e.target.value },
                })}
                className={inputClass}
                rows={2}
                dir={formData.language === 'he' ? 'rtl' : 'ltr'}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {formData.language === 'he' ? 'שם מחבר' : 'Author Name'}
              </label>
              <input
                type="text"
                value={formData.author_name[formData.language]}
                onChange={(e) => setFormData({
                  ...formData,
                  author_name: { ...formData.author_name, [formData.language]: e.target.value },
                })}
                className={inputClass}
                dir={formData.language === 'he' ? 'rtl' : 'ltr'}
              />
            </div>
          </div>

          {/* ── תמונה ראשית ── */}
          <SectionHeader label="תמונה ראשית" />
          <ImageUploader
            value={formData.featured_image_url || undefined}
            onChange={(url) => setFormData({ ...formData, featured_image_url: url })}
          />

          {/* ── תוכן ── */}
          <SectionHeader label="תוכן" />
          {post && loadingDetail && (
            <p className="text-sm text-gray-400 mb-2">טוען תוכן...</p>
          )}
          {post && detailError && (
            <p className="text-sm text-red-500 mb-2">שגיאה בטעינת התוכן. נסה לרענן את העמוד.</p>
          )}
          <RichTextEditor
            key={`${formData.language}-${contentVersion}`}
            value={formData.content[formData.language]}
            onChange={(html) => setFormData((prev) => ({
              ...prev,
              content: { ...prev.content, [prev.language]: html },
            }))}
            dir={formData.language === 'he' ? 'rtl' : 'ltr'}
            placeholder={formData.language === 'he' ? 'תוכן הפוסט בעברית...' : 'Post content in English...'}
          />

          {/* ── הגדרות ── */}
          <SectionHeader label="הגדרות" />
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">קטגוריה</label>
              <select
                value={formData.category_id || ''}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value || null })}
                className={inputClass}
              >
                <option value="">ללא קטגוריה</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name.he || cat.name.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">סטטוס</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as BlogPostStatus })}
                className={inputClass}
              >
                <option value="draft">טיוטה</option>
                <option value="published">פורסם</option>
                <option value="archived">ארכיון</option>
              </select>
            </div>
            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_featured}
                  onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <span className="text-sm text-gray-700">פוסט מומלץ</span>
              </label>
            </div>
          </div>

          {/* ── SEO ── */}
          <SectionHeader label="SEO (אופציונלי)" />
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {formData.language === 'he' ? 'כותרת SEO' : 'SEO Title'}
              </label>
              <input
                type="text"
                value={formData.meta_title[formData.language]}
                onChange={(e) => setFormData({
                  ...formData,
                  meta_title: { ...formData.meta_title, [formData.language]: e.target.value },
                })}
                className={inputClass}
                dir={formData.language === 'he' ? 'rtl' : 'ltr'}
                placeholder={formData.language === 'he' ? 'כותרת עמוד לגוגל...' : 'Page title for Google...'}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {formData.language === 'he' ? 'תיאור מטא' : 'Meta Description'}
              </label>
              <textarea
                value={formData.meta_description[formData.language]}
                onChange={(e) => setFormData({
                  ...formData,
                  meta_description: { ...formData.meta_description, [formData.language]: e.target.value },
                })}
                className={inputClass}
                rows={2}
                dir={formData.language === 'he' ? 'rtl' : 'ltr'}
                placeholder={formData.language === 'he' ? 'תיאור קצר לגוגל (עד 160 תווים)...' : 'Short description for Google (up to 160 chars)...'}
              />
            </div>
          </div>

          {/* Actions */}
          {submitError && (
            <p className="mt-5 text-sm text-red-600">{submitError}</p>
          )}
          <div className="flex gap-3 pt-6 border-t border-gray-200 mt-6">
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="flex-1 bg-indigo-600 text-white py-2.5 px-4 rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium"
            >
              {createMutation.isPending || updateMutation.isPending
                ? 'שומר...'
                : post ? 'עדכן פוסט' : 'צור פוסט'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium"
            >
              ביטול
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────

type Tab = 'posts' | 'categories'

export default function BlogPage() {
  const [activeTab, setActiveTab] = useState<Tab>('posts')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<BlogPostStatus | ''>('')
  const [languageFilter, setLanguageFilter] = useState<BlogPostLanguage | ''>('')
  
  // Modal state
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [postModalOpen, setPostModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<BlogCategory | undefined>()
  const [editingPost, setEditingPost] = useState<BlogPostListItem | undefined>()

  // Data
  const { data: categories = [], isLoading: loadingCategories } = useBlogCategories(true)
  const { data: postsData, isLoading: loadingPosts } = useBlogPosts({
    page,
    page_size: 10,
    search: search || undefined,
    status: statusFilter || undefined,
    language: languageFilter || undefined,
  })
  
  const deleteCategoryMutation = useDeleteBlogCategory()
  const deletePostMutation = useDeleteBlogPost()
  const updatePostMutation = useUpdateBlogPost()

  const handleEditCategory = (cat: BlogCategory) => {
    setEditingCategory(cat)
    setCategoryModalOpen(true)
  }

  const handleDeleteCategory = async (cat: BlogCategory) => {
    if (window.confirm(`למחוק את הקטגוריה "${cat.name.he}"?`)) {
      await deleteCategoryMutation.mutateAsync(cat.id)
    }
  }

  const handleEditPost = (post: BlogPostListItem) => {
    setEditingPost(post)
    setPostModalOpen(true)
  }

  const handleDeletePost = async (post: BlogPostListItem) => {
    if (window.confirm(`למחוק את הפוסט "${post.title.he}"?`)) {
      await deletePostMutation.mutateAsync(post.id)
    }
  }

  const handleToggleFeatured = async (post: BlogPostListItem) => {
    await updatePostMutation.mutateAsync({
      id: post.id,
      data: { is_featured: !post.is_featured },
    })
  }

  const getStatusBadge = (status: BlogPostStatus) => {
    switch (status) {
      case 'published':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
            <CheckCircle className="w-3 h-3" />
            פורסם
          </span>
        )
      case 'draft':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-yellow-700 bg-yellow-100 rounded-full">
            <Clock className="w-3 h-3" />
            טיוטה
          </span>
        )
      case 'archived':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded-full">
            <Archive className="w-3 h-3" />
            ארכיון
          </span>
        )
    }
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">ניהול בלוג</h1>
        <p className="text-gray-600 mt-1">ניהול מאמרים וקטגוריות למדור מחקר</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex gap-4">
          <button
            onClick={() => setActiveTab('posts')}
            className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'posts'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <FileText className="w-4 h-4 inline-block ml-1" />
            פוסטים
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'categories'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Tag className="w-4 h-4 inline-block ml-1" />
            קטגוריות
          </button>
        </nav>
      </div>

      {/* POSTS TAB */}
      {activeTab === 'posts' && (
        <>
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="חיפוש..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 w-64"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value as BlogPostStatus | ''); setPage(1) }}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">כל הסטטוסים</option>
                <option value="draft">טיוטה</option>
                <option value="published">פורסם</option>
                <option value="archived">ארכיון</option>
              </select>
              <select
                value={languageFilter}
                onChange={(e) => { setLanguageFilter(e.target.value as BlogPostLanguage | ''); setPage(1) }}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">כל השפות</option>
                <option value="he">עברית</option>
                <option value="en">English</option>
              </select>
            </div>
            <button
              onClick={() => { setEditingPost(undefined); setPostModalOpen(true) }}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" />
              פוסט חדש
            </button>
          </div>

          {/* Posts Table */}
          {loadingPosts ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">כותרת</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">שפה</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">קטגוריה</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">סטטוס</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">מומלץ</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">תאריך</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">פעולות</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {postsData?.items.map((post) => (
                    <tr key={post.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{post.title.he || post.title.en}</div>
                        <div className="text-sm text-gray-500" dir="ltr">{post.slug}</div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        <span className="inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                          {post.language === 'he' ? 'עברית' : 'English'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {post.category?.name.he || post.category?.name.en || '-'}
                      </td>
                      <td className="px-4 py-3">
                        {getStatusBadge(post.status)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleToggleFeatured(post)}
                          className={`p-1 rounded ${post.is_featured ? 'text-yellow-500' : 'text-gray-300 hover:text-gray-500'}`}
                        >
                          {post.is_featured ? <Star className="w-5 h-5 fill-current" /> : <StarOff className="w-5 h-5" />}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {post.published_at
                          ? new Date(post.published_at).toLocaleDateString('he-IL')
                          : new Date(post.created_at).toLocaleDateString('he-IL')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {post.status === 'published' && (
                            <a
                              href={`/research/${post.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 text-gray-400 hover:text-blue-600"
                              title="צפייה"
                            >
                              <Eye className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            onClick={() => handleEditPost(post)}
                            className="p-1 text-gray-400 hover:text-indigo-600"
                            title="עריכה"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeletePost(post)}
                            className="p-1 text-gray-400 hover:text-red-600"
                            title="מחיקה"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(!postsData || postsData.items.length === 0) && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-gray-500">
                        לא נמצאו פוסטים
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Pagination */}
              {postsData && postsData.total_pages > 1 && (
                <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
                  <div className="text-sm text-gray-500">
                    עמוד {postsData.page} מתוך {postsData.total_pages} ({postsData.total} פוסטים)
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={!postsData.has_prev}
                      className="p-2 rounded hover:bg-gray-100 disabled:opacity-50"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setPage(p => p + 1)}
                      disabled={!postsData.has_next}
                      className="p-2 rounded hover:bg-gray-100 disabled:opacity-50"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* CATEGORIES TAB */}
      {activeTab === 'categories' && (
        <>
          <div className="flex justify-end mb-4">
            <button
              onClick={() => { setEditingCategory(undefined); setCategoryModalOpen(true) }}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" />
              קטגוריה חדשה
            </button>
          </div>

          {loadingCategories ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">שם</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">Slug</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">סדר</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">סטטוס</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">פעולות</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{cat.name.he || cat.name.en}</div>
                        {cat.name.en && cat.name.he && (
                          <div className="text-sm text-gray-500" dir="ltr">{cat.name.en}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600" dir="ltr">{cat.slug}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{cat.sort_order}</td>
                      <td className="px-4 py-3">
                        {cat.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
                            <CheckCircle className="w-3 h-3" />
                            פעיל
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded-full">
                            לא פעיל
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEditCategory(cat)}
                            className="p-1 text-gray-400 hover:text-indigo-600"
                            title="עריכה"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(cat)}
                            className="p-1 text-gray-400 hover:text-red-600"
                            title="מחיקה"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {categories.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center text-gray-500">
                        לא נמצאו קטגוריות
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <CategoryModal
        category={editingCategory}
        isOpen={categoryModalOpen}
        onClose={() => { setCategoryModalOpen(false); setEditingCategory(undefined) }}
      />
      {postModalOpen && (
        <PostModal
          key={editingPost?.id ?? 'new'}
          post={editingPost}
          categories={categories.filter(c => c.is_active)}
          isOpen={postModalOpen}
          onClose={() => { setPostModalOpen(false); setEditingPost(undefined) }}
        />
      )}
    </div>
  )
}
