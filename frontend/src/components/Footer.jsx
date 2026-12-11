import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const linkGroups = {
  platform: [{ label: 'opportunities', to: '/opportunities' }, { label: 'learners', to: '/register?role=seeker' }, { label: 'login', to: '/login' }],
  providers: [{ label: 'providerSignup', to: '/register?role=company' }, { label: 'providerOnboarding', to: '/company/onboarding' }, { label: 'providerLogin', to: '/login' }],
  resources: [{ label: 'studyPlan', to: '/seeker/courses' }, { label: 'howItWorks', to: '#how-it-works' }, { label: 'stories', to: '#stories' }],
  company: [{ label: 'about', to: '#how-it-works' }, { label: 'forProviders', to: '#companies' }, { label: 'contact', to: '#footer-contact' }],
};

export default function Footer() {
  const { t } = useTranslation();
  return <footer id="footer-contact" className="border-t border-[#E5E2D9] bg-white">
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-3">
        <div><Link className="font-display text-xl font-semibold text-[#2B362E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to="/">{t('nav.brand')}</Link><p className="mt-4 max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('landing.footerMission')}</p><div className="mt-6 flex flex-wrap gap-2">{['free', 'verified', 'planner'].map((key) => <span key={key} className="rounded-full border border-[#E5E2D9] px-3 py-2 text-xs text-[#2B362E]">{t(`landing.footer.badges.${key}`)}</span>)}</div></div>
        <nav className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-2" aria-label={t('landing.footerNavigation')}>{Object.entries(linkGroups).map(([group, links]) => <div key={group}><h2 className="text-sm font-semibold text-[#2B362E]">{t(`landing.footer.groups.${group}`)}</h2><ul className="mt-4 space-y-3">{links.map((link) => <li key={link.label}>{link.to.startsWith('#') ? <a className="text-sm text-[#1C221E]/70 transition-colors duration-150 hover:text-[#2B362E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" href={link.to}>{t(`landing.footer.links.${link.label}`)}</a> : <Link className="text-sm text-[#1C221E]/70 transition-colors duration-150 hover:text-[#2B362E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to={link.to}>{t(`landing.footer.links.${link.label}`)}</Link>}</li>)}</ul></div>)}</nav>
      </div>
      <div className="mx-auto mt-8 max-w-4xl rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-6">
        <h2 className="text-xl font-semibold text-[#2B362E]">{t('landing.footer.newsletterTitle')}</h2>
        <p className="mt-2 text-sm text-[#1C221E]/70">{t('landing.footer.newsletterBody')}</p>
        <p className="mt-4 text-sm text-[#1C221E]/70">{t('landing.footer.location')}</p>
      </div>
    </div>
  </footer>;
}
