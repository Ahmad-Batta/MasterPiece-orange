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
  return <footer id="footer-contact" className="bg-[#2B362E] text-[#FAF9F5]">
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-5 lg:gap-x-8 lg:gap-y-4 lg:px-8">
      <div className="text-start lg:col-span-2">
        <Link className="inline-flex items-center gap-2 rounded-lg text-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to="/" aria-label={t('nav.brand')}><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FAF9F5] font-sans text-xs font-semibold text-[#2B362E]" aria-hidden="true">CH</span><span className="font-sans text-base font-semibold tracking-tight" dir="ltr">{t('nav.brand')}</span></Link>
        <p className="mt-2 max-w-prose text-sm leading-[1.75] text-[#FAF9F5]/85">{t('landing.footerMission')}</p>
        <div className="mt-3 flex flex-wrap gap-2">{['free', 'verified', 'planner'].map((key) => <span key={key} className="rounded-full border border-[#A37E5E]/50 px-3 py-1 text-xs text-[#FAF9F5]">{t(`landing.footer.badges.${key}`)}</span>)}</div>
      </div>
      <nav className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4 lg:col-span-3 lg:gap-x-6" aria-label={t('landing.footerNavigation')}>
        {Object.entries(linkGroups).map(([group, links]) => <div key={group} className="text-start">
          <h2 className="text-sm font-semibold text-[#FAF9F5]">{t(`landing.footer.groups.${group}`)}</h2>
          <ul className="mt-2 space-y-1">{links.map((link) => <li key={link.label}>{link.to.startsWith('#') ? <a className="text-xs leading-relaxed text-[#FAF9F5]/85 transition-colors duration-150 hover:text-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" href={link.to}>{t(`landing.footer.links.${link.label}`)}</a> : <Link className="text-xs leading-relaxed text-[#FAF9F5]/85 transition-colors duration-150 hover:text-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to={link.to}>{t(`landing.footer.links.${link.label}`)}</Link>}</li>)}</ul>
        </div>)}
      </nav>
      <div className="flex flex-col gap-1 border-t border-[#A37E5E]/35 pt-4 text-start sm:flex-row sm:items-end sm:justify-between sm:gap-6 lg:col-span-5">
        <div><h2 className="text-sm font-semibold text-[#FAF9F5]">{t('landing.footer.newsletterTitle')}</h2><p className="mt-1 text-xs leading-relaxed text-[#FAF9F5]/85">{t('landing.footer.newsletterBody')}</p></div>
        <p className="shrink-0 text-xs text-[#FAF9F5]/85">{t('landing.footer.location')}</p>
      </div>
    </div>
  </footer>;
}
