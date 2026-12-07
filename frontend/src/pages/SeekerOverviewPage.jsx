import { useEffect, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Check, Circle, Sparkles, UserRoundCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useOutletContext } from 'react-router-dom';
import Button from '../components/Button';
import IconBadge from '../components/IconBadge';
import { hasActivePro, openBilling, profileChecklist, profileCompleteness } from '../utils/seekerProfile';
import api from '../api/axios';
import { getApiData, getApiItems } from '../utils/apiResponse';

export default function SeekerOverviewPage() {
  const { t, i18n } = useTranslation();
  const { profile, profileLoading, profileError, reloadProfile } = useOutletContext();
  const score = profile ? profileCompleteness(profile) : 0;
  const formatNumber = (number) => new Intl.NumberFormat(i18n.language).format(number);
  const [internships, setInternships] = useState([]);
  const [courses, setCourses] = useState([]);
  const [opportunitiesLoading, setOpportunitiesLoading] = useState(true);
  const [opportunitiesError, setOpportunitiesError] = useState(false);
  const [opportunitiesAttempt, setOpportunitiesAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setOpportunitiesLoading(true);
    setOpportunitiesError(false);
    Promise.all([
      api.get('/opportunities', { signal: controller.signal, params: { provider_type: 'internship_provider' } }),
      api.get('/opportunities', { signal: controller.signal, params: { provider_type: 'course_provider' } }),
    ]).then(([internshipResponse, courseResponse]) => {
      if (controller.signal.aborted) return;
      const internshipItems = getApiItems(getApiData(internshipResponse));
      const featuredInternships = [];
      const universityInternship = internshipItems.find((item) => item.is_university_requirement);
      const openInternship = internshipItems.find((item) => !item.is_university_requirement);
      if (universityInternship) featuredInternships.push(universityInternship);
      if (openInternship) featuredInternships.push(openInternship);
      for (const item of internshipItems) {
        if (featuredInternships.length === 3) break;
        if (!featuredInternships.some((featured) => featured.id === item.id)) featuredInternships.push(item);
      }
      setInternships(featuredInternships);
      setCourses(getApiItems(getApiData(courseResponse)).slice(0, 3));
    }).catch(() => { if (!controller.signal.aborted) setOpportunitiesError(true); })
      .finally(() => { if (!controller.signal.aborted) setOpportunitiesLoading(false); });
    return () => controller.abort();
  }, [opportunitiesAttempt]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="section-title">{t('seeker.navigation.overview')}</h1>
        {profile?.name && <p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('seeker.overview.welcome', { name: profile.name })}</p>}
      </header>
      <section className="space-y-4" aria-labelledby="internships-title">
        <div className="flex flex-wrap items-center justify-between gap-4"><h2 id="internships-title" className="text-xl font-semibold text-[#2B362E]">{t('seeker.overview.internships')}</h2><Link className="button-secondary" to="/seeker/jobs?type=internship">{t('seeker.overview.viewAllInternships')}</Link></div>
        <OpportunityPreview items={internships} loading={opportunitiesLoading} error={opportunitiesError} onRetry={() => setOpportunitiesAttempt((value) => value + 1)} t={t} />
      </section>
      <section className="space-y-4" aria-labelledby="courses-title">
        <div className="flex flex-wrap items-center justify-between gap-4"><h2 id="courses-title" className="text-xl font-semibold text-[#2B362E]">{t('seeker.overview.courses')}</h2><Link className="button-secondary" to="/seeker/jobs?type=course">{t('seeker.overview.viewAllCourses')}</Link></div>
        <OpportunityPreview items={courses} loading={opportunitiesLoading} error={opportunitiesError} onRetry={() => setOpportunitiesAttempt((value) => value + 1)} t={t} />
      </section>
      {profileLoading && !profile ? (
        <div className="grid gap-6 lg:grid-cols-3" aria-busy="true" aria-label={t('common.loading')}>
          <div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60 lg:col-span-2" />
          <div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" />
        </div>
      ) : profileError ? (
        <div className="surface-card space-y-4"><p role="alert">{t('seeker.profile.loadError')}</p><Button onClick={() => reloadProfile()}>{t('seeker.retry')}</Button></div>
      ) : profile && (
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="surface-card flex flex-col justify-between lg:col-span-2">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <IconBadge icon={UserRoundCheck} />
                  <h2 className="text-base font-semibold text-[#2B362E] sm:text-lg">{t('seeker.overview.strength')}</h2>
                </div>
                <span className="text-2xl font-semibold tabular-nums text-[#2B362E]">{new Intl.NumberFormat(i18n.language, { style: 'percent' }).format(score / 100)}</span>
              </div>
              <div role="progressbar" aria-label={t('seeker.overview.strength')} aria-valuenow={score}
                className="mt-4 h-2 overflow-hidden rounded-full bg-[#E5E2D9]">
                <div style={{ width: `${score}%` }} className="h-full rounded-full bg-[#2B362E]" />
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2">
                {profileChecklist(profile).map(({ key, complete }) => {
                  const Icon = complete ? Check : Circle;
                  return <li key={key} className="flex items-center gap-2 text-xs text-[#1C221E]/80">
                    <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span className="sr-only">{t(complete ? 'seeker.overview.complete' : 'seeker.overview.missing')}</span>
                    {t(`seeker.overview.checklist.${key}`)}
                  </li>;
                })}
              </ul>
            </div>
            <Link className="button-secondary mt-6 self-start" to="/seeker/profile">{t('seeker.overview.edit')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link>
          </section>
          <section className="surface-card flex flex-col justify-between">
            <div>
              <IconBadge icon={Sparkles} tone="bronze" />
              <h2 className="mt-4 text-base font-semibold text-[#2B362E]">{t('seeker.overview.quota')}</h2>
              <p className="mt-2 inline-flex rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-sm tabular-nums text-[#2B362E]">
                {hasActivePro(profile) ? t('seeker.overview.unlimited') : t('seeker.overview.remaining', { remaining: formatNumber(profile.free_ai_uses_remaining ?? 0) })}
              </p>
            </div>
            <div className="mt-6"><Button variant="secondary" onClick={openBilling}>{t('billing.title')}</Button></div>
          </section>
        </div>
      )}
    </div>
  );
}

