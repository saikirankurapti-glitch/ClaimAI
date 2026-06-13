// App Router — all pages and routes
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { useAuthStore } from '@/store/authStore'

// Layout
import AppLayout from '@/components/layout/AppLayout'

// Auth pages
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import ForgotPasswordPage from '@/pages/ForgotPasswordPage'
import LandingPage from '@/pages/LandingPage'

// Dashboard
import DashboardPage from '@/pages/DashboardPage'

// Claims
import ClaimsListPage from '@/pages/ClaimsListPage'
import ClaimDetailPage from '@/pages/ClaimDetailPage'
import ClaimUploadPage from '@/pages/ClaimUploadPage'

// Review
import HumanReviewPage from '@/pages/HumanReviewPage'

// Management
import HospitalManagementPage from '@/pages/HospitalManagementPage'
import InsuranceManagementPage from '@/pages/InsuranceManagementPage'

// Analytics
import AnalyticsPage from '@/pages/AnalyticsPage'

// Admin
import NotificationsPage from '@/pages/NotificationsPage'
import AuditLogsPage from '@/pages/AuditLogsPage'
import KnowledgeBasePage from '@/pages/KnowledgeBasePage'
import SettingsPage from '@/pages/SettingsPage'
import ProfilePage from '@/pages/ProfilePage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  if (isAuthenticated) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors closeButton />
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        {/* Protected app routes */}
        <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="claims" element={<ClaimsListPage />} />
          <Route path="claims/new" element={<ClaimUploadPage />} />
          <Route path="claims/:id" element={<ClaimDetailPage />} />
          <Route path="review-queue" element={<HumanReviewPage />} />
          <Route path="hospitals" element={<HospitalManagementPage />} />
          <Route path="insurance" element={<InsuranceManagementPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="audit-logs" element={<AuditLogsPage />} />
          <Route path="knowledge" element={<KnowledgeBasePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
