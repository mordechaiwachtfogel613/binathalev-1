import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getMediaPreviewUrl } from '@/api/media'
import { Play } from 'lucide-react'

interface VideoThumbnailProps {
  mediaId: string
  className?: string
}

/**
 * Displays the first frame of a video as a thumbnail.
 * Fetches a presigned S3 URL and uses <video #t=0.1> to show a still frame.
 */
export default function VideoThumbnail({ mediaId, className = '' }: VideoThumbnailProps) {
  const [error, setError] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['media-preview-url', mediaId],
    queryFn: () => getMediaPreviewUrl(mediaId),
    staleTime: 10 * 60 * 1000, // 10 minutes (presigned URLs typically expire in 15-60 min)
    retry: 1,
  })

  const previewUrl = data?.preview_url

  if (isLoading) {
    return (
      <div className={`w-full h-full flex items-center justify-center bg-gray-100 ${className}`}>
        <div className="animate-pulse w-10 h-10 rounded-full bg-gray-200" />
      </div>
    )
  }

  if (!previewUrl || error) {
    return (
      <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-50 ${className}`}>
        <Play className="w-10 h-10 text-gray-300" />
      </div>
    )
  }

  return (
    <video
      src={`${previewUrl}#t=0.1`}
      preload="metadata"
      muted
      playsInline
      className={`w-full h-full object-cover ${className}`}
      onError={() => setError(true)}
    />
  )
}
