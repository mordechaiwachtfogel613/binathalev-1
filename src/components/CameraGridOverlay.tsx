/**
 * 3×3 rule-of-thirds grid overlay for camera preview.
 * Place inside a `position: relative` container covering the video element.
 */
export default function CameraGridOverlay() {
  return (
    <div className="absolute inset-0 pointer-events-none z-10">
      {/* Vertical lines at 1/3 and 2/3 */}
      <div className="absolute top-0 bottom-0 left-1/3 w-px bg-white/30" />
      <div className="absolute top-0 bottom-0 left-2/3 w-px bg-white/30" />
      {/* Horizontal lines at 1/3 and 2/3 */}
      <div className="absolute left-0 right-0 top-1/3 h-px bg-white/30" />
      <div className="absolute left-0 right-0 top-2/3 h-px bg-white/30" />
    </div>
  )
}
