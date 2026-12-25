import { useEffect, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Check, Circle, Sparkles, UserRoundCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useOutletContext } from 'react-router-dom';
import Button from '../components/Button';
import IconBadge from '../components/IconBadge';
import OpportunityCardInfo from '../components/OpportunityCardInfo';
import { hasActivePro, openBilling, profileChecklist, profileCompleteness } from '../utils/seekerProfile';
import api from '../api/axios';
import { getApiData, getApiItems } from '../utils/apiResponse';
import useAcademicMatches from '../utils/useAcademicMatches';
import useSavedOpportunities from '../utils/useSavedOpportunities';
import BookmarkButton from '../components/BookmarkButton';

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
  const [currentPath, setCurrentPath] = useState(null);
  const academicMatches = useAcademicMatches([...internships, ...courses]);
  const bookmarks = useSavedOpportunities([...internships, ...courses], true);

  useEffect(() => {
    const controller = new AbortController();
    setOpportunitiesLoading(true);
    setOpportunitiesError(false);
    setInternships([]);
    setCourses([]);
    async function loadOpportunities() {
      const [academicResponse, pathsResponse] = await Promise.all([
        api.get('/seeker/academic-profile', { signal: controller.signal }),
        api.get('/career-paths', { signal: controller.signal }),
      ]);
      const pathId = getApiData(academicResponse).target_career_path_id;
      const path = getApiItems(getApiData(pathsResponse)).find((item) => String(item.id) === String(pathId));
      if (controller.signal.aborted) return;
      setCurrentPath(path || null);
      if (!path) return;
      const [internshipResponse, courseResponse] = await Promise.all([
        api.get('/opportunities', { signal: controller.signal, params: { provider_type: 'internship_provider', career_path: path.slug } }),
        api.get('/opportunities', { signal: controller.signal, params: { provider_type: 'course_provider', career_path: path.slug } }),
      ]);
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
    }
    loadOpportunities().catch(() => { if (!controller.signal.aborted) setOpportunitiesError(true); })
      .finally(() => { if (!controller.signal.aborted) setOpportunitiesLoading(false); });
    return () => controller.abort();
  }, [opportunitiesAttempt]);

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E5E2D9] pb-4">
        {profile?.name && <p className="mb-1 text-xs font-semibold text-[#8E6B4D]">{t('seeker.navigation.overview')}</p>}
        <h1 className="section-title">{profile?.name ? t('seeker.overview.welcome', { name: profile.name }) : t('seeker.navigation.overview')}</h1>
        <p className="mt-1 max-w-prose text-sm text-[#1C221E]/70">{t('workspaceOverview.subtitle')}</p>
        {!opportunitiesLoading && !opportunitiesError && currentPath && <p className="mt-2 text-sm font-medium text-[#2B362E]">{t('opportunities.currentPath', { path: i18n.language === 'ar' ? currentPath.name_ar : currentPath.name_en })}</p>}
      </header>
      {profileLoading && !profile ? (
        <div className="grid gap-6 lg:grid-cols-3" aria-busy="true" aria-label={t('common.loading')}>
          <div className="surface-card state-skeleton h-56 lg:col-span-2" />
          <div className="surface-card state-skeleton h-56" />
        </div>
      ) : profileError ? (
        <div className="surface-card space-y-4"><p role="alert">{t('seeker.profile.loadError')}</p><Button onClick={() => reloadProfile()}>{t('seeker.retry')}</Button></div>
      ) : profile && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
          <section className="surface-card flex flex-col self-start">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <IconBadge icon={UserRoundCheck} compact />
                  <h2 className="text-base font-semibold text-[#2B362E] sm:text-lg">{t('seeker.overview.strength')}</h2>
                </div>
                <bdi dir="ltr" className="text-2xl font-semibold tabular-nums text-[#2B362E]">{new Intl.NumberFormat(i18n.language, { style: 'percent' }).format(score / 100)}</bdi>
              </div>
              <div role="progressbar" aria-label={t('seeker.overview.strength')} aria-valuenow={score}
                className="progress-track mt-4">
                <div style={{ width: `${score}%` }} className="progress-fill" />
              </div>
              <ul className="mt-4 grid gap-x-4 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
                {profileChecklist(profile).map(({ key, complete }) => {
                  const Icon = complete ? Check : Circle;
                  return <li key={key} className="flex items-center gap-2 text-sm text-[#1C221E]/80">
                    <Icon className={`h-4 w-4 shrink-0 ${complete ? 'text-[#15803D]' : 'text-[#1C221E]/45'}`} strokeWidth={1.75} aria-hidden="true" />
                    <span className="sr-only">{t(complete ? 'seeker.overview.complete' : 'seeker.overview.missing')}</span>
                    {t(`seeker.overview.checklist.${key}`)}
                  </li>;
                })}
              </ul>
            </div>
            <Link className="button-secondary mt-4 self-end" to="/seeker/profile">{t('seeker.overview.edit')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link>
          </section>
          <section className="surface-card flex flex-col self-start">
            <div>
              <div className="flex items-center gap-3"><IconBadge icon={Sparkles} tone="bronze" compact /><h2 className="text-base font-semibold text-[#2B362E] sm:text-lg">{t('seeker.overview.quota')}</h2></div>
              {hasActivePro(profile)
                ? <p className="mt-4 text-xl font-semibold text-[#2B362E]">{t('seeker.overview.unlimited')}</p>
                : <><p className="mt-4 text-3xl font-semibold tabular-nums text-[#2B362E]"><bdi dir="ltr">{formatNumber(profile.free_ai_uses_remaining ?? 0)}</bdi></p><p className="text-sm text-[#1C221E]/70">{t('workspaceOverview.aiRemainingLabel')}</p></>}
            </div>
            <div className="mt-4"><Button variant="secondary" onClick={openBilling}>{t('billing.title')}</Button></div>
          </section>
        </div>
      )}
      <section className="space-y-4" aria-labelledby="internships-title">
        <div className="section-heading"><h2 id="internships-title" className="section-title">{t('seeker.overview.internships')}</h2><Link className="button-secondary" to="/seeker/trainings">{t('seeker.overview.viewAllInternships')}</Link></div>
        <OpportunityPreview items={internships} matches={academicMatches} bookmarks={bookmarks} path={currentPath} loading={opportunitiesLoading} error={opportunitiesError} onRetry={() => setOpportunitiesAttempt((value) => value + 1)} t={t} />
      </section>
      <section className="space-y-4" aria-labelledby="courses-title">
        <div className="section-heading"><h2 id="courses-title" className="section-title">{t('seeker.overview.courses')}</h2><Link className="button-secondary" to="/seeker/course-offerings">{t('seeker.overview.viewAllCourses')}</Link></div>
        <OpportunityPreview items={courses} matches={academicMatches} bookmarks={bookmarks} path={currentPath} loading={opportunitiesLoading} error={opportunitiesError} onRetry={() => setOpportunitiesAttempt((value) => value + 1)} t={t} />
      </section>
    </div>
  );
}

