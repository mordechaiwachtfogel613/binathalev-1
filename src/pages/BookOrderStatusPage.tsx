import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, Clock, Package, Truck, AlertCircle, Sparkles } from 'lucide-react'

import { getBookOrderByDiagnosis, type BookOrderStatus } from '@/api/bookOrder'
import { getDiagnosis } from '@/api/diagnosis'
import { Badge, Button, Card, Container, PageLayout } from '@/components/ui'

type StageKey = 'creating' | 'pending' | 'printed' | 'shipped' | 'delivered'
type StatusKey = BookOrderStatus['status']

const STAGE_ORDER: StageKey[] = ['creating', 'pending', 'printed', 'shipped', 'delivered']

const STATUS_TO_STAGE_INDEX: Record<StatusKey, number> = {
  awaiting_approval: 0,
  pending: 1,
  printed: 2,
  shipped: 3,
  delivered: 4,
  failed: -1,
}

const STAGE_ICONS: Record<StageKey, JSX.Element> = {
  creating: <Sparkles className="w-5 h-5" />,
  pending: <Clock className="w-5 h-5" />,
  printed: <Package className="w-5 h-5" />,
  shipped: <Truck className="w-5 h-5" />,
  delivered: <CheckCircle2 className="w-5 h-5" />,
}

