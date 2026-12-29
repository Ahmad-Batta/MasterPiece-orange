import { displayDigits } from '../utils/displayFormat';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Bookmark, BookOpen, BriefcaseBusiness, Building2, ChartNoAxesCombined, Compass, CreditCard, LayoutDashboard, LogOut, Menu, Search, Settings2, ShieldCheck, UserRound, Users, X } from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import DashboardFooter from '../components/DashboardFooter';
import LanguageSwitcher from '../components/LanguageSwitcher';
import ProfileAvatar from '../components/ProfileAvatar';
import NotificationBell from '../components/NotificationBell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import { useAdminPreferences } from '../utils/adminPreferences';
import { openBilling } from '../utils/seekerProfile';

const adminNavigation = [
  { to: '/admin/overview', key: 'overview', Icon: LayoutDashboard, end: true, group: 'workspace' },
  { to: '/admin/users', key: 'users', Icon: Users, group: 'workspace' },
  { to: '/admin/training-providers', key: 'trainingProviders', Icon: Building2, group: 'opportunities' },
  { to: '/admin/course-providers', key: 'courseProviders', Icon: BookOpen, group: 'opportunities' },
  { to: '/admin/jobs', key: 'jobs', Icon: BriefcaseBusiness, group: 'opportunities' },
  { to: '/admin/settings', key: 'settings', Icon: Settings2, group: 'account' },
  { to: '/admin/notifications', key: 'notifications', Icon: Bell, group: 'account' },
  { to: '/admin/payments', key: 'payments', Icon: CreditCard, group: 'account' },
];

const seekerNavigation = [
  { to: '/seeker/dashboard', key: 'overview', Icon: LayoutDashboard, end: true, group: 'workspace' },
  { to: '/seeker/profile', key: 'profile', Icon: UserRound, group: 'workspace' },
  { to: '/seeker/courses', key: 'courses', Icon: BookOpen, group: 'workspace' },
  { to: '/seeker/trainings', key: 'trainings', Icon: Search, group: 'opportunities' },
  { to: '/seeker/course-offerings', key: 'courseOfferings', Icon: BookOpen, group: 'opportunities' },
  { to: '/seeker/explore', key: 'explore', Icon: Compass, group: 'opportunities' },
  { to: '/seeker/saved-opportunities', key: 'saved', Icon: Bookmark, group: 'opportunities' },
  { to: '/seeker/applications', key: 'applications', Icon: BriefcaseBusiness, group: 'opportunities' },
  { to: '/seeker/settings', key: 'settings', Icon: Settings2, group: 'account' },
  { to: '/seeker/notifications', key: 'notifications', Icon: Bell, group: 'account' },
];

const companyNavigation = [
  { to: '/company/dashboard', key: 'overview', Icon: LayoutDashboard, end: true, group: 'workspace' },
  { to: '/company/analytics', key: 'analytics', Icon: ChartNoAxesCombined, group: 'workspace' },
  { to: '/company/profile', key: 'profile', Icon: Building2, group: 'workspace' },
  { to: '/company/jobs', key: 'jobs', Icon: BriefcaseBusiness, group: 'management' },
  { to: '/company/applicants', key: 'applicants', Icon: Users, group: 'management' },
  { to: '/company/settings', key: 'settings', Icon: Settings2, group: 'account' },
  { to: '/company/notifications', key: 'notifications', Icon: Bell, group: 'account' },
];

const navigationGroups = ['workspace', 'opportunities', 'account'];

