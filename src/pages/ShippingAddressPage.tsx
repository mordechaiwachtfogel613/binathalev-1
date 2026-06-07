import { useEffect, useMemo } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'

import { getOrderShippingAddress, upsertOrderShippingAddress } from '@/api/orders'
import { Container, Button, PageLayout } from '@/components/ui'

function getErrorStatus(error: unknown): number | undefined {
  const maybeHttpError = error as { response?: { status?: number } }
  return maybeHttpError.response?.status
}

export default function ShippingAddressPage(): JSX.Element {
  const { orderId } = useParams<{ orderId: string }>()
  const [searchParams] = useSearchParams()
  const productId = searchParams.get('product_id')
  const navigate = useNavigate()
  const { t } = useTranslation(['checkout', 'common'])

  const schema = useMemo(
    () =>
      z.object({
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
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      country: 'IL',
    },
  })

  const shippingAddressQuery = useQuery({
    queryKey: ['order-shipping-address', orderId],
    queryFn: () => getOrderShippingAddress(orderId!),
    enabled: !!orderId,
    retry: false,
  })

  useEffect(() => {
    if (!shippingAddressQuery.data) {
      return
    }

    reset({
      recipient_name: shippingAddressQuery.data.recipient_name,
      phone: shippingAddressQuery.data.phone,
      city: shippingAddressQuery.data.city,
      street: shippingAddressQuery.data.street,
      house_number: shippingAddressQuery.data.house_number,
      apartment: shippingAddressQuery.data.apartment ?? '',
      postal_code: shippingAddressQuery.data.postal_code ?? '',
      country: shippingAddressQuery.data.country,
      delivery_notes: shippingAddressQuery.data.delivery_notes ?? '',
    })
  }, [shippingAddressQuery.data, reset])

  useEffect(() => {
    if (!orderId) {
      return
    }

    const status = getErrorStatus(shippingAddressQuery.error)
    if (status !== 409) {
      return
    }

    if (productId) {
      navigate(`/video?product_id=${productId}&order_id=${orderId}`, { replace: true })
    } else {
      navigate(`/video?order_id=${orderId}`, { replace: true })
    }
  }, [shippingAddressQuery.error, orderId, productId, navigate])

  const saveMutation = useMutation({
    mutationFn: (values: FormValues) =>
      upsertOrderShippingAddress(orderId!, {
        ...values,
        country: values.country.toUpperCase(),
      }),
    onSuccess: () => {
      if (productId) {
        navigate(`/video?product_id=${productId}&order_id=${orderId}`)
      } else {
        navigate(`/video?order_id=${orderId}`)
      }
    },
    onError: () => {
      alert('אירעה שגיאה. אנא נסה שוב.')
    },
  })

  const onSubmit = (values: FormValues): void => {
    if (!orderId) {
      return
    }
    saveMutation.mutate(values)
  }

  if (!orderId) {
    return (
      <PageLayout noFooter>
        <Container>
          <div className="py-16 text-center">
            <p className="text-red-600 mb-4">{t('checkout:shipping.missingOrderId')}</p>
            <Link to="/products">
              <Button variant="primary">{t('checkout:backToCatalog')}</Button>
            </Link>
          </div>
        </Container>
      </PageLayout>
    )
  }

  return (
    <PageLayout noFooter>
      <main className="py-10">
        <Container className="max-w-3xl">
          <div className="mb-8">
            <h1 className="text-3xl font-black text-gray-900 mb-2">{t('checkout:shipping.title')}</h1>
            <p className="text-gray-600">{t('checkout:shipping.subtitle')}</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="bg-white border border-gray-200 rounded-xl p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">{t('checkout:shipping.recipientName')}</label>
                <input {...register('recipient_name')} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
                {errors.recipient_name && <p className="text-sm text-red-600 mt-1">{errors.recipient_name.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">{t('checkout:shipping.phone')}</label>
                <input {...register('phone')} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
                {errors.phone && <p className="text-sm text-red-600 mt-1">{errors.phone.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">{t('checkout:shipping.city')}</label>
                <input {...register('city')} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
                {errors.city && <p className="text-sm text-red-600 mt-1">{errors.city.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">{t('checkout:shipping.street')}</label>
                <input {...register('street')} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
                {errors.street && <p className="text-sm text-red-600 mt-1">{errors.street.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">{t('checkout:shipping.houseNumber')}</label>
                <input {...register('house_number')} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
                {errors.house_number && <p className="text-sm text-red-600 mt-1">{errors.house_number.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">{t('checkout:shipping.apartment')}</label>
                <input {...register('apartment')} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">{t('checkout:shipping.postalCode')}</label>
                <input {...register('postal_code')} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">{t('checkout:shipping.country')}</label>
                <input {...register('country')} maxLength={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 uppercase" />
                {errors.country && <p className="text-sm text-red-600 mt-1">{errors.country.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">{t('checkout:shipping.deliveryNotes')}</label>
              <textarea {...register('delivery_notes')} rows={4} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
              {errors.delivery_notes && <p className="text-sm text-red-600 mt-1">{errors.delivery_notes.message}</p>}
            </div>

            {saveMutation.isError && (
              <p className="text-sm text-red-600">{t('checkout:shipping.saveError')}</p>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button type="submit" variant="primary" className="px-6" disabled={saveMutation.isPending || shippingAddressQuery.isLoading}>
                {saveMutation.isPending ? t('checkout:shipping.saving') : t('checkout:shipping.saveAndContinue')}
              </Button>
              <Link to="/dashboard">
                <Button type="button" variant="secondary" className="px-6">
                  {t('common:nav.dashboard')}
                </Button>
              </Link>
            </div>
          </form>
        </Container>
      </main>
    </PageLayout>
  )
}
