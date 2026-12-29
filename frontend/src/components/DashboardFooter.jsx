import { Compass, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { usePlatformConfig } from '../context/PlatformConfigContext';
import { displayDigits } from '../utils/displayFormat';

const linkStyle = 'inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-medium transition-colors duration-150 hover:text-[#FAF9F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]';

export default function DashboardFooter() {
  const { t, i18n } = useTranslation();
  const { support_email } = usePlatformConfig();
  const year = displayDigits(new Date().getFullYear(), i18n.language);

  return (
    <footer className="bg-[#2B362E] text-[#FAF9F5]">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 lg:px-8">
        <div>
          <Link to="/" className={linkStyle} aria-label={t('nav.brand')}>
            <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-lg bg-[#FAF9F5] text-xs font-semibold text-[#2B362E]">CH</span>
            <span dir="ltr" className="text-base font-semibold tracking-tight">{t('nav.brand')}</span>
          </Link>
          <p className="max-w-prose text-sm leading-[1.75] text-[#FAF9F5]/85">{t('landing.footerMission')}</p>
        </div>
        <div className="shrink-0 border-t border-[#A37E5E]/50 pt-2 sm:border-s sm:border-t-0 sm:ps-6 sm:pt-0">
          <nav aria-label={t('landing.footerNavigation')} className="flex flex-wrap gap-x-4 text-[#FAF9F5]/85">
            <Link to="/opportunities" className={linkStyle}>
              <Compass className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              {t('landing.footer.links.opportunities')}
            </Link>
            {support_email && (
              <a href={`mailto:${support_email}`} className={linkStyle}>
                <Mail className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                {t('landing.support')}
              </a>
            )}
          </nav>
          <p className="text-xs leading-[1.75] text-[#FAF9F5]/85 sm:text-end">
            <bdi dir="ltr" className="tabular-nums">© {year} {t('nav.brand')}</bdi>
          </p>
        </div>
      </div>
    </footer>
  );
}
