import { ReactNode } from 'react'
import type { ProductListItem } from '@/api/products'

export interface DiagnosisTypeCardProps {
  product: ProductListItem
  variant?: 'grid' | 'selectable'
  isSelected?: boolean
  onSelect?: (productId: string) => void
  children?: ReactNode
}

/**
 * Shared component for rendering diagnosis type cards
 * Supports two layouts:
 * - grid: For homepage product browsing (with image placeholder and link)
 * - selectable: For diagnosis creation (with radio button selection)
 */
export default function DiagnosisTypeCard({
  product,
  variant = 'grid',
  isSelected = false,
  onSelect,
  children,
}: DiagnosisTypeCardProps) {
  const handleClick = () => {
    if (variant === 'selectable' && onSelect) {
      onSelect(product.id)
    }
  }

  if (variant === 'selectable') {
    return (
      <div
        onClick={handleClick}
        className={`
          p-6 border-2 rounded-lg cursor-pointer transition-all duration-200
          ${
            isSelected
              ? 'border-blue-600 bg-blue-50 shadow-md'
              : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
          }
        `}
      >
        <div className="flex items-center gap-4">
          <div
            className={`
            w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0
            ${
              isSelected
                ? 'border-blue-600 bg-blue-600'
                : 'border-gray-300'
            }
          `}
          >
            {isSelected && (
              <svg
                className="w-4 h-4 text-white"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            )}
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-gray-900">
              {product.title}
            </h3>
            {product.description && (
              <p className="text-gray-600 mt-1">{product.description}</p>
            )}
            {product.price && (
              <p className="text-blue-600 font-semibold mt-2">
                {(product.price.amount_cents / 100).toFixed(2)} {product.price.currency}
              </p>
            )}
          </div>
        </div>
        {children}
      </div>
    )
  }

  // Grid variant
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-8 hover:shadow-lg transition-shadow">
      {/* Placeholder image area */}
      <div className="w-full h-40 bg-gray-100 rounded-xl mb-6"></div>

      <h3 className="text-xl font-bold text-gray-900 mb-2">
        {product.title}
      </h3>
      {product.description && (
        <p className="text-gray-600 mb-4 line-clamp-2">
          {product.description}
        </p>
      )}
      {product.price && (
        <p className="text-3xl font-bold text-gray-900 mb-6">
          {(product.price.amount_cents / 100).toFixed(2)} {product.price.currency}
        </p>
      )}
      {children}
    </div>
  )
}