function OpportunityPreview({ items, matches, bookmarks, path, loading, error, onRetry, t }) {
  if (loading) return <div className="grid gap-6 md:grid-cols-3" aria-busy="true" aria-label={t('common.loading')}><div className="surface-card state-skeleton h-32" /><div className="surface-card state-skeleton h-32" /><div className="surface-card state-skeleton h-32" /></div>;
  if (error) return <div className="surface-card space-y-4"><p role="alert">{t('opportunities.loadError')}</p><Button onClick={onRetry}>{t('seeker.retry')}</Button></div>;
  if (!items.length) return <div className="empty-state"><BriefcaseBusiness className="h-6 w-6 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p>{t(path ? 'opportunities.personalizedEmpty' : 'opportunities.choosePath')}</p><div className="flex flex-wrap justify-center gap-3">{!path && <Link className="button-secondary" to="/seeker/courses">{t('opportunities.selectPath')}</Link>}<Link className="button-primary" to="/seeker/explore">{t('seeker.navigation.explore')}</Link></div></div>;
  return <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{items.map((item) => <article key={item.id} className="surface-card flex h-full flex-col gap-4">
    <div className="flex justify-end"><BookmarkButton id={item.id} saved={bookmarks.savedIds.includes(item.id)} disabled={!bookmarks.ready} pending={bookmarks.pending.includes(item.id)} onToggle={bookmarks.toggle} /></div>
    <Link to={`/seeker/opportunities/${item.id}?return=${encodeURIComponent('/seeker/dashboard')}`} state={{ opportunity: item, from: '/seeker/dashboard' }} className="group flex flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]"><OpportunityCardInfo item={item} academicMatch={matches[item.id]} compact /></Link>
  </article>)}</div>;
}
