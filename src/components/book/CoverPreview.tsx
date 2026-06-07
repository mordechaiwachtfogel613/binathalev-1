import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { previewCover } from '@/api/bookOrder'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'

interface CoverPreviewProps {
  productId: string
  bookTitle: string
}

/**
 * Live, server-rendered preview of the printed-book cover.
 *
 * Renders the HTML returned from `/book-orders/preview-cover` inside a
 * sandboxed iframe (no `allow-scripts`) — preventing XSS even if the cover
 * template is somehow tampered with. The user-typed `bookTitle` is debounced
 * to avoid spamming the server while the user types.
 */
export default function CoverPreview({ productId, bookTitle }: CoverPreviewProps): JSX.Element {
  const { t } = useTranslation('bookOrder')
  const debouncedTitle = useDebouncedValue(bookTitle.trim(), 350)

  const previewQuery = useQuery({
    queryKey: ['cover-preview', productId, debouncedTitle],
    queryFn: () => previewCover(productId, debouncedTitle || undefined),
    enabled: !!productId,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60,
  })

  return (
    <div className="w-full">
      <p className="text-sm font-semibold text-gray-700 mb-2">
        {t('preview.label')}
      </p>
      <div
        className="relative w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
        style={{ aspectRatio: '15 / 22' }}
      >
        {previewQuery.isLoading && !previewQuery.data && (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400 bg-gray-50">
            {t('preview.loading')}
          </div>
        )}
        {previewQuery.isError && (
          <div className="absolute inset-0 flex items-center justify-center text-red-600 bg-red-50 text-sm px-4 text-center">
            {t('preview.error')}
          </div>
        )}
        {previewQuery.data && (
          <iframe
            title={t('preview.iframeTitle')}
            // sandbox without `allow-scripts` blocks any JS execution from the
            // rendered HTML. Combined with server-side rendering via Jinja
            // SandboxedEnvironment, this gives defense in depth against XSS.
            sandbox=""
            srcDoc={previewQuery.data.html}
            className="absolute inset-0 h-full w-full border-0 pointer-events-none"
          />
        )}
      </div>
      <p className="text-xs text-gray-500 mt-2 text-center">{t('preview.hint')}</p>
    </div>
  )
}
