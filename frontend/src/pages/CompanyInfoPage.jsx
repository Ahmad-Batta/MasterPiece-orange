import { useEffect, useState } from 'react';
import { BriefcaseBusiness } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import ProfileAvatar from '../components/ProfileAvatar';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { displayCompanyHighlight, displayCompanyLocation, displayCourseValue } from '../utils/profileOptions';

export default function CompanyInfoPage() {
  const { id } = useParams();
  const location = useLocation();
  const { t } = useTranslation();
  const [company, setCompany] = useState(null);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const returnTo = /^\/(seeker\/)?opportunities\/\d+$/.test(location.state?.from || '')
    ? location.state.from : '/opportunities';

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);

    async function loadCompany() {
      try {
        const profileResponse = await api.get(`/companies/${id}`, { signal: controller.signal });
        const publicCompany = getApiData(profileResponse);
        const related = [];
        let page = 1;
        let lastPage = 1;

        while (page <= lastPage && !controller.signal.aborted) {
          const response = await api.get('/opportunities', { signal: controller.signal, params: { page, company_id: id } });
          const data = getApiData(response);
          related.push(...getApiItems(data));
          lastPage = data.pagination?.last_page || 1;
          page += 1;
        }

        if (!controller.signal.aborted) {
          setCompany(publicCompany);
          setOpportunities(related);
        }
      } catch (reason) {
        if (!controller.signal.aborted) {
          if (reason.response?.status === 404) setCompany(null);
          else setError(true);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadCompany();
    return () => controller.abort();
  }, [id, attempt]);

  const website = company?.website?.trim();
  const websiteUrl = website && /^https?:\/\//i.test(website) ? website : website ? `https://${website}` : '';
  const imageUrl = company?.image_url || company?.logo_url;
  const providerLocation = displayCompanyLocation(company?.location || company?.city, t);
  const mode = company?.mode ? t(`companyOnboarding.options.mode.${company.mode}`, { defaultValue: '' }) : '';
  const highlights = (company?.highlights || []).map((value) => displayCompanyHighlight(value, t));

  return <main id="main-content" className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
    <Link to={returnTo} className="button-secondary">{t(returnTo === '/opportunities' ? 'companyInfo.backToOpportunities' : 'companyInfo.backToOpportunity')}</Link>
    {loading ? <div className="surface-card h-64 animate-pulse bg-[#E5E2D9]/60" role="status" aria-label={t('common.loading')} />
      : error ? <div className="surface-card space-y-4"><p role="alert">{t('companyInfo.loadError')}</p><Button onClick={() => setAttempt((value) => value + 1)}>{t('seeker.retry')}</Button></div>
        : !company ? <div className="surface-card text-center"><BriefcaseBusiness className="mx-auto h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p className="mt-4">{t('companyInfo.notFound')}</p></div>
          : <>
            <section className="surface-card space-y-6">
              <header className="flex items-center gap-4">
                <ProfileAvatar src={imageUrl} name={company.name} className="h-14 w-14 rounded-xl border border-[#E5E2D9]" />
                <div className="min-w-0"><h1 className="section-title" dir="auto">{company.name}</h1><span className="mt-2 inline-flex rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-xs font-medium text-[#15803D]">{t('jobs.verified')}</span></div>
              </header>
              <div><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyInfo.overview')}</h2><p className="mt-2 max-w-prose whitespace-pre-line text-sm leading-relaxed text-[#1C221E]/75" dir="auto">{company.description || company.about || company.overview || t('companyInfo.noOverview')}</p></div>
              <dl className="grid gap-6 border-t border-[#E5E2D9] pt-6 text-sm sm:grid-cols-2">
                {company.specialization && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.specialization')}</dt><dd className="mt-1" dir="auto">{displayCourseValue(company.specialization, 'domains', t)}</dd></div>}
                {company.domains?.length > 0 && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.domains')}</dt><dd className="mt-1" dir="auto">{company.domains.map((domain) => displayCourseValue(domain, 'domains', t)).join(' · ')}</dd></div>}
                {mode && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.mode')}</dt><dd className="mt-1">{mode}</dd></div>}
                {highlights.length > 0 && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.highlights')}</dt><dd className="mt-1" dir="auto">{highlights.join(' · ')}</dd></div>}
              </dl>
              {(providerLocation || website) && <dl className="grid gap-4 text-sm sm:grid-cols-2">
                {providerLocation && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.location')}</dt><dd className="mt-1" dir="auto">{providerLocation}</dd></div>}
                {website && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.website')}</dt><dd className="mt-1 break-all" dir="ltr"><a className="underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" href={websiteUrl} target="_blank" rel="noopener noreferrer">{website}</a></dd></div>}
              </dl>}
            </section>
            <section className="space-y-6"><h2 className="section-title">{t('companyInfo.opportunities')}</h2>
              <div className="grid gap-6 sm:grid-cols-2">{opportunities.map((opportunity) => <article key={opportunity.id} className="surface-card space-y-4"><span className="rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs">{t(opportunity.provider_type === 'course_provider' ? 'provider.course' : 'provider.internship')}</span><h3 className="text-lg font-semibold text-[#2B362E]" dir="auto">{opportunity.title}</h3><p className="line-clamp-3 text-sm leading-relaxed text-[#1C221E]/75" dir="auto">{opportunity.description}</p><Link className="button-secondary" to={`/opportunities/${opportunity.id}`} state={{ opportunity }}>{t('opportunities.viewDetails')}</Link></article>)}</div>
            </section>
          </>}
  </main>;
}
