import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/contexts/AuthContext'
import { LanguageProvider } from '@/contexts/LanguageContext'
import { ToastProvider } from '@/contexts/ToastContext'
import { ModalProvider } from '@/contexts/ModalContext'
import ModalHost from '@/components/ModalHost'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import ProtectedRoute from '@/components/ProtectedRoute'
import AdminRoute from '@/components/AdminRoute'
import { PageSpinner } from '@/components/ui'

// Public pages — loaded on-demand
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const RegisterPage = lazy(() => import('@/pages/RegisterPage'))
const AuthCallbackPage = lazy(() => import('@/pages/AuthCallbackPage'))
const HomePage = lazy(() => import('@/pages/HomePage'))
const ProductsPage = lazy(() => import('@/pages/ProductsPage'))
const ProductDetailPage = lazy(() => import('@/pages/ProductDetailPage'))
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage'))
const PaymentSuccessPage = lazy(() => import('@/pages/PaymentSuccessPage'))
const SharedResultPage = lazy(() => import('@/pages/SharedResultPage'))
const ResearchPage = lazy(() => import('@/pages/ResearchPage'))
const ResearchPostPage = lazy(() => import('@/pages/ResearchPostPage'))
const ContactPage = lazy(() => import('@/pages/ContactPage'))
const PricingPage = lazy(() => import('@/pages/PricingPage'))

// Protected user pages
const UserDashboardPage = lazy(() => import('@/pages/UserDashboardPage'))
const RedeemCouponPage = lazy(() => import('@/pages/RedeemCouponPage'))
const VideoFlowPage = lazy(() => import('@/pages/VideoFlowPage'))
const ShippingAddressPage = lazy(() => import('@/pages/ShippingAddressPage'))
const DiagnosisWaitingPage = lazy(() => import('@/pages/DiagnosisWaitingPage'))
const DiagnosisCreatingPage = lazy(() => import('@/pages/DiagnosisCreatingPage'))
const DiagnosisResultPage = lazy(() => import('@/pages/DiagnosisResultPage'))
const BookCheckoutPage = lazy(() => import('@/pages/BookCheckoutPage'))
const BookOrderStatusPage = lazy(() => import('@/pages/BookOrderStatusPage'))

// Landing-page / guest-checkout flow — no auth required, outside MainLayout
const LandingCheckoutPage = lazy(() => import('@/pages/LandingCheckoutPage'))
const LandingPaymentPage = lazy(() => import('@/pages/LandingPaymentPage'))
const LandingSuccessPage = lazy(() => import('@/pages/LandingSuccessPage'))

// Admin pages — grouped into a single chunk via the same dynamic import prefix
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'))
const DashboardPage = lazy(() => import('@/pages/admin/DashboardPage'))
const UsersPage = lazy(() => import('@/pages/admin/UsersPage'))
const AdminProductsPage = lazy(() => import('@/pages/admin/ProductsPage'))
const AdminProductDetailPage = lazy(() => import('@/pages/admin/ProductDetailPage'))
const CategoriesPage = lazy(() => import('@/pages/admin/CategoriesPage'))
const DiagnosisPage = lazy(() => import('@/pages/admin/DiagnosisPage'))
const OrdersPage = lazy(() => import('@/pages/admin/OrdersPage').then(m => ({ default: m.OrdersPage })))
const CouponsPage = lazy(() => import('@/pages/admin/CouponsPage'))
const SubscriptionsPage = lazy(() => import('@/pages/admin/SubscriptionsPage'))
const AffiliatesPage = lazy(() => import('@/pages/admin/AffiliatesPage'))
const BlogPage = lazy(() => import('@/pages/admin/BlogPage'))
const SettingsPage = lazy(() => import('@/pages/admin/SettingsPage'))
const LLMPage = lazy(() => import('@/pages/admin/LLMPage'))
const BookOrdersPage = lazy(() => import('@/pages/admin/BookOrdersPage'))
const LandingPagesAdminPage = lazy(() => import('@/pages/admin/LandingPagesPage'))

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ToastProvider>
          <BrowserRouter>
            <AuthProvider>
              <ModalProvider>
                <ErrorBoundary>
                  <Suspense fallback={<PageSpinner />}>
                    <Routes>
              {/* Public routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/:productId" element={<ProductDetailPage />} />
              <Route path="/checkout/:productId" element={<CheckoutPage />} />
              <Route path="/payment-success" element={<PaymentSuccessPage />} />
              <Route path="/shared/:shareToken" element={<SharedResultPage />} />
              <Route path="/research" element={<ResearchPage />} />
              <Route path="/research/:slug" element={<ResearchPostPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/pricing" element={<PricingPage />} />

              {/* Landing-page guest checkout — no auth, no MainLayout */}
              <Route path="/lp/:slug" element={<LandingCheckoutPage />} />
              <Route path="/landing-checkout/payment" element={<LandingPaymentPage />} />
              <Route path="/landing-checkout/success" element={<LandingSuccessPage />} />
              
              {/* Protected user routes */}
              <Route element={<ErrorBoundary fallback={<div className="p-8 text-center">שגיאה בטעינת הדף. <button onClick={() => window.location.reload()} className="underline">טען מחדש</button></div>}><ProtectedRoute /></ErrorBoundary>}>
                <Route path="/dashboard" element={<UserDashboardPage />} />
                <Route path="/redeem" element={<RedeemCouponPage />} />
                <Route path="/video" element={<VideoFlowPage />} />
                <Route path="/orders/:orderId/shipping" element={<ShippingAddressPage />} />
                <Route path="/diagnosis/create" element={<DiagnosisCreatingPage />} />
                <Route path="/diagnosis/:diagnosisId/waiting" element={<DiagnosisWaitingPage />} />
                <Route path="/diagnosis/:diagnosisId/result" element={<DiagnosisResultPage />} />
                <Route path="/diagnosis/:diagnosisId/book-checkout" element={<BookCheckoutPage />} />
                <Route path="/diagnosis/:diagnosisId/book-status" element={<BookOrderStatusPage />} />
              </Route>
              
              {/* Admin routes */}
              <Route element={<ErrorBoundary fallback={<div className="p-8 text-center">שגיאה בפאנל הניהול. <button onClick={() => window.location.reload()} className="underline">טען מחדש</button></div>}><AdminRoute allowedRoles={['admin', 'super_admin', 'support', 'analyst']} /></ErrorBoundary>}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<DashboardPage />} />
                  <Route path="users" element={<UsersPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="products/:productId" element={<AdminProductDetailPage />} />
                  <Route path="categories" element={<CategoriesPage />} />
                  <Route path="diagnosis" element={<DiagnosisPage />} />
                  <Route path="orders" element={<OrdersPage />} />
                  <Route path="book-orders" element={<BookOrdersPage />} />
                  <Route path="coupons" element={<CouponsPage />} />
                  <Route path="subscriptions" element={<SubscriptionsPage />} />
                  <Route path="affiliates" element={<AffiliatesPage />} />
                  <Route path="blog" element={<BlogPage />} />
                  <Route path="landing-pages" element={<LandingPagesAdminPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="llm" element={<LLMPage />} />
                </Route>
              </Route>
                    </Routes>
                  </Suspense>
                </ErrorBoundary>
                <ModalHost />
              </ModalProvider>
            </AuthProvider>
          </BrowserRouter>
        </ToastProvider>
      </LanguageProvider>
    </QueryClientProvider>
  )
}

export default App
