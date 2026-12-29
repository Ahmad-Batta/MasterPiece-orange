import { lazy, Suspense, useEffect } from 'react';
import { ConfirmProvider } from './components/ConfirmProvider';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
const AuthCallbackPage = lazy(() => import('./pages/AuthCallbackPage'));
const AdminOverviewPage = lazy(() => import('./pages/AdminOverviewPage'));
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage'));
const AdminCompaniesPage = lazy(() => import('./pages/AdminCompaniesPage'));
const AdminCompanyProfilePage = lazy(() => import('./pages/AdminCompanyProfilePage'));
const AdminSeekerProfilePage = lazy(() => import('./pages/AdminSeekerProfilePage'));
const AdminJobsPage = lazy(() => import('./pages/AdminJobsPage'));
const CourseReviews = lazy(() => import('./components/CourseReviews'));
const AdminJobDetailsPage = lazy(() => import('./pages/AdminJobDetailsPage'));
const AdminPaymentsPage = lazy(() => import('./pages/AdminPaymentsPage'));
const AdminSettingsPage = lazy(() => import('./pages/AdminSettingsPage'));
const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const EmailOtpPage = lazy(() => import('./pages/EmailOtpPage'));
const SeekerOverviewPage = lazy(() => import('./pages/SeekerOverviewPage'));
const SeekerOnboardingPage = lazy(() => import('./pages/SeekerOnboardingPage'));
const SeekerProfilePage = lazy(() => import('./pages/SeekerProfilePage'));
const SeekerCoursesPage = lazy(() => import('./pages/SeekerCoursesPage'));
const SeekerJobsPage = lazy(() => import('./pages/SeekerJobsPage'));
const SeekerSavedOpportunitiesPage = lazy(() => import('./pages/SeekerSavedOpportunitiesPage'));
const OpportunityDetailsPage = lazy(() => import('./pages/OpportunityDetailsPage'));
const CompanyInfoPage = lazy(() => import('./pages/CompanyInfoPage'));
const SeekerApplicationsPage = lazy(() => import('./pages/SeekerApplicationsPage'));
const SeekerSettingsPage = lazy(() => import('./pages/SeekerSettingsPage'));
const CompanyJobsPage = lazy(() => import('./pages/CompanyJobsPage'));
const CompanyProfilePage = lazy(() => import('./pages/CompanyProfilePage'));
const CompanyApplicantsPage = lazy(() => import('./pages/CompanyApplicantsPage'));
const CompanyApplicantDetailsPage = lazy(() => import('./pages/CompanyApplicantDetailsPage'));
const CompanySettingsPage = lazy(() => import('./pages/CompanySettingsPage'));
const CompanyOverviewPage = lazy(() => import('./pages/CompanyOverviewPage'));
const CompanyAnalyticsPage = lazy(() => import('./pages/CompanyAnalyticsPage'));
const CompanyOnboardingPage = lazy(() => import('./pages/CompanyOnboardingPage'));
const DashboardLayout = lazy(() => import('./layouts/DashboardLayout'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, dashboardPath, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { PlatformConfigProvider, usePlatformConfig } from './context/PlatformConfigContext';
import UpgradeModal from './components/UpgradeModal';

function PaymentReturn({ status }) {
  const { session, isLoading } = useAuth();
  const { pathname, search } = useLocation();
  const { t } = useTranslation();
  if (isLoading) return <p role="status" className="p-6">{t('common.loading')}</p>;
  if (!session) return <Navigate to="/login" state={{ from: pathname + search }} replace />;
  const sessionId = new URLSearchParams(search).get('session_id');
  return <Navigate to={dashboardPath(session.role)} state={{ billingReturn: status, billingSessionId: sessionId }} replace />;
}

function ApplicationRoutes() {
  const { t } = useTranslation();
  const platformConfig = usePlatformConfig();

  useEffect(() => {
    document.title = t('meta.title');
  }, [t]);

  return (
    <BrowserRouter>
      <a className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-[#2B362E] focus:ring-2 focus:ring-[#A37E5E]" href="#main-content">{t('common.skipToContent')}</a>
      <Navbar />
      <UpgradeModal />
      {platformConfig.maintenance_enabled && <div role="status" className="border-b border-[#E6D7C8] bg-[#F5EFEA] px-4 py-3 text-center text-sm text-[#8E6B4D]">{platformConfig[`maintenance_message_${document.documentElement.lang === 'ar' ? 'ar' : 'en'}`] || t('auth.maintenanceMessage')}</div>}
      <Suspense fallback={<div className="mx-auto grid max-w-7xl animate-pulse gap-6 p-6" role="status" aria-label={t('common.loading')}><div className="h-10 w-1/3 rounded-lg bg-[#E5E2D9]/60" /><div className="h-64 rounded-xl bg-[#E5E2D9]/60" /></div>}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/opportunities" element={<SeekerJobsPage />} />
        <Route path="/opportunities/:id" element={<OpportunityDetailsPage />} />
        <Route path="/companies/:id" element={<CompanyInfoPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<ProtectedRoute><EmailOtpPage /></ProtectedRoute>} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/seeker" element={<ProtectedRoute role="seeker"><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<SeekerOverviewPage />} />
          <Route path="onboarding" element={<SeekerOnboardingPage />} />
          <Route path="profile" element={<SeekerProfilePage />} />
          <Route path="courses" element={<SeekerCoursesPage />} />
          <Route path="jobs" element={<Navigate to="../trainings" replace />} />
          <Route path="opportunities" element={<Navigate to="../trainings" replace />} />
          <Route path="trainings" element={<SeekerJobsPage providerType="internship_provider" />} />
          <Route path="course-offerings" element={<SeekerJobsPage providerType="course_provider" />} />
          <Route path="explore" element={<SeekerJobsPage explore />} />
          <Route path="saved-opportunities" element={<SeekerSavedOpportunitiesPage />} />
          <Route path="opportunities/:id" element={<OpportunityDetailsPage />} />
          <Route path="companies/:id" element={<CompanyInfoPage />} />
          <Route path="applications" element={<SeekerApplicationsPage />} />
          <Route path="settings" element={<SeekerSettingsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>
        <Route path="/company" element={<ProtectedRoute role="company"><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<CompanyOverviewPage />} />
          <Route path="analytics" element={<CompanyAnalyticsPage />} />
          <Route path="onboarding" element={<CompanyOnboardingPage />} />
          <Route path="jobs" element={<CompanyJobsPage />} />
          <Route path="jobs/:id/reviews" element={<CourseReviews provider />} />
          <Route path="profile" element={<CompanyProfilePage />} />
          <Route path="applicants" element={<CompanyApplicantsPage />} />
          <Route path="applicants/:id" element={<CompanyApplicantDetailsPage />} />
          <Route path="settings" element={<CompanySettingsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>
        <Route path="/payments/success" element={<PaymentReturn status="returned" />} />
        <Route path="/payments/cancelled" element={<PaymentReturn status="cancelled" />} />
        <Route path="/admin" element={<ProtectedRoute role="admin"><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<AdminOverviewPage />} />
          <Route path="dashboard" element={<Navigate to="../overview" replace />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="companies" element={<AdminCompaniesPage />} />
          <Route path="training-providers" element={<AdminCompaniesPage providerType="internship_provider" />} />
          <Route path="course-providers" element={<AdminCompaniesPage providerType="course_provider" />} />
          <Route path="companies/:id" element={<AdminCompanyProfilePage />} />
          <Route path="seekers/:id" element={<AdminSeekerProfilePage />} />
          <Route path="users-companies" element={<Navigate to="/admin/users" replace />} />
          <Route path="jobs" element={<AdminJobsPage />} />
          <Route path="jobs/reviews" element={<CourseReviews admin />} />
          <Route path="jobs/:id" element={<AdminJobDetailsPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>
        <AuthProvider>
          <ToastProvider>
            <PlatformConfigProvider><ConfirmProvider><ApplicationRoutes /></ConfirmProvider></PlatformConfigProvider>
          </ToastProvider>
        </AuthProvider>
      </LazyMotion>
    </MotionConfig>
  );
}