function OpportunityPreview({ items, loading, error, onRetry, t }) {
  if (loading) return <div className="grid gap-6 md:grid-cols-3" aria-busy="true" aria-label={t('common.loading')}><div className="surface-card h-32 animate-pulse bg-[#E5E2D9]/60" /><div className="surface-card h-32 animate-pulse bg-[#E5E2D9]/60" /><div className="surface-card h-32 animate-pulse bg-[#E5E2D9]/60" /></div>;
  if (error) return <div className="surface-card space-y-4"><p role="alert">{t('opportunities.loadError')}</p><Button onClick={onRetry}>{t('seeker.retry')}</Button></div>;
  if (!items.length) return <div className="surface-card flex items-center gap-4"><BriefcaseBusiness className="h-6 w-6 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p className="text-sm">{t('opportunities.emptyTitle')}</p></div>;
  return <div className="grid gap-6 md:grid-cols-3">{items.map((item) => <Link key={item.id} to={`/seeker/opportunities/${item.id}`} state={{ opportunity: item }} className="surface-card block transition-colors duration-150 hover:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2"><h3 className="text-base font-semibold text-[#2B362E]" dir="auto">{item.title}</h3><p className="mt-2 text-sm text-[#1C221E]/75" dir="auto">{item.company?.name}</p>{item.is_university_requirement && <span className="mt-4 inline-block rounded-full border border-[#E6D7C8] bg-[#F5EFEA] px-3 py-1 text-xs text-[#8E6B4D]">{t('opportunities.universityRequirement')}</span>}</Link>)}</div>;
}