function StageRow({
  stage,
  current,
  label,
  completedAt,
}: {
  stage: StageKey
  current: number
  label: string
  completedAt: string | null
}): JSX.Element {
  const idx = STAGE_ORDER.indexOf(stage)
  const isReached = current >= idx && current >= 0
  const isCurrent = current === idx
  return (
    <li className="flex items-center gap-4">
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
          isReached
            ? 'bg-emerald-500 text-white border-emerald-500'
            : 'bg-white text-gray-400 border-gray-300'
        }`}
      >
        {STAGE_ICONS[stage]}
      </div>
      <div className="flex-1">
        <p
          className={`text-sm font-semibold ${
            isReached ? 'text-gray-900' : 'text-gray-400'
          }`}
        >
          {label}
        </p>
        {completedAt && (
          <p className="text-xs text-gray-500">
            {new Date(completedAt).toLocaleString()}
          </p>
        )}
      </div>
      {isCurrent && (
        <Badge variant="success" size="sm">
          {label}
        </Badge>
      )}
    </li>
  )
}

export default function BookOrderStatusPage(): JSX.Element {
  const { diagnosisId } = useParams<{ diagnosisId: string }>()
  const { t } = useTranslation(['bookOrder', 'common'])

  const bookOrderQuery = useQuery({
    queryKey: ['book-order', diagnosisId],
    queryFn: () => getBookOrderByDiagnosis(diagnosisId!),
    enabled: !!diagnosisId,
    refetchInterval: 30_000,
    retry: false,
  })

  const diagnosisQuery = useQuery({
    queryKey: ['diagnosis', diagnosisId],
    queryFn: () => getDiagnosis(diagnosisId!),
    enabled: !!diagnosisId,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'completed' || status === 'failed' ? false : 15_000
    },
    retry: false,
  })


  const renderStages = (
    currentIdx: number,
    order: BookOrderStatus | null,
  ): JSX.Element => (
    <ul className="space-y-4">
      <StageRow
        stage="creating"
        current={currentIdx}
        label={t('bookOrder:status.stages.creating')}
        completedAt={null}
      />
      <StageRow
        stage="pending"
        current={currentIdx}
        label={t('bookOrder:status.stages.pending')}
        completedAt={order?.submitted_at ?? null}
      />
      <StageRow
        stage="printed"
        current={currentIdx}
        label={t('bookOrder:status.stages.printed')}
        completedAt={order?.printed_at ?? null}
      />
      <StageRow
        stage="shipped"
        current={currentIdx}
        label={t('bookOrder:status.stages.shipped')}
        completedAt={order?.shipped_at ?? null}
      />
      <StageRow
        stage="delivered"
        current={currentIdx}
        label={t('bookOrder:status.stages.delivered')}
        completedAt={order?.delivered_at ?? null}
      />
    </ul>
  )

  const renderBody = (): JSX.Element => {
    if (bookOrderQuery.isLoading || diagnosisQuery.isLoading) {
      return <p className="text-gray-500">{t('common:loading')}</p>
    }

    const order = bookOrderQuery.data ?? null
    const diagnosis = diagnosisQuery.data

    // No book order yet — user hasn't completed checkout. Send them there.
    if (!order) {
      // While a background refetch is running (e.g. just after navigating from
      // the checkout page where the previous cached value was null), avoid
      // flashing the "complete shipping details" CTA.
      if (bookOrderQuery.isFetching) {
        return <p className="text-gray-500">{t('common:loading')}</p>
      }
      // If we couldn't load the diagnosis at all, show a generic not-ready message.
      if (!diagnosis) {
        return (
          <Card className="p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-2">
              {t('bookOrder:status.notReadyTitle')}
            </h2>
            <p className="text-gray-600 mb-4">{t('bookOrder:status.notReadyBody')}</p>
            <Link to={`/diagnosis/${diagnosisId}/book-checkout`}>
              <Button variant="primary">{t('bookOrder:status.completeCheckout')}</Button>
            </Link>
          </Card>
        )
      }
      // Show the "creating" stage (book/diagnosis being prepared) plus a CTA to
      // finish the shipping form.
      return (
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500">
                  {t('bookOrder:status.bookTitleLabel')}
                </p>
                <h2 className="text-2xl font-bold text-gray-900">
                  {t('bookOrder:status.bookTitleFallback')}
                </h2>
              </div>
              <Badge variant="success">{t('bookOrder:status.values.creating')}</Badge>
            </div>
            {renderStages(0, null)}
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              {t('bookOrder:status.checkoutNeededTitle')}
            </h3>
            <p className="text-gray-600 mb-4">
              {t('bookOrder:status.checkoutNeededBody')}
            </p>
            <Link to={`/diagnosis/${diagnosisId}/book-checkout`}>
              <Button variant="primary">{t('bookOrder:status.completeCheckout')}</Button>
            </Link>
          </Card>
        </div>
      )
    }

    // BookOrder exists — derive the visible stage. While the diagnosis pipeline
    // is still running OR the order is awaiting admin approval, we keep the
    // user on the "creating" stage.
    const diagnosisDone = diagnosis?.status === 'completed'
    const isCreating =
      order.status === 'awaiting_approval' || (!diagnosisDone && order.status !== 'failed')
    const currentIdx = isCreating ? 0 : STATUS_TO_STAGE_INDEX[order.status]

    return (
      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-500">
                {t('bookOrder:status.bookTitleLabel')}
              </p>
              <h2 className="text-2xl font-bold text-gray-900">
                {order.book_title || t('bookOrder:status.bookTitleFallback')}
              </h2>
            </div>
            {order.status === 'failed' ? (
              <Badge variant="error">{t('bookOrder:status.values.failed')}</Badge>
            ) : isCreating ? (
              <Badge variant="success">{t('bookOrder:status.values.creating')}</Badge>
            ) : (
              <Badge variant="success">
                {t(`bookOrder:status.values.${order.status}`)}
              </Badge>
            )}
          </div>

          {order.status === 'failed' && order.failure_reason && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700 mb-4">
              {order.failure_reason}
            </div>
          )}

          {order.status === 'failed' ? (
            <div className="flex items-center gap-3 text-red-600">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm font-semibold">
                {t('bookOrder:status.values.failed')}
              </span>
            </div>
          ) : (
            renderStages(currentIdx, order)
          )}
        </Card>

        {(order.tracking_number || order.tracking_url) && (
          <Card className="p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-3">
              {t('bookOrder:status.trackingTitle')}
            </h3>
            {order.tracking_number && (
              <p className="text-sm text-gray-700 mb-2">
                {t('bookOrder:status.trackingNumber')}:{' '}
                <span className="font-mono">{order.tracking_number}</span>
              </p>
            )}
            {order.tracking_url && (
              <a
                href={order.tracking_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-600 hover:underline text-sm"
              >
                {t('bookOrder:status.trackingLink')}
              </a>
            )}
          </Card>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <Link to="/dashboard">
            <Button variant="secondary">{t('common:nav.dashboard')}</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <PageLayout noFooter>
      <main className="py-10">
        <Container className="max-w-3xl">
          <div className="mb-6">
            <h1 className="text-3xl font-black text-gray-900 mb-2">
              {t('bookOrder:status.title')}
            </h1>
            <p className="text-gray-600">{t('bookOrder:status.subtitle')}</p>
          </div>
          {renderBody()}
        </Container>
      </main>
    </PageLayout>
  )
}
