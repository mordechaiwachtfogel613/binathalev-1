/**
 * Centralized currency formatting utility.
 *
 * Rules:
 *  - Hebrew UI → ILS (₪)
 *  - English UI → USD ($)
 *  - The actual Stripe charge always happens in ILS.
 */

/** Map UI language to default display currency */
export function currencyForLanguage(lang: string): string {
  return lang === 'he' ? 'ILS' : 'USD'
}

/** Locale string for Intl.NumberFormat */
function localeForLanguage(lang: string): string {
  return lang === 'he' ? 'he-IL' : 'en-US'
}

/**
 * Format an amount in cents as a localised currency string.
 *
 * @param cents       Amount in cents (agorot / US-cents)
 * @param currency    ISO-4217 currency code (ILS, USD, EUR …)
 * @param lang        Current UI language (`he` | `en`)
 * @param fractionDigits  Minimum fraction digits (default 0)
 */
export function formatPrice(
  cents: number,
  currency: string,
  lang: string,
  fractionDigits = 0,
): string {
  return new Intl.NumberFormat(localeForLanguage(lang), {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
  }).format(cents / 100)
}

/**
 * Convenience wrapper used in admin pages that always display in ILS.
 */
export function formatCurrencyILS(cents: number): string {
  return `₪${(cents / 100).toLocaleString('he-IL')}`
}
