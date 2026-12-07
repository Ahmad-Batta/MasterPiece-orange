import { useEffect, useState } from 'react';
import { BriefcaseBusiness } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import { getApiData, getApiItems } from '../utils/apiResponse';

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
        const related = [];
        let page = 1;
        let lastPage = 1;
        let foundCompany = null;

        while (page <= lastPage && !controller.signal.aborted) {
          const response = await api.get('/opportunities', { signal: controller.signal, params: { page } });
          const data = getApiData(response);
          for (const opportunity of getApiItems(data)) {
            if (Number(opportunity.company?.id ?? opportunity.company_id) !== Number(id)) continue;
            foundCompany = opportunity.company || { name: opportunity.company_name };
            related.push(opportunity);
          }
          lastPage = data.pagination?.last_page || 1;
          page += 1;
        }

        if (!controller.signal.aborted) {
          setCompany(foundCompany);
          setOpportunities(related);
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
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
  const email = company?.contact_email || company?.email;
  const phone = company?.phone || company?.phone_number;
  const providerLocation = company?.location || company?.city;

  return <main id="main-content" className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
    <Link to={returnTo} className="button-secondary">{t(returnTo === '/opportunities' ? 'companyInfo.backToOpportunities' : 'companyInfo.backToOpportunity')}</Link>
    {loading ? <div className="surface-card h-64 animate-pulse bg-[#E5E2D9]/60" role="status" aria-label={t('common.loading')} />
      : error ? <div className="surface-card space-y-4"><p role="alert">{t('companyInfo.loadError')}</p><Button onClick={() => setAttempt((value) => value + 1)}>{t('seeker.retry')}</Button></div>
        : !company ? <div className="surface-card text-center"><BriefcaseBusiness className="mx-auto h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p className="mt-4">{t('companyInfo.notFound')}</p></div>
          : <>
            <section className="surface-card space-y-6">
              <header className="flex items-center gap-4">
                {imageUrl ? <img src={imageUrl} alt={t('opportunities.providerLogo', { name: company.name })} className="h-14 w-14 rounded-xl border border-[#E5E2D9] object-contain" /> : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#2B362E]/10"><BriefcaseBusiness className="h-6 w-6 text-[#2B362E]" strokeWidth={1.75} aria-hidden="true" /></div>}
                <h1 className="section-title" dir="auto">{company.name}</h1>
              </header>
              <div><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyInfo.overview')}</h2><p className="mt-2 max-w-prose whitespace-pre-line text-sm leading-relaxed text-[#1C221E]/75" dir="auto">{company.description || company.about || company.overview || t('companyInfo.noOverview')}</p></div>
              {(providerLocation || email || phone || website) && <dl className="grid gap-4 text-sm sm:grid-cols-2">
                {providerLocation && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.location')}</dt><dd className="mt-1" dir="auto">{providerLocation}</dd></div>}
                {email && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.email')}</dt><dd className="mt-1 break-all" dir="auto"><a className="underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" href={`mailto:${email}`}>{email}</a></dd></div>}
                {phone && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.phone')}</dt><dd className="mt-1" dir="auto">{phone}</dd></div>}
                {website && <div><dt className="font-semibold text-[#2B362E]">{t('companyInfo.website')}</dt><dd className="mt-1 break-all" dir="auto"><a className="underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" href={websiteUrl} target="_blank" rel="noopener noreferrer">{website}</a></dd></div>}
              </dl>}
            </section>
            <section className="space-y-6"><h2 className="section-title">{t('companyInfo.opportunities')}</h2>
              <div className="grid gap-6 sm:grid-cols-2">{opportunities.map((opportunity) => <article key={opportunity.id} className="surface-card space-y-4"><span className="rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs">{t(opportunity.provider_type === 'course_provider' ? 'provider.course' : 'provider.internship')}</span><h3 className="text-lg font-semibold text-[#2B362E]" dir="auto">{opportunity.title}</h3><p className="line-clamp-3 text-sm leading-relaxed text-[#1C221E]/75" dir="auto">{opportunity.description}</p><Link className="button-secondary" to={`/opportunities/${opportunity.id}`} state={{ opportunity }}>{t('opportunities.viewDetails')}</Link></article>)}</div>
            </section>
          </>}
  </main>;
}
