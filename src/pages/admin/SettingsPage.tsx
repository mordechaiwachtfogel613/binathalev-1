import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { getSystemSettings, updateSystemSettings } from '@/api/admin/settings'
import { Save, AlertCircle, Loader2 } from 'lucide-react'

const settingsSchema = z.object({
  english_style_suffix: z.string(),
  validation_prompt: z.string(),
  summary_card_prompt: z.string(),
})

type SettingsFormValues = z.infer<typeof settingsSchema>

export default function SettingsPage(): JSX.Element {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()

  const {
    data: settings,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: getSystemSettings,
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    values: settings
      ? {
          english_style_suffix: settings.english_style_suffix,
          validation_prompt: settings.validation_prompt,
          summary_card_prompt: settings.summary_card_prompt,
        }
      : undefined,
  })

  const mutation = useMutation({
    mutationFn: updateSystemSettings,
    onSuccess: (data) => {
      queryClient.setQueryData(['admin', 'settings'], data)
      reset(data)
    },
  })

  const onSubmit = (data: SettingsFormValues): void => {
    mutation.mutate(data)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
        <p className="text-red-700">{t('settings.loadError')}</p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {t('settings.title')}
      </h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* English Style Suffix */}
        <div className="bg-white rounded-lg shadow p-6">
          <label
            htmlFor="english_style_suffix"
            className="block text-sm font-medium text-gray-900 mb-1"
          >
            {t('settings.englishStyleSuffix')}
          </label>
          <p className="text-sm text-gray-500 mb-3">
            {t('settings.englishStyleSuffixHelp')}
          </p>
          <textarea
            id="english_style_suffix"
            rows={4}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            dir="ltr"
            {...register('english_style_suffix')}
          />
        </div>

        {/* Validation Prompt */}
        <div className="bg-white rounded-lg shadow p-6">
          <label
            htmlFor="validation_prompt"
            className="block text-sm font-medium text-gray-900 mb-1"
          >
            {t('settings.validationPrompt')}
          </label>
          <p className="text-sm text-gray-500 mb-3">
            {t('settings.validationPromptHelp')}
          </p>
          <textarea
            id="validation_prompt"
            rows={8}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            dir="ltr"
            {...register('validation_prompt')}
          />
        </div>

        {/* Summary Card Prompt */}
        <div className="bg-white rounded-lg shadow p-6">
          <label
            htmlFor="summary_card_prompt"
            className="block text-sm font-medium text-gray-900 mb-1"
          >
            {t('settings.summaryCardPrompt')}
          </label>
          <p className="text-sm text-gray-500 mb-3">
            {t('settings.summaryCardPromptHelp')}
          </p>
          <textarea
            id="summary_card_prompt"
            rows={8}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            dir="ltr"
            {...register('summary_card_prompt')}
          />
        </div>

        {/* Submit Button */}
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={!isDirty || mutation.isPending}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {mutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {mutation.isPending ? t('settings.saving') : t('settings.save')}
          </button>

          {mutation.isSuccess && (
            <span className="text-sm text-green-600">
              {t('settings.saveSuccess')}
            </span>
          )}

          {mutation.isError && (
            <span className="text-sm text-red-600">
              {t('settings.saveError')}
            </span>
          )}
        </div>
      </form>
    </div>
  )
}
