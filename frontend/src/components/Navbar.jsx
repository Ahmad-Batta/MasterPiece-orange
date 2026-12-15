import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { dashboardPath, useAuth } from '../context/AuthContext';
import LanguageSwitcher from './LanguageSwitcher';

const publicLinks = [
  { key: 'home', to: '/' },
  { key: 'training', to: '/opportunities?type=internship' },
  { key: 'courses', to: '/opportunities?type=course' },
  { key: 'studyPlan', to: '/seeker/courses' },
  { key: 'about', to: '/#jobs' },
];

export default function Navbar() {
  const { t } = useTranslation();
  const { session, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/seeker/') || location.pathname.startsWith('/company/')) return null;

  const closeMenu = () => setMenuOpen(false);
  const onLandingPage = location.pathname === '/';
  const onAuthEntryPage = location.pathname === '/login' || location.pathname === '/register';
  const followLink = (to) => {
    closeMenu();
    if (to === '/' && location.pathname === '/') {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  };
  const focusClass = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2';
  const navClass = `inline-flex h-8 items-center rounded-lg px-2 text-base font-medium text-[#1C221E] transition-colors duration-150 hover:bg-[#FAF9F5] hover:text-[#2B362E] ${focusClass}`;
  const primaryClass = `inline-flex h-8 items-center justify-center whitespace-nowrap rounded-lg bg-[#2B362E] px-4 text-base font-medium text-white transition-colors duration-150 hover:bg-[#1F2822] ${focusClass}`;

  return <header className="sticky top-0 z-50 border-b border-[#E5E2D9] bg-white/95 shadow-sm backdrop-blur-md">
    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-8">
      <Link to="/" className={`inline-flex h-8 w-fit items-center gap-2 rounded-lg text-[#2B362E] ${focusClass}`} onClick={closeMenu} aria-label={t('nav.brand')}>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2B362E] font-sans text-xs font-semibold text-white" aria-hidden="true">CH</span>
        <span className="font-sans text-base font-semibold tracking-tight" dir="ltr">{t('nav.brand')}</span>
      </Link>
      <nav className="hidden items-center gap-2 lg:flex" aria-label={t('nav.publicNavigation')}>
        {publicLinks.map(({ key, to }) => <Link key={key} className={`${navClass} ${onLandingPage && location.pathname + location.search + location.hash === to ? 'bg-[#FAF9F5] text-[#2B362E]' : ''}`} to={to} onClick={() => followLink(to)} aria-current={location.pathname + location.search + location.hash === to ? 'page' : undefined}>{t(`nav.${key}`)}</Link>)}
      </nav>
      <div className="hidden items-center justify-self-end gap-2 lg:flex">
        <LanguageSwitcher />
        {session ? <><Link className={primaryClass} to={dashboardPath(session.role)}>{t('nav.workspace')}</Link><button type="button" className={navClass} onClick={() => logout()}>{t('nav.logout')}</button></> : !onAuthEntryPage && <Link className={primaryClass} to="/login">{t('nav.login')}</Link>}
      </div>
      <div className="flex items-center gap-2 lg:hidden">
        <LanguageSwitcher />
        <button type="button" className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E2D9] bg-white text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] ${focusClass}`} onClick={() => setMenuOpen((open) => !open)} aria-label={t(menuOpen ? 'nav.closeMenu' : 'nav.openMenu')} aria-expanded={menuOpen}>
          {menuOpen ? <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> : <Menu className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
        </button>
      </div>
    </div>
    {menuOpen && <nav className="border-t border-[#E5E2D9] bg-white px-4 py-4 lg:hidden" aria-label={t('nav.publicNavigation')}>
      <div className="mx-auto flex max-w-7xl flex-col gap-1 sm:px-2">
        {publicLinks.map(({ key, to }) => <Link key={key} className={navClass} to={to} onClick={() => followLink(to)}>{t(`nav.${key}`)}</Link>)}
        {session ? <><Link className={primaryClass} to={dashboardPath(session.role)} onClick={closeMenu}>{t('nav.workspace')}</Link><button type="button" className={navClass} onClick={() => { closeMenu(); logout(); }}>{t('nav.logout')}</button></> : !onAuthEntryPage && <Link className={primaryClass} to="/login" onClick={closeMenu}>{t('nav.login')}</Link>}
      </div>
    </nav>}
  </header>;
}
