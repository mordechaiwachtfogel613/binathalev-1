import { useRef, useState } from 'react'
import { Upload, X, ImageIcon, Loader2 } from 'lucide-react'
import { initiateImageUpload, uploadImageToS3 } from '@/api/admin/blog'
import { normalizeMediaUrl } from '@/utils/mediaUrl'

const MAX_SIZE_MB = 5
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']

interface ImageUploaderProps {
  value?: string
  onChange: (url: string) => void
}

export default function ImageUploader({ value, onChange }: ImageUploaderProps): JSX.Element {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = async (file: File): Promise<void> => {
    setError(null)

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('סוג קובץ לא נתמך. יש להעלות תמונה מסוג JPEG, PNG, WebP או GIF.')
      return
    }

    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`הקובץ גדול מדי. הגודל המקסימלי הוא ${MAX_SIZE_MB}MB.`)
      return
    }

    setUploading(true)
    setProgress(0)

    try {
      const { upload_url, upload_fields, image_url } = await initiateImageUpload({
        filename: file.name,
        content_type: file.type,
        file_size_bytes: file.size,
      })

      await uploadImageToS3(upload_url, upload_fields, file, setProgress)
      onChange(image_url)
    } catch {
      setError('העלאה נכשלה. אנא נסה שוב.')
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0]
    if (file) void handleFile(file)
    // Reset so the same file can be re-selected if needed
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent): void => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void handleFile(file)
  }

  const handleDragOver = (e: React.DragEvent): void => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (): void => setIsDragOver(false)

  const handleRemove = (): void => {
    onChange('')
    setError(null)
  }

  // Show current image preview
  if (value && !uploading) {
    return (
      <div className="relative group">
        <img
          src={normalizeMediaUrl(value)}
          alt="תמונה ראשית"
          className="w-full h-48 object-cover rounded-lg border border-gray-200"
        />
        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all rounded-lg flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="px-3 py-1.5 bg-white text-gray-800 text-sm font-medium rounded-lg shadow hover:bg-gray-50"
          >
            שנה תמונה
          </button>
          <button
            type="button"
            onClick={handleRemove}
            className="p-1.5 bg-red-600 text-white rounded-lg shadow hover:bg-red-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_TYPES.join(',')}
          onChange={handleInputChange}
          className="hidden"
        />
      </div>
    )
  }

  // Upload zone
  return (
    <div>
      <div
        onClick={() => !uploading && inputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`
          relative flex flex-col items-center justify-center gap-3 h-40 rounded-lg border-2 border-dashed cursor-pointer transition-colors
          ${uploading ? 'cursor-default' : ''}
          ${isDragOver ? 'border-indigo-400 bg-indigo-50' : 'border-gray-300 bg-gray-50 hover:border-indigo-400 hover:bg-indigo-50'}
        `}
      >
        {uploading ? (
          <>
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            <p className="text-sm text-gray-600">מעלה... {progress}%</p>
            <div className="w-48 h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </>
        ) : (
          <>
            <div className="p-3 bg-indigo-100 rounded-full">
              {isDragOver ? (
                <ImageIcon className="w-6 h-6 text-indigo-600" />
              ) : (
                <Upload className="w-6 h-6 text-indigo-600" />
              )}
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-700">
                {isDragOver ? 'שחרר להעלאה' : 'לחץ להעלאה או גרור תמונה לכאן'}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                JPEG, PNG, WebP, GIF · עד {MAX_SIZE_MB}MB
              </p>
            </div>
          </>
        )}
      </div>

      {error && (
        <p className="mt-1.5 text-sm text-red-600">{error}</p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_TYPES.join(',')}
        onChange={handleInputChange}
        className="hidden"
      />
    </div>
  )
}
