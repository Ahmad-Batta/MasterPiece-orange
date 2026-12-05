import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, BriefcaseBusiness, Building2, CheckCheck, CreditCard, LayoutDashboard, LogOut, Menu, Search, Settings2, ShieldCheck, Tags, UserRound, Users, X } from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import LanguageSwitcher from '../components/LanguageSwitcher';
import ProfileAvatar from '../components/ProfileAvatar';
import PaginationBar from '../components/PaginationBar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { useAdminPreferences } from '../utils/adminPreferences';
import { openBilling } from '../utils/seekerProfile';

const adminNavigation = [
  { to: '/admin/overview', key: 'overview', Icon: LayoutDashboard, end: true },
  { to: '/admin/users', key: 'users', Icon: Users },
  { to: '/admin/companies', key: 'companies', Icon: Building2 },
  { to: '/admin/catalog', key: 'catalog', Icon: Tags },
  { to: '/admin/jobs', key: 'jobs', Icon: BriefcaseBusiness },
  { to: '/admin/settings', key: 'settings', Icon: Settings2 },
  { to: '/admin/payments', key: 'payments', Icon: CreditCard },
];

const seekerNavigation = [
  { to: '/seeker/dashboard', key: 'overview', Icon: LayoutDashboard, end: true },
  { to: '/seeker/profile', key: 'profile', Icon: UserRound },
  { to: '/seeker/jobs', key: 'jobs', Icon: Search },
  { to: '/seeker/applications', key: 'applications', Icon: BriefcaseBusiness },
  { to: '/seeker/settings', key: 'settings', Icon: Settings2 },
];

const companyNavigation = [
  { to: '/company/dashboard', key: 'overview', Icon: LayoutDashboard, end: true },
  { to: '/company/profile', key: 'profile', Icon: Building2 },
  { to: '/company/jobs', key: 'jobs', Icon: BriefcaseBusiness },
  { to: '/company/applicants', key: 'applicants', Icon: Users },
  { to: '/company/settings', key: 'settings', Icon: Settings2 },
];

function responsePayload(response) {
  return response?.data?.data ?? {};
}

function notificationItems(payload) {
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.notifications)) return payload.notifications;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload)) return payload;
  return [];
}

