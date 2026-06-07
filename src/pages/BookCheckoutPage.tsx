import { useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'

import { getDiagnosis } from '@/api/diagnosis'
import { getProductById } from '@/api/products'
import {
  createBookOrder,
  getBookOrderByDiagnosis,
  type BookOrderCreateRequest,
} from '@/api/bookOrder'
import { getOrderShippingAddress } from '@/api/orders'
import { Button, Container, PageLayout } from '@/components/ui'
import CoverPreview from '@/components/book/CoverPreview'

export default function BookCheckoutPage(): JSX.Element {
  const { diagnosisId } = useParams<{ diagnosisId: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation(['bookOrder', 'checkout', 'common'])

  const diagnosisQuery = useQuery({
    queryKey: ['diagnosis', diagnosisId],
    queryFn: () => getDiagnosis(diagnosisId!),
    enabled: !!diagnosisId,
  })

  const productQuery = useQuery({
    queryKey: ['product', diagnosisQuery.data?.product_id, i18n.language],
    queryFn: () => getProductById(diagnosisQuery.data!.product_id),
    enabled: !!diagnosisQuery.data?.product_id,
  })

  const existingBookOrderQuery = useQuery({
    queryKey: ['book-order', diagnosisId],
    queryFn: () => getBookOrderByDiagnosis(diagnosisId!),
    enabled: !!diagnosisId,
    retry: false,
  })

  const existingShippingQuery = useQuery({
    queryKey: ['order-shipping-address', diagnosisQuery.data?.product_id],
    queryFn: () => getOrderShippingAddress(diagnosisQuery.data!.id /* placeholder */),
    enabled: false, // The diagnosis run doesn't expose order_id directly here; we fall back to BookOrder defaults instead.
  })

  const schema = useMemo(
    () =>
      z.object({
        book_title: z
          .string()
          .trim()
          .max(120, t('bookOrder:validation.bookTitleTooLong'))
          .optional()
          .or(z.literal('')),
        recipient_name: z.string().min(2, t('checkout:shipping.validation.recipientName')),
        phone: z.string().min(7, t('checkout:shipping.validation.phone')),
        city: z.string().min(2, t('checkout:shipping.validation.city')),
        street: z.string().min(2, t('checkout:shipping.validation.street')),
        house_number: z.string().min(1, t('checkout:shipping.validation.houseNumber')),
        apartment: z.string().optional(),
        postal_code: z.string().optional(),
        country: z.string().min(2).max(2),
        delivery_notes: z.string().max(500).optional(),
      }),
    [t]
  )

  type FormValues = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      country: 'IL',
      book_title: '',
    },
  })

  // Pre-fill book_title from product title (or existing book order) once data loads.
  useEffect(() => {
    const existing = existingBookOrderQuery.data
    if (existing) {
      reset((prev) => ({
        ...prev,
        book_title: existing.book_title ?? prev.book_title ?? '',
      }))
    } else if (productQuery.data) {
      reset((prev) => ({
        ...prev,
        book_title: prev.book_title || productQuery.data!.title,
      }))
    }
  }, [existingBookOrderQuery.data, productQuery.data, reset])

  const watchedTitle = watch('book_title') || productQuery.data?.title || ''

  const submitMutation = useMutation({
    mutationFn: (values: FormValues) => {
      const payload: BookOrderCreateRequest = {
        book_title: values.book_title?.trim() || undefined,
        address: {
          recipient_name: values.recipient_name,
          phone: values.phone,
          city: values.city,
          street: values.street,
          house_number: values.house_number,
          apartment: values.apartment || undefined,
          postal_code: values.postal_code || undefined,
          country: values.country.toUpperCase(),
          delivery_notes: values.delivery_notes || undefined,
        },
      }
      return createBookOrder(diagnosisId!, payload)
    },
    onSuccess: (created) => {
      // Prime the cache so the status page sees the freshly-created order
      // immediately instead of the stale `null` from the initial checkout load.
      queryClient.setQueryData(['book-order', diagnosisId], created)
      void queryClient.invalidateQueries({ queryKey: ['book-order', diagnosisId] })
      navigate(`/diagnosis/${diagnosisId}/book-status`)
    },
    onError: () => {
      alert('אירעה שגיאה. אנא נסה שוב.')
    },
  })

  const onSubmit = (values: FormValues): void => {
    if (!diagnosisId) return
    submitMutation.mutate(values)
  }

  void existingShippingQuery // kept for future pre-fill from prior shipping address

  if (!diagnosisId) {
    return (
      <PageLayout noFooter>
        <Container className="py-16">
          <p className="text-red-600">{t('bookOrder:errors.missingDiagnosisId')}</p>
        </Container>
      </PageLayout>
    )
  }

  return (
    <PageLayout noFooter>
      <main className="py-10">
        <Container className="max-w-6xl">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-black text-gray-900 mb-2">
              {t('bookOrder:checkout.title')}
            </h1>
            <p className="text-gray-600 max-w-2xl mx-auto">
              {t('bookOrder:checkout.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
            {/* Form */}
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="bg-white border border-gray-200 rounded-xl p-6 space-y-5"
            >
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  {t('bookOrder:fields.bookTitle.label')}
                </label>
                <input
                  {...register('book_title')}
                  placeholder={productQuery.data?.title ?? ''}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {t('bookOrder:fields.bookTitle.hint')}
                </p>
                {errors.book_title && (
                  <p className="text-sm text-red-600 mt-1">{errors.book_title.message}</p>
                )}
              </div>

              <div className="border-t border-gray-100 pt-5">
                <h2 className="text-lg font-bold text-gray-900 mb-3">
                  {t('bookOrder:checkout.shippingHeader')}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      {t('checkout:shipping.recipientName')}
                    </label>
                    <input
                      {...register('recipient_name')}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />
                    {errors.recipient_name && (
                      <p className="text-sm text-red-600 mt-1">{errors.recipient_name.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      {t('checkout:shipping.phone')}
                    </label>
                    <input
                      {...register('phone')}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />
                    {errors.phone && (
                      <p className="text-sm text-red-600 mt-1">{errors.phone.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      {t('checkout:shipping.city')}
                    </label>
                    <input
                      {...register('city')}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />
                    {errors.city && (
                      <p className="text-sm text-red-600 mt-1">{errors.city.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      {t('checkout:shipping.street')}
                    </label>
                    <input
                      {...register('street')}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />
                    {errors.street && (
                      <p className="text-sm text-red-600 mt-1">{errors.street.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      {t('checkout:shipping.houseNumber')}
                    </label>
                    <input
                      {...register('house_number')}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />
                    {errors.house_number && (
                      <p className="text-sm text-red-600 mt-1">{errors.house_number.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      {t('checkout:shipping.apartment')}
                    </label>
                    <input
                      {...register('apartment')}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      {t('checkout:shipping.postalCode')}
                    </label>
                    <input
                      {...register('postal_code')}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      {t('checkout:shipping.country')}
                    </label>
                    <input
                      {...register('country')}
                      maxLength={2}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 uppercase"
                    />
                    {errors.country && (
                      <p className="text-sm text-red-600 mt-1">{errors.country.message}</p>
                    )}
                  </div>
                </div>
                <div className="mt-4">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    {t('checkout:shipping.deliveryNotes')}
                  </label>
                  <textarea
                    {...register('delivery_notes')}
                    rows={3}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              {submitMutation.isError && (
                <p className="text-sm text-red-600">{t('bookOrder:errors.submitFailed')}</p>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  className="px-6"
                  disabled={submitMutation.isPending}
                >
                  {submitMutation.isPending
                    ? t('bookOrder:checkout.submitting')
                    : t('bookOrder:checkout.submit')}
                </Button>
              </div>
            </form>

            {/* Live cover preview */}
            <div className="lg:sticky lg:top-24">
              {diagnosisQuery.data?.product_id && (
                <CoverPreview
                  productId={diagnosisQuery.data.product_id}
                  bookTitle={watchedTitle}
                />
              )}
            </div>
          </div>
        </Container>
      </main>
    </PageLayout>
  )
}
