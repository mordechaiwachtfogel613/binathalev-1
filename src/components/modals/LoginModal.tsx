import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from 'react-i18next'
import { useModal } from '@/contexts/ModalContext'
import { Input, Button } from '@/components/ui'
import { X, ArrowRight } from 'lucide-react'

type Step = 'choose' | 'email'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})
type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginModal() {
  const [step, setStep] = useState<Step>('choose')
  const [isLoading, setIsLoading] = useState(false)
  const { login, loginWithGoogle, error, authMode, loading: authLoading, user } = useAuth()
  const { t } = useTranslation(['auth', 'common'])
  const { closeModal, switchToSignup, metadata } = useModal()
  const isBlockingAuthModal = metadata.isRequired === true
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  })

  const handleSuccess = () => {
    closeModal()
    if (metadata.redirect) {
      navigate(metadata.redirect)
    }
  }

  useEffect(() => {
    if (user) {
      handleSuccess()
    }
  }, [user])

  const handleEmailSubmit = async (values: LoginFormValues) => {
    setIsLoading(true)
    try {
      await login(values.email, values.password)
      handleSuccess()
    } catch {
      // error is set in AuthContext
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setIsLoading(true)
    try {
      // Save redirect destination before OAuth redirect takes us away from the page
      const redirectPath = metadata.redirect || (window.location.pathname + window.location.search)
      if (redirectPath && redirectPath !== '/' && redirectPath !== '/login' && redirectPath !== '/register') {
        sessionStorage.setItem('binat-halev-oauth-redirect', redirectPath)
      }
      await loginWithGoogle()
      // For Cognito redirect flow, the callback page will handle the rest
    } catch {
      // error is set in AuthContext
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div
      className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden animate-slide-up"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-6 pb-0">
        <div className="flex items-center gap-2">
          {step === 'email' && (
            <button
              onClick={() => setStep('choose')}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ArrowRight className="w-5 h-5 text-gray-600" />
            </button>
          )}
          <h2 className="text-2xl font-bold text-gray-900">
            {t('auth:loginTitle')}
          </h2>
        </div>
        {!isBlockingAuthModal && (
          <button
            onClick={closeModal}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        )}
      </div>

      <div className="p-6">
        {error && (
          <div className="bg-red-50 border-2 border-red-200 p-4 rounded-lg mb-4">
            <p className="text-sm text-red-800 font-semibold">{error}</p>
          </div>
        )}

        {/* Step 1: Choose method */}
        {step === 'choose' && (
          <div className="space-y-4">
            {authMode === 'dev' ? (
              <>
                <div className="p-4 bg-blue-50 border-2 border-blue-100 rounded-lg">
                  <p className="text-sm text-blue-900 font-bold mb-2">{t('auth:testUsers')}</p>
                  <ul className="text-xs text-blue-800 space-y-1 font-medium">
                    <li>• {t('auth:testAdmin')}</li>
                    <li>• {t('auth:testUser')}</li>
                    <li>• {t('auth:testDoctor')}</li>
                  </ul>
                </div>
                <Button
                  onClick={() => setStep('email')}
                  variant="primary"
                  className="w-full"
                >
                  {t('auth:loginWithEmail')}
                </Button>
              </>
            ) : (
              <>
                <Button
                  onClick={handleGoogleLogin}
                  disabled={isLoading || authLoading}
                  variant="secondary"
                  className="w-full flex items-center justify-center gap-3"
                >
                  <GoogleIcon />
                  {t('auth:loginWithGoogle')}
                </Button>

                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t-2 border-gray-200" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-gray-500 font-medium">{t('auth:or')}</span>
                  </div>
                </div>

                <Button
                  onClick={() => setStep('email')}
                  disabled={isLoading || authLoading}
                  variant="ghost"
                  className="w-full"
                >
                  {t('auth:loginWithEmail')}
                </Button>
              </>
            )}

            <p className="text-center text-sm text-gray-600 mt-4">
              {t('auth:noAccount')}{' '}
              <button
                onClick={switchToSignup}
                className="text-blue-600 hover:text-blue-700 font-semibold"
              >
                {t('auth:signup')}
              </button>
            </p>
          </div>
        )}

        {/* Step 2: Email form */}
        {step === 'email' && (
          <form onSubmit={handleSubmit(handleEmailSubmit)} className="space-y-4">
            <Input
              label={t('auth:email')}
              type="email"
              autoComplete="email"
              error={errors.email ? t('auth:validation.invalidEmail') : undefined}
              {...register('email')}
            />

            <Input
              label={t('auth:password')}
              type="password"
              autoComplete="current-password"
              error={errors.password ? t('auth:validation.fillAllFields') : undefined}
              {...register('password')}
            />

            <Button
              type="submit"
              disabled={isLoading || authLoading}
              loading={isLoading || authLoading}
              variant="primary"
              className="w-full"
            >
              {t('auth:login')}
            </Button>

            <p className="text-center text-sm text-gray-600">
              {t('auth:noAccount')}{' '}
              <button
                type="button"
                onClick={switchToSignup}
                className="text-blue-600 hover:text-blue-700 font-semibold"
              >
                {t('auth:signup')}
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  )
}
