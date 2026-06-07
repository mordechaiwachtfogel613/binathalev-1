import type { ProductListItem, ProductDetail } from '@/api/products'

/**
 * A "book product" is one whose deliverable is a printed, shipped book
 * (rather than an on-screen slide deck). These products require shipping
 * collection and route through `/diagnosis/:id/book-checkout` →
 * `/diagnosis/:id/book-status` instead of the standard waiting/result pages.
 */
export function isBookProduct(
  product: Pick<ProductListItem | ProductDetail, 'result_layout' | 'requires_shipping'> | null | undefined
): boolean {
  if (!product) return false
  return product.result_layout === 'book' || product.requires_shipping === true
}
