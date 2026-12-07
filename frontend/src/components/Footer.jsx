import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { usePlatformConfig } from '../context/PlatformConfigContext';

export default function Footer() {
  const { t } = useTranslation();
  const { support_email: supportEmail } = usePlatformConfig();
  return <footer className="border-t border-[#E5E2D9] bg-white"><div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-8"><div><Link className="font-display text-lg font-semibold text-[#2B362E] focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to="/">{t('nav.brand')}</Link><p className="mt-3 max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('landing.footerMission')}</p></div><nav className="flex flex-col items-start gap-3 text-sm" aria-label={t('landing.footerNavigation')}><Link className="focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to="/opportunities">{t('landing.browseCta')}</Link><Link className="focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to="/register?role=seeker">{t('landing.studentCta')}</Link><Link className="focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to="/register?role=company">{t('landing.providerCta')}</Link></nav><div><h2 className="text-sm font-semibold text-[#2B362E]">{t('landing.support')}</h2><a className="mt-3 inline-block text-sm text-[#1C221E]/75 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-[#A37E5E]" href={`mailto:${supportEmail}`} dir="auto">{supportEmail}</a></div></div></footer>;
}
