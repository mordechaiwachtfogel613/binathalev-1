import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination, Keyboard } from 'swiper/modules'
import type { Swiper as SwiperType } from 'swiper'
import DOMPurify from 'dompurify'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'
import { ChevronRight, ChevronLeft } from 'lucide-react'

interface Slide {
  title: string
  content: string
  kind?: 'chapter' | 'content'
}

interface PresentationViewerProps {
  slides: Slide[]
  isRtl?: boolean
}

export function PresentationViewer({ slides, isRtl = true }: PresentationViewerProps) {
  const [swiper, setSwiper] = useState<SwiperType | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const { t } = useTranslation('common')

  // Sanitize HTML content to prevent XSS attacks
  const sanitizeContent = (html: string) => {
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'a', 'span', 'div'],
      ALLOWED_ATTR: ['href', 'target', 'rel', 'class'],
      ALLOW_DATA_ATTR: false,
    })
  }

  return (
    <div className="w-full" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Main Presentation Card */}
      <div className="border-4 border-gray-200 shadow-2xl overflow-hidden aspect-[16/9] bg-white flex flex-col">
        <Swiper
          modules={[Navigation, Pagination, Keyboard]}
          spaceBetween={0}
          slidesPerView={1}
          navigation={false}
          pagination={{
            type: 'fraction',
            el: '.swiper-pagination-custom',
          }}
          keyboard={{
            enabled: true,
            onlyInViewport: true,
          }}
          dir={isRtl ? 'rtl' : 'ltr'}
          simulateTouch={false}
          onSwiper={setSwiper}
          onSlideChange={(swiper) => setCurrentIndex(swiper.activeIndex)}
          className="w-full h-full"
        >
          {slides.map((slide, index) => (
            <SwiperSlide key={index}>
              {slide.kind === 'chapter' ? (
                /* Chapter divider slide — large centred title, dark background */
                <div
                  className="w-full h-full flex flex-col justify-center items-center text-center p-8 md:p-16 bg-slate-900"
                  dir={isRtl ? 'rtl' : 'ltr'}
                >
                  <h2 className="text-4xl md:text-5xl font-black text-yellow-400 leading-tight select-text">
                    {slide.title}
                  </h2>
                </div>
              ) : (
                /* Content slide */
                <div
                  className="w-full h-full flex flex-col justify-center items-center text-center p-8 md:p-12 bg-white overflow-y-auto select-text cursor-auto"
                  dir={isRtl ? 'rtl' : 'ltr'}
                >
                  <h2 className="text-3xl md:text-4xl font-black mb-4 md:mb-6 text-blue-600 select-text">
                    {slide.title}
                  </h2>
                  <div
                    className="text-lg md:text-xl text-gray-700 max-w-4xl leading-relaxed overflow-auto max-h-[60vh] px-4 select-text"
                    dangerouslySetInnerHTML={{ __html: sanitizeContent(slide.content) }}
                  />
                </div>
              )}
            </SwiperSlide>
          ))}
        </Swiper>

        {/* Navigation Controls */}
        <div className="bg-gray-50 border-t-2 border-gray-100 p-4 md:p-6 flex justify-between items-center" dir={isRtl ? 'rtl' : 'ltr'}>
          <button
            className="flex items-center gap-2 px-3 md:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold text-sm md:text-base"
            disabled={currentIndex === 0}
            onClick={() => swiper?.slidePrev()}
          >
            {isRtl ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
            <span>{t('previous')}</span>
          </button>

          <div className="swiper-pagination-custom font-bold text-gray-500 text-base md:text-lg" />

          <button
            className="flex items-center gap-2 px-3 md:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold text-sm md:text-base"
            disabled={currentIndex === slides.length - 1}
            onClick={() => swiper?.slideNext()}
          >
            <span>{t('next')}</span>
            {isRtl ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>
        </div>
      </div>

      {/* Thumbnails */}
      <div className="mt-4 md:mt-8" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="flex gap-2 md:gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-gray-300">
          {slides.map((slide, index) => (
            <button
              key={index}
              onClick={() => swiper?.slideTo(index)}
              className={`flex-shrink-0 w-24 sm:w-32 md:w-40 aspect-video border-2 transition-all p-1 md:p-2 text-xs font-bold text-center flex flex-col justify-center overflow-hidden rounded-md ${
                currentIndex === index
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 bg-white hover:border-gray-400'
              } ${slide.kind === 'chapter' ? 'bg-slate-800 text-yellow-400 border-slate-600' : ''}`}
            >
              <span className="truncate max-w-full">{slide.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