function NotificationMenu() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const loadNotifications = useCallback(async (signal) => {
    setIsLoading(true);
    try {
      const response = await api.get('/notifications', { signal, params: { page } });
      const payload = responsePayload(response);
      const items = notificationItems(payload);
      setNotifications(items);
      const totalPages = payload.pagination?.last_page ?? 1;
      setLastPage(totalPages);
      if (page > totalPages) setPage(totalPages);
      setUnreadCount(Number(payload.unread_count ?? items.filter((item) => !item.read_at).length));
    } catch (error) {
      if (error.code !== 'ERR_CANCELED') notify(t('admin.notifications.loadError'), 'error');
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [notify, page, t]);

  useEffect(() => {
    const controller = new AbortController();
    loadNotifications(controller.signal);
    return () => controller.abort();
  }, [loadNotifications]);

  const markRead = async (id) => {
    const notification = notifications.find((item) => item.id === id);
    if (!notification || notification.read_at) return;
    setIsUpdating(true);
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((current) => current.map((item) => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch {
      notify(t('admin.notifications.updateError'), 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  const markAllRead = async () => {
    if (unreadCount === 0) return;
    setIsUpdating(true);
    try {
      await api.patch('/notifications/read-all');
      setNotifications((current) => current.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() })));
      setUnreadCount(0);
    } catch {
      notify(t('admin.notifications.updateError'), 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="relative">
      <button
        className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E5E2D9] bg-white text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={t('admin.notifications.open', { count: unreadCount })}
        aria-expanded={isOpen}
        aria-controls="admin-notifications-menu"
      >
        <Bell className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        {unreadCount > 0 && <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#A37E5E] px-1 text-[9px] font-semibold text-white tabular-nums">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="admin-notifications-menu"
            className="fixed inset-x-4 top-16 z-50 overflow-hidden rounded-xl border border-[#E5E2D9] bg-white shadow-sm sm:absolute sm:start-auto sm:end-0 sm:top-12 sm:w-[min(22rem,calc(100vw-2rem))]"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            aria-label={t('admin.notifications.title')}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#E5E2D9] p-4">
              <div>
                <h2 className="text-sm font-semibold text-[#2B362E]">{t('admin.notifications.title')}</h2>
                <p className="mt-1 text-xs text-[#1C221E]/70">{t('admin.notifications.unread', { count: unreadCount })}</p>
              </div>
              <div className="flex items-center gap-1">
                <button className="inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[10px] font-medium text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:cursor-not-allowed disabled:opacity-50" type="button" onClick={markAllRead} disabled={isUpdating || unreadCount === 0}>
                  <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />{t('admin.notifications.markAllRead')}
                </button>
                <button className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" type="button" onClick={() => setIsOpen(false)} aria-label={t('common.close')}>
                  <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div key={page} className="max-h-60 overflow-y-auto" aria-busy={isLoading}>
              {isLoading ? (
                <div className="space-y-3 p-4" aria-label={t('common.loading')}>
                  {[0, 1, 2].map((item) => <div key={item} className="animate-pulse space-y-2"><div className="h-3 w-2/3 rounded-lg bg-[#E5E2DC]/60" /><div className="h-3 w-full rounded-lg bg-[#E5E2DC]/60" /></div>)}
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center gap-2 p-6 text-center">
                  <Bell className="h-5 w-5 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
                  <p className="text-xs font-medium text-[#2B362E]">{t('admin.notifications.emptyTitle')}</p>
                  <p className="text-xs text-[#1C221E]/70">{t('admin.notifications.emptyBody')}</p>
                </div>
              ) : (
                <ul className="divide-y divide-[#E5E2DC]">
                  {notifications.map((item) => (
                    <li key={item.id}>
                      <button className="flex w-full cursor-pointer items-start gap-3 p-4 text-start transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A37E5E]" type="button" onClick={() => markRead(item.id)} disabled={isUpdating}>
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.read_at ? 'bg-[#E5E2DC]' : 'bg-[#A37E5E]'}`} aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-semibold text-[#2B362E]" dir="auto">{item.title}</span>
                          <span className="mt-1 block text-xs leading-relaxed text-[#1C221E]/75" dir="auto">{item.message}</span>
                        </span>
                        {!item.read_at && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#A37E5E]" aria-hidden="true" />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {lastPage > 1 && <div className="px-3 pb-3">
              <PaginationBar page={page} lastPage={lastPage} onChange={setPage} disabled={isLoading || isUpdating} />
            </div>}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DashboardLayout() {
  const { t } = useTranslation();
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
  const [pendingVerifications, setPendingVerifications] = useState(0);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(isSeeker || isCompany);
  const [profileError, setProfileError] = useState(false);
  const displayName = profile?.name || profile?.company_name || user?.name || user?.username || user?.email || '';
  const imageUrl = profile?.image_url || profile?.logo_url || user?.image_url;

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

  const reloadProfile = useCallback(async (signal) => {
    setProfileLoading(true);
    setProfileError(false);
    try {
      const response = await api.get(isCompany ? '/company/profile' : '/seeker/profile', { signal });
      if (!signal?.aborted) setProfile(getApiData(response));
    } catch (error) {
      if (!signal?.aborted && error.code !== 'ERR_CANCELED') setProfileError(true);
    } finally {
      if (!signal?.aborted) setProfileLoading(false);
    }
  }, [isCompany]);

  useEffect(() => {
    if (!isSeeker && !isCompany) return undefined;
    let controller;
    const refresh = () => {
      controller?.abort();
      controller = new AbortController();
      reloadProfile(controller.signal);
    };
    refresh();
    const events = ['careerhub:billing-updated', 'careerhub:quota-exceeded'];
    events.forEach((event) => window.addEventListener(event, refresh));
    return () => {
      controller.abort();
      events.forEach((event) => window.removeEventListener(event, refresh));
    };
  }, [isSeeker, isCompany, reloadProfile]);

  const loadPendingVerifications = useCallback(async (signal) => {
    try {
      const response = await api.get('/admin/verifications', { params: { per_page: 100 }, signal });
      const payload = getApiData(response);
      const items = getApiItems(payload);
      setPendingVerifications(Number(payload.pagination?.total ?? items.length));
    } catch (error) {
      if (error.code !== 'ERR_CANCELED') setPendingVerifications(0);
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
      <aside id="dashboard-sidebar" ref={sidebarRef} inert={!sidebarVisible} role={mobileSidebarOpen ? 'dialog' : undefined} aria-modal={mobileSidebarOpen ? 'true' : undefined} className={`fixed inset-y-0 start-0 z-50 flex w-64 flex-col border-e border-[#E5E2D9] bg-white transition-transform duration-200 lg:z-30 ${sidebarPosition}`} aria-label={t(isSeeker ? 'seeker.navigationLabel' : isCompany ? 'companyOverview.navigationLabel' : 'admin.shell.navigation')}>
        <div className="flex items-center gap-3 px-4 py-3 lg:px-6 lg:py-6">
          {isSeeker || isCompany
            ? <ProfileAvatar src={imageUrl} name={displayName} className="h-9 w-9 text-xs" />
            : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2B362E] text-xs font-semibold text-white" aria-hidden="true">CH</span>}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#2B362E]">{t('nav.brand')}</p>
            <p className="mt-0.5 text-[10px] font-medium tracking-wide text-[#A37E5E]">{t(isSeeker ? 'seeker.workspace' : isCompany ? 'companyOverview.workspace' : 'admin.shell.label')}</p>
          </div>
          {!isSeeker && !isCompany && <ShieldCheck className="ms-auto h-4 w-4 shrink-0 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />}
          <button type="button" className="ms-auto inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#2B362E] hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] lg:hidden" onClick={closeMobileSidebar} aria-label={t('common.closeNavigation')}><X className="h-5 w-5" aria-hidden="true" /></button>
        </div>

        <nav className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-4" aria-label={t(isSeeker ? 'seeker.navigationLabel' : isCompany ? 'companyOverview.navigationLabel' : 'admin.shell.navigation')}>
          {(isSeeker ? seekerNavigation : isCompany ? companyNavigation : adminNavigation).map(({ to, key, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileSidebarOpen(false)}
              className={({ isActive }) => `inline-flex min-h-10 w-full shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 ${isActive ? 'bg-[#2B362E] text-white' : 'text-[#1C221E] hover:bg-[#FAF9F5]'}`}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {t(isCompany ? `companyOverview.navigation.${key}` : `${isSeeker ? 'seeker' : 'admin'}.navigation.${key}`)}
              {!isCompany && key === 'companies' && preferences.showPendingVerificationBadge && pendingVerifications > 0 && (
                <span className="ms-auto inline-flex min-w-5 items-center justify-center rounded-full border border-[#E6D7C8] bg-[#F5EFEA] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#8E6B4D]" aria-label={t('admin.navigation.pendingVerifications', { count: pendingVerifications })}>
                  {pendingVerifications > 99 ? '99+' : pendingVerifications}
                </span>
              )}
            </NavLink>
          ))}
          {isSeeker || isCompany ? <button type="button" className="button-secondary mt-auto w-full shrink-0" onClick={() => { setMobileSidebarOpen(false); openBilling(); }}>
            <CreditCard className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('billing.title')}
          </button> : <div className="mt-auto border-t border-[#E5E2DC] pt-4">
            <p className="px-3 text-[10px] leading-relaxed text-[#1C221E]/60">{t('admin.shell.sidebarNote')}</p>
          </div>}
        </nav>
      </aside>

      <div className={`min-w-0 flex-1 ${isDesktop && desktopSidebarOpen ? 'lg:ms-64' : ''}`}>
        <header className="sticky top-0 z-20 border-b border-[#E5E2DC] bg-white/95 backdrop-blur">
          <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2">
              <button ref={menuButtonRef} type="button" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E2D9] bg-white text-[#2B362E] hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" onClick={toggleSidebar} aria-label={sidebarButtonLabel} aria-expanded={sidebarVisible} aria-controls="dashboard-sidebar"><Menu className="h-5 w-5" aria-hidden="true" /></button>
              {(isSeeker || isCompany) && <ProfileAvatar src={imageUrl} name={displayName} className="h-8 w-8 text-xs" />}
              <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#2B362E]" dir="auto">{displayName}</p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#E5E2DC] bg-[#FAF9F5] px-2 py-0.5 text-[10px] font-medium text-[#2B362E]">
                {isSeeker ? t('admin.usersCompanies.roles.seeker') : isCompany ? t('admin.usersCompanies.roles.company') : <><ShieldCheck className="h-3 w-3 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />{t('admin.shell.roleBadge')}</>}
              </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <LanguageSwitcher />
              <NotificationMenu />
              <button className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#E5E2DC] bg-white px-3 text-xs font-medium text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" type="button" onClick={handleLogout} disabled={isLoggingOut}>
                <LogOut className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden sm:inline">{t('nav.logout')}</span>
                <span className="sr-only sm:hidden">{t('nav.logout')}</span>
              </button>
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8" aria-live="polite">
          <Outlet context={{ profile, setProfile, profileLoading, profileError, reloadProfile }} />
        </main>
      </div>
    </div>
  );
}