export default function DashboardLayout() {
  const { t, i18n } = useTranslation();
  const { role, user, logout } = useAuth();
  const isSeeker = role === 'seeker';
  const isCompany = role === 'company';
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const preferences = useAdminPreferences();
  const sidebarRef = useRef(null);
  const menuButtonRef = useRef(null);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [pendingVerifications, setPendingVerifications] = useState({ trainingProviders: 0, courseProviders: 0 });
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(isSeeker || isCompany);
  const [profileError, setProfileError] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const displayName = profile?.name || profile?.company_name || user?.name || user?.username || user?.email || '';
  const imageUrl = profile?.image_url || profile?.logo_url || user?.image_url;
  const navigation = isSeeker ? seekerNavigation : isCompany ? companyNavigation : adminNavigation;
  const adminDetailSection = location.pathname.startsWith('/admin/seekers/') ? 'users'
    : location.pathname.startsWith('/admin/jobs/') ? 'jobs'
      : location.pathname.startsWith('/admin/companies/')
        ? location.state?.providerType === 'course_provider' || location.state?.returnTo?.startsWith('/admin/course-providers') ? 'courseProviders'
          : location.state?.providerType === 'internship_provider' || location.state?.returnTo?.startsWith('/admin/training-providers') ? 'trainingProviders'
            : null
        : null;
  const groups = isCompany ? ['workspace', 'management', 'account'] : navigationGroups;

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const onResize = () => {
      setIsDesktop(query.matches);
      setMobileSidebarOpen(false);
    };
    query.addEventListener('change', onResize);
    return () => query.removeEventListener('change', onResize);
  }, []);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  const refreshNotificationCount = useCallback(async () => {
    try {
      const response = await api.get('/notifications/unread-count');
      setUnreadNotificationCount(Number(getApiData(response).unread_count) || 0);
    } catch {
      setUnreadNotificationCount(0);
    }
  }, []);

  useEffect(() => {
    refreshNotificationCount();
    const timer = window.setInterval(refreshNotificationCount, 60000);
    return () => window.clearInterval(timer);
  }, [refreshNotificationCount]);

  useEffect(() => {
    if (!mobileSidebarOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sidebarRef.current?.querySelector('a')?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileSidebarOpen(false);
        menuButtonRef.current?.focus();
      }
      if (event.key === 'Tab') {
        const linksAndButtons = sidebarRef.current?.querySelectorAll('a, button');
        if (!linksAndButtons?.length) return;
        const first = linksAndButtons[0];
        const last = linksAndButtons[linksAndButtons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileSidebarOpen]);

  const toggleSidebar = () => {
    if (isDesktop) setDesktopSidebarOpen((open) => !open);
    else setMobileSidebarOpen((open) => !open);
  };
  const closeMobileSidebar = () => {
    setMobileSidebarOpen(false);
    menuButtonRef.current?.focus();
  };
  const sidebarVisible = isDesktop ? desktopSidebarOpen : mobileSidebarOpen;
  const sidebarButtonLabel = sidebarVisible ? t('common.closeNavigation') : t('common.openNavigation');
  let sidebarPosition = 'translate-x-0';
  if (isDesktop && !desktopSidebarOpen) sidebarPosition = 'hidden';
  if (!isDesktop && !mobileSidebarOpen) sidebarPosition = '-translate-x-full rtl:translate-x-full';

  const profileRequest = useRef(null);
  const reloadProfile = useCallback(async () => {
    profileRequest.current?.abort();
    const controller = new AbortController();
    profileRequest.current = controller;
    const signal = controller.signal;
    setProfileLoading(true);
    setProfileError(false);
    try {
      const response = await api.get(isCompany ? '/company/profile' : '/seeker/profile', { signal });
      if (!signal.aborted) setProfile(getApiData(response));
    } catch (error) {
      if (!signal.aborted && error.code !== 'ERR_CANCELED') setProfileError(true);
    } finally {
      if (!signal.aborted) setProfileLoading(false);
    }
  }, [isCompany]);

  useEffect(() => {
    if (!isSeeker && !isCompany) return undefined;
    reloadProfile();
    const events = ['careerhub:billing-updated', 'careerhub:quota-exceeded'];
    events.forEach((event) => window.addEventListener(event, reloadProfile));
    return () => {
      profileRequest.current?.abort();
      events.forEach((event) => window.removeEventListener(event, reloadProfile));
    };
  }, [isSeeker, isCompany, reloadProfile]);

  const previousPath = useRef(location.pathname);
  useEffect(() => {
    const changedPage = previousPath.current !== location.pathname;
    previousPath.current = location.pathname;
    if (isCompany && changedPage && location.pathname === '/company/dashboard') {
      reloadProfile();
    }
  }, [isCompany, location.pathname, reloadProfile]);

  const loadPendingVerifications = useCallback(async (signal) => {
    try {
      const types = ['internship_provider', 'course_provider'];
      const responses = await Promise.all(types.map((providerType) => api.get('/admin/users', { params: { role: 'company', provider_type: providerType, verification_status: 'pending', per_page: 1 }, signal })));
      setPendingVerifications({
        trainingProviders: Number(getApiData(responses[0]).pagination?.total ?? 0),
        courseProviders: Number(getApiData(responses[1]).pagination?.total ?? 0),
      });
    } catch (error) {
      if (error.code !== 'ERR_CANCELED') setPendingVerifications({ trainingProviders: 0, courseProviders: 0 });
    }
  }, []);

  useEffect(() => {
    if (role !== 'admin') return undefined;
    const controller = new AbortController();
    const refresh = () => loadPendingVerifications();
    loadPendingVerifications(controller.signal);
    window.addEventListener('careerhub:company-verifications-updated', refresh);
    return () => {
      controller.abort();
      window.removeEventListener('careerhub:company-verifications-updated', refresh);
    };
  }, [loadPendingVerifications, role]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      notify(t('admin.shell.logoutError'), 'error');
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] lg:flex">
      {mobileSidebarOpen && <button type="button" className="fixed inset-0 z-40 bg-[#161D19]/50 lg:hidden" onClick={closeMobileSidebar} aria-label={t('common.closeNavigation')} />}
      <aside id="dashboard-sidebar" ref={sidebarRef} inert={sidebarVisible ? undefined : ''} role={mobileSidebarOpen ? 'dialog' : undefined} aria-modal={mobileSidebarOpen ? 'true' : undefined} className={`fixed inset-y-0 start-0 z-50 flex ${role === 'admin' ? 'w-64' : 'w-60'} flex-col border-e border-[#E5E2D9] bg-white transition-transform duration-200 lg:z-30 ${sidebarPosition}`} aria-label={t(isSeeker ? 'seeker.navigationLabel' : isCompany ? 'companyOverview.navigationLabel' : 'admin.shell.navigation')}>
        <div className={`flex min-h-16 items-center gap-3 border-b border-[#E5E2D9] px-4 ${role === 'admin' ? 'bg-[#FAF9F5]' : ''}`}>
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${isCompany ? 'bg-[#F5EFEA] text-[#2B362E]' : 'bg-[#2B362E] text-white'}`} aria-hidden="true">CH</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#2B362E]">{t('nav.brand')}</p>
            <p className="text-xs text-[#1C221E]/65">{t(isSeeker ? 'seeker.workspace' : isCompany ? 'companyOverview.workspace' : 'admin.shell.label')}</p>
          </div>
          {!isSeeker && !isCompany && <ShieldCheck className="ms-auto h-4 w-4 shrink-0 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />}
          <button type="button" className="ms-auto inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#2B362E] hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] lg:hidden" onClick={closeMobileSidebar} aria-label={t('common.closeNavigation')}><X className="h-5 w-5" aria-hidden="true" /></button>
        </div>

        <nav className={`flex min-h-0 flex-1 flex-col overflow-y-auto px-3 ${isCompany ? 'py-3' : 'py-4'}`} aria-label={t(isSeeker ? 'seeker.navigationLabel' : isCompany ? 'companyOverview.navigationLabel' : 'admin.shell.navigation')}>
          {groups.map((group) => <div key={group} className={isCompany ? 'mb-3 space-y-1 border-b border-[#E5E2D9] pb-3 last:border-0' : role === 'admin' ? 'mb-4 space-y-1 border-b border-[#E5E2D9] pb-4 last:border-0' : 'mb-6 space-y-1'}>
            <p className={`px-3 pb-1 text-xs font-semibold text-[#1C221E]/60 ${isCompany || role === 'admin' ? 'text-[10px] uppercase tracking-wide' : ''}`}>{t(`dashboardGroups.${group}`)}</p>
            {navigation.filter((item) => item.group === group).map(({ to, key, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileSidebarOpen(false)}
              className={({ isActive }) => `inline-flex min-h-10 w-full shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 ${(isActive || (role === 'admin' && adminDetailSection === key)) ? 'bg-[#2B362E] text-white' : 'text-[#1C221E] hover:bg-[#FAF9F5] hover:text-[#2B362E]'}`}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {key === 'notifications' ? t('notifications.title') : t(isCompany ? `companyOverview.navigation.${key}` : `${isSeeker ? 'seeker' : 'admin'}.navigation.${key}`)}
              {!isCompany && (key === 'trainingProviders' || key === 'courseProviders') && preferences.showPendingVerificationBadge && pendingVerifications[key] > 0 && (
                <span className="ms-auto inline-flex min-w-5 items-center justify-center rounded-full border border-[#E6D7C8] bg-[#F5EFEA] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#8E6B4D]" dir="ltr" aria-label={t('admin.navigation.pendingVerifications', { count: pendingVerifications[key] })}>
                  {displayDigits(pendingVerifications[key] > 99 ? '99+' : pendingVerifications[key], i18n.language)}
                </span>
              )}
            </NavLink>
          ))}</div>)}
          {!isSeeker && !isCompany && <div className="mt-auto border-t border-[#E5E2D9] pt-4">
            <p className="px-3 text-[10px] leading-relaxed text-[#1C221E]/60">{t('admin.shell.sidebarNote')}</p>
          </div>}
        </nav>
        {(isSeeker || isCompany) && <div className="border-t border-[#E5E2D9] p-3">
          <button type="button" className="button-secondary w-full justify-start" onClick={() => { setMobileSidebarOpen(false); openBilling(); }}>
            <CreditCard className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('billing.title')}
          </button>
        </div>}
      </aside>

      <div className={`flex min-h-dvh min-w-0 flex-1 flex-col ${isDesktop && desktopSidebarOpen ? role === 'admin' ? 'lg:ms-64' : 'lg:ms-60' : ''}`}>
        <header className={`sticky top-0 z-20 border-b bg-white/95 backdrop-blur ${role === 'admin' ? 'border-[#E5E2D9]' : 'border-[#E5E2DC]'}`}>
          <div className={`mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 ${isCompany ? 'min-h-14 py-1' : 'min-h-16 py-2'}`}>
            <div className="flex min-w-0 items-center gap-2">
              <button ref={menuButtonRef} type="button" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E2D9] bg-white text-[#2B362E] hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" onClick={toggleSidebar} aria-label={sidebarButtonLabel} aria-expanded={sidebarVisible} aria-controls="dashboard-sidebar"><Menu className="h-5 w-5" aria-hidden="true" /></button>
              {(isSeeker || isCompany) && <ProfileAvatar src={imageUrl} name={displayName} className="h-8 w-8 text-xs" />}
              <div className="min-w-0">
              <p className={`truncate font-semibold text-[#2B362E] ${role === 'admin' ? 'text-base' : 'text-sm'}`}><bdi dir="auto">{displayName}</bdi></p>
              <span className={`inline-flex items-center gap-1 text-xs text-[#1C221E]/65 ${role === 'admin' ? 'rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-2 py-0.5' : ''}`}>
                {isSeeker ? t('profileView.seekerRole') : isCompany ? t('admin.usersCompanies.roles.company') : <><ShieldCheck className="h-3 w-3 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />{t('admin.shell.roleBadge')}</>}
              </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <LanguageSwitcher />
              <NotificationBell unreadCount={unreadNotificationCount} refreshCount={refreshNotificationCount} />
              <button className={`inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border bg-white px-3 text-xs font-medium text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${role === 'admin' ? 'border-[#E5E2D9]' : 'border-[#E5E2DC]'}`} type="button" onClick={handleLogout} disabled={isLoggingOut}>
                <LogOut className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden sm:inline">{t('nav.logout')}</span>
                <span className="sr-only sm:hidden">{t('nav.logout')}</span>
              </button>
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-7xl grow px-4 py-6 sm:px-6 sm:py-8 lg:px-8" aria-live="polite">
          <Suspense fallback={<div className="grid gap-6" role="status" aria-label={t('common.loading')}><div className="h-10 w-1/3 rounded-lg bg-[#E5E2D9]/60" /><div className="surface-card h-64 animate-pulse bg-[#E5E2D9]/60" /></div>}>
            <Outlet context={{ profile, setProfile, profileLoading, profileError, reloadProfile, refreshNotificationCount }} />
          </Suspense>
        </main>
        <DashboardFooter />
      </div>
    </div>
  );
}

