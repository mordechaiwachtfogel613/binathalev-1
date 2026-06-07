/**
 * Full-screen centered spinner.
 * Used as the Suspense fallback for lazy-loaded routes.
 */
export function PageSpinner() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div
        className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"
        role="status"
        aria-label="Loading"
      />
    </div>
  )
}
