import { useEffect, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Check, Circle, Sparkles, UserRoundCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useOutletContext } from 'react-router-dom';
import api from '../api/axios';
import AcademicRecommendations from '../components/AcademicRecommendations';
import Button from '../components/Button';
import IconBadge from '../components/IconBadge';
import JobCard from '../components/JobCard';
import JobCardSkeleton from '../components/JobCardSkeleton';
import PaginationBar from '../components/PaginationBar';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { hasActivePro, openBilling, profileChecklist, profileCompleteness } from '../utils/seekerProfile';

export default function SeekerOverviewPage() {
  const { t, i18n } = useTranslation();
  const { profile, profileLoading, profileError, reloadProfile } = useOutletContext();
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [jobs, setJobs] = useState(null);
  const [jobsError, setJobsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const categoryId = profile?.category_id;

  useEffect(() => {
    setPage(1);
    setJobs(null);
  }, [categoryId]);

  useEffect(() => {
    if (!categoryId) {
      setLoading(false);
      setJobsError(false);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    setJobsError(false);
    api.get('/jobs', { params: { category_id: categoryId, page }, signal: controller.signal })
      .then((response) => { if (!controller.signal.aborted) setJobs(getApiData(response)); })
      .catch(() => { if (!controller.signal.aborted) setJobsError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [categoryId, page, attempt]);

  const score = profile ? profileCompleteness(profile) : 0;
  const formatNumber = (number) => new Intl.NumberFormat(i18n.language).format(number);
  const categoryJobs = getApiItems(jobs);
  let jobsContent;
  if ((profileLoading && !profile) || loading) {
    jobsContent = <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label={t('common.loading')}>
      <JobCardSkeleton /><JobCardSkeleton /><JobCardSkeleton />
    </div>;
  } else if (profileError && !profile) {
    jobsContent = <div className="surface-card space-y-4">
      <p role="alert">{t('seeker.profile.loadError')}</p>
      <Button onClick={() => reloadProfile()}>{t('seeker.retry')}</Button>
    </div>;
  } else if (!categoryId) {
    jobsContent = <div className="surface-card flex flex-col items-center gap-4 text-center">
      <IconBadge icon={BriefcaseBusiness} large />
      <p className="text-sm leading-relaxed">{t('seeker.overview.noCategory')}</p>
      <Link className="button-primary" to="/seeker/profile">{t('seeker.overview.chooseCategory')}</Link>
    </div>;
  } else if (jobsError) {
    jobsContent = <div className="surface-card space-y-4">
      <p role="alert">{t('seeker.overview.jobsError')}</p>
      <Button onClick={() => setAttempt((value) => value + 1)}>{t('seeker.retry')}</Button>
    </div>;
  } else if (categoryJobs.length) {
    jobsContent = <>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {categoryJobs.map((job) => <JobCard key={job.id} job={job} />)}
      </div>
      <PaginationBar page={page} lastPage={jobs?.pagination?.last_page ?? 1} onChange={setPage} />
    </>;
  } else {
    jobsContent = <div className="surface-card flex flex-col items-center gap-4 text-center">
      <IconBadge icon={BriefcaseBusiness} large />
      <p className="text-sm leading-relaxed">{t('seeker.overview.noCategoryJobs')}</p>
      <Link className="button-primary" to="/seeker/jobs">{t('seeker.overview.viewAllJobs')}</Link>
    </div>;
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="section-title">{t('seeker.navigation.overview')}</h1>
        {profile?.name && <p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('seeker.overview.welcome', { name: profile.name })}</p>}
      </header>
      <AcademicRecommendations />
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
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <IconBadge icon={BriefcaseBusiness} />
            <div className="min-w-0">
              <h2 className="section-title">{t('seeker.overview.categoryJobs')}</h2>
              {profile?.category && <p className="mt-1 text-sm text-[#1C221E]/70" dir="auto">{profile.category}</p>}
            </div>
          </div>
          <Link className="button-secondary" to="/seeker/jobs">{t('seeker.overview.viewAllJobs')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link>
        </div>
        {jobsContent}
      </section>
    </div>
  );
}
