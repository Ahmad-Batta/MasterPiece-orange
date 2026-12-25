import { useEffect, useState } from 'react';
import { BriefcaseBusiness } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import ProfileAvatar from '../components/ProfileAvatar';
import OpportunityCardInfo from '../components/OpportunityCardInfo';
import StatusPill from '../components/StatusPill';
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
  const inDashboard = location.pathname.startsWith('/seeker/');
  const fromId = new URLSearchParams(location.search).get('from');
  const savedReturn = new URLSearchParams(location.search).get('return');
  const fromState = location.state?.from || '';
  let returnTo = '/opportunities';
  if (inDashboard) {
    returnTo = company?.provider_type === 'course_provider' ? '/seeker/course-offerings' : '/seeker/trainings';
  }
  if (inDashboard && /^\d+$/.test(fromId || '')) {
    const safeReturn = savedReturn && /^\/seeker\/(dashboard|trainings|course-offerings|explore)(\?|$)/.test(savedReturn) ? savedReturn : '';
    returnTo = `/seeker/opportunities/${fromId}${safeReturn ? `?return=${encodeURIComponent(safeReturn)}` : ''}`;
  } else if (/^\/seeker\/opportunities\/\d+$/.test(fromState) && inDashboard) {
    returnTo = fromState;
  } else if (/^\/opportunities\/\d+$/.test(fromState) && !inDashboard) {
    returnTo = fromState;
  }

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

  return <div id={inDashboard ? undefined : 'main-content'} className={`${inDashboard ? '' : 'mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8'} space-y-8`}>
    <Link to={returnTo} state={{ from: location.state?.listingFrom }} className="button-secondary">{t(returnTo.includes('/opportunities/') ? 'companyInfo.backToOpportunity' : 'companyInfo.backToOpportunities')}</Link>
    {loading ? <div className="surface-card state-skeleton h-64" role="status" aria-label={t('common.loading')} />
      : error ? <div className="surface-card space-y-4"><p role="alert">{t('companyInfo.loadError')}</p><Button onClick={() => setAttempt((value) => value + 1)}>{t('seeker.retry')}</Button></div>
        : !company ? <div className="surface-card text-center"><BriefcaseBusiness className="mx-auto h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p className="mt-4">{t('companyInfo.notFound')}</p></div>
          : <>
            <section className="space-y-6">
              <header className="surface-card flex items-center gap-4">
                <ProfileAvatar src={imageUrl} name={company.name} className="h-14 w-14 rounded-xl border border-[#E5E2D9]" />
                <div className="min-w-0"><h1 className="section-title" dir="auto">{company.name}</h1>{company.verification_status === 'verified' && <div className="mt-2"><StatusPill tone="success">{t('jobs.verified')}</StatusPill></div>}</div>
              </header>
              <div className="surface-card"><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyInfo.overview')}</h2><p className="mt-2 max-w-prose whitespace-pre-line text-sm leading-relaxed text-[#1C221E]/75" dir="auto">{company.description || company.about || company.overview || t('companyInfo.noOverview')}</p></div>
              <dl className="surface-card grid gap-6 text-sm sm:grid-cols-2">
                {company.specialization && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.specialization')}</dt><dd className="mt-1" dir="auto">{displayCourseValue(company.specialization, 'domains', t)}</dd></div>}
                {company.domains?.length > 0 && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.domains')}</dt><dd className="mt-1" dir="auto">{company.domains.map((domain) => displayCourseValue(domain, 'domains', t)).join(' · ')}</dd></div>}
                {mode && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.mode')}</dt><dd className="mt-1">{mode}</dd></div>}
                {highlights.length > 0 && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.highlights')}</dt><dd className="mt-1" dir="auto">{highlights.join(' · ')}</dd></div>}
              </dl>
              {(providerLocation || website) && <dl className="surface-card grid gap-4 text-sm sm:grid-cols-2">
                {providerLocation && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.location')}</dt><dd className="mt-1" dir="auto">{providerLocation}</dd></div>}
                {website && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.website')}</dt><dd className="mt-1 break-all" dir="ltr"><a className="underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" href={websiteUrl} target="_blank" rel="noopener noreferrer">{website}</a></dd></div>}
              </dl>}
            </section>
            <section className="space-y-4"><h2 className="section-title">{t('companyInfo.opportunities')}</h2>
              {opportunities.length ? <div className="grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">{opportunities.map((opportunity) => <article key={opportunity.id} className="surface-card flex h-full flex-col gap-4"><OpportunityCardInfo item={opportunity} compact showAction={false} />{opportunity.description && <p className="line-clamp-3 text-sm leading-relaxed text-[#1C221E]/75" dir="auto">{opportunity.description}</p>}<Link className="button-secondary mt-auto self-start" to={`${inDashboard ? '/seeker/opportunities' : '/opportunities'}/${opportunity.id}`} state={{ opportunity }}>{t('opportunities.viewDetails')}</Link></article>)}</div>
                : <div className="empty-state"><BriefcaseBusiness className="h-6 w-6 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p>{t('opportunities.emptyTitle')}</p></div>}
            </section>
          </>}
  </div>;
}
