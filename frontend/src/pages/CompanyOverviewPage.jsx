import { displayLocale, displayNumber, displayDate } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { BriefcaseBusiness, CalendarDays, ChartNoAxesCombined, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import InsightBars from '../components/InsightBars';
import IconBadge from '../components/IconBadge';
import ProfileAvatar from '../components/ProfileAvatar';
import StatusPill from '../components/StatusPill';
import { getApiData, getApiItems } from '../utils/apiResponse';

function applicationStatusTone(status) {
  if (status === 'Offered' || status === 'Accepted') return 'success';
  if (status === 'Rejected') return 'error';
  if (status === 'Shortlisted' || status === 'Interview Scheduled' || status === 'Interview' || status === 'Pending' || status === 'pending') return 'warning';
  return 'neutral';
}

export default function CompanyOverviewPage() {
  const { t, i18n } = useTranslation();
  const number = new Intl.NumberFormat(displayLocale(i18n.language));
  const { profile, profileLoading, profileError, reloadProfile } = useOutletContext();
  const courses = profile?.provider_type === 'course_provider';
  const training = profile?.provider_type === 'internship_provider';
  const [courseStats, setCourseStats] = useState(null);
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (profileLoading || profileError) return;
    const controller = new AbortController();
    setLoading(true); setError(false);
    const options = { signal: controller.signal };
    const analytics = courses ? api.get('/company/analytics', { ...options, params: { period: 'all' } }) : null;
    Promise.all([api.get('/company/stats', options), analytics])
      .then(async ([statsResponse, analyticsResponse]) => {
        if (controller.signal.aborted) return;
        if (courses) {
          const summary = getApiData(analyticsResponse);
          if (summary.provider_type !== 'course_provider') {
            setError(true);
            return;
          }
          setCourseStats(summary);
        }
        const nextStats = getApiData(statsResponse);
        setStats(nextStats);
        const posts = (nextStats.applicants_per_job || []).filter((post) => Number(post.applicants_count) > 0);
        const pages = await Promise.all(posts.map((post) => api.get(`/company/jobs/${post.job_post_id}/applicants`, { params: { sort: 'latest' }, signal: controller.signal }).then((response) => getApiItems(getApiData(response))).catch(() => [])));
        if (!controller.signal.aborted) setRecent(pages.flat().sort((a, b) => new Date(b.applied_at) - new Date(a.applied_at)).slice(0, 5));
      })
      .catch((reason) => { if (reason.code !== 'ERR_CANCELED') setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry, courses, profileLoading, profileError]);

  function retryLoading() {
    reloadProfile();
    setRetry((value) => value + 1);
  }

  const verification = profile?.verification_status || 'unverified';
  let providerKey = 'provider.selectType';
  if (courses) providerKey = 'provider.course';
  if (training) providerKey = 'provider.internship';
  const chartPosts = (stats?.applicants_per_job || []).slice(0, 5);
  const highestCount = Math.max(1, ...chartPosts.map((post) => Number(post.applicants_count) || 0));
  const applicationCount = Number(stats?.total_applicants) || 0;
  const shortlistedCount = Number(stats?.shortlisted_count) || 0;
  const interviewCount = Number(stats?.interview_count) || 0;
  const shortlistRate = applicationCount ? Math.round(shortlistedCount / applicationCount * 100) : 0;
  const hasApplications = courses ? courseStats?.total > 0 : applicationCount > 0;
  const recentLabel = courses ? 'companyOverview.recentEnrollments' : 'companyOverview.recent';
  let emptyLabel = hasApplications ? 'companyOverview.recentUnavailable' : 'companyOverview.noApplicants';
  if (courses) emptyLabel = hasApplications ? 'companyOverview.enrollmentsUnavailable' : 'companyOverview.noEnrollments';
  const reviewLabel = courses ? 'companyOverview.viewEnrollments' : 'companyOverview.reviewApplicants';
  const popularCourses = (courseStats?.popular || []).map((post) => ({
    key: post.post_id,
    label: post.title,
    count: Number(post.total),
  }));
  const courseRevenue = stats?.course_revenue;
  const promotionSpend = stats?.featured_promotion_spend;
  const grossRevenue = Number(courseRevenue?.gross_amount) || 0;
  const companyShare = Number(courseRevenue?.company_share) || 0;
  const platformShare = Number(courseRevenue?.platform_share) || 0;
  const formatJod = (amount) => `${displayNumber(amount || 0, i18n.language, 3)} JOD`;
  const applicationActivity = [
    { label: t('companyOverview.applicants'), count: applicationCount },
    { label: t('companyOverview.shortlisted'), count: shortlistedCount },
    { label: t('companyOverview.interviews'), count: interviewCount },
  ];
  return <section className="space-y-5">
    <header className="flex items-center gap-3"><IconBadge icon={BriefcaseBusiness} /><div><h1 className="section-title">{t('companyOverview.title')}</h1><p className="text-sm text-[#1C221E]/70">{t(courses ? 'companyOverview.courseIntro' : 'companyOverview.intro')}</p></div></header>
    {profileLoading || (loading && !profileError) ? <div className="grid gap-6 sm:grid-cols-3" role="status" aria-label={t('common.loading')}>{[0, 1, 2].map((key) => <div key={key} className="surface-card animate-pulse"><div className="h-12 w-12 rounded-2xl bg-[#E5E2D9]/60" /><div className="mt-4 h-8 w-1/2 rounded-lg bg-[#E5E2D9]/60" /></div>)}</div>
      : error || profileError || (courses && !courseStats) ? <div className="surface-card" role="alert"><p>{t('companyOverview.loadError')}</p><Button className="mt-4" onClick={retryLoading}>{t('companyApplicants.retry')}</Button></div>
        : <>
          <div className={`surface-card px-5 py-3 ${verification === 'verified' ? 'border-[#BBF7D0] bg-[#F0FDF4]' : 'border-[#E6D7C8] bg-[#F5EFEA]'}`}>
            <div className="flex flex-wrap items-center gap-3"><IconBadge icon={ShieldCheck} tone={verification === 'verified' ? 'olive' : 'bronze'} /><div className="min-w-0 flex-1"><h2 className="font-semibold text-[#2B362E]">{t(`companyOverview.verification.${verification}`, { defaultValue: t('companyOverview.verification.unverified') })}</h2><p className="text-sm text-[#1C221E]/75">{t(`companyOverview.verificationHint.${verification}`, { defaultValue: t('companyOverview.verificationHint.unverified') })}</p><p className="text-xs text-[#1C221E]/75">{t('companyOverview.providerType')}: {t(providerKey)}{courses && <> · {t('companyOverview.courseShare')} <bdi dir="ltr">{displayNumber(20, i18n.language)}%</bdi></>}</p></div><Link className="button-secondary w-full justify-center sm:w-auto" to="/company/profile">{t('companyOverview.viewProfile')}</Link></div>
            {training && <p className="mt-2 border-t border-[#E5E2D9] pt-2 text-sm leading-relaxed text-[#2B362E]">{t('provider.trainingFree')}</p>}
          </div>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            <div className="surface-card flex min-w-0 items-start gap-4"><IconBadge icon={BriefcaseBusiness} /><div className="min-w-0"><p className="metric-label text-sm text-[#1C221E]/70">{t(courses ? 'companyAnalytics.activeCourses' : 'companyOverview.activeJobs')}</p><strong className="block text-2xl tabular-nums text-[#2B362E]"><bdi dir="ltr">{number.format(courses ? courseStats.active : stats?.active_jobs ?? 0)}</bdi></strong></div></div>
            <div className="surface-card flex min-w-0 items-start gap-4"><IconBadge icon={Users} tone="bronze" /><div className="min-w-0"><p className="metric-label text-sm text-[#1C221E]/70">{t(courses ? 'companyAnalytics.enrollments' : 'companyOverview.applicants')}</p><strong className="block text-2xl tabular-nums text-[#2B362E]"><bdi dir="ltr">{number.format(courses ? courseStats.total : applicationCount)}</bdi></strong></div></div>
            {courses ? (
              <div className="surface-card flex min-w-0 items-start gap-4">
                <IconBadge icon={ChartNoAxesCombined} />
                <div className="min-w-0">
                  <p className="metric-label text-sm text-[#1C221E]/70">{t('companyAnalytics.average')}</p>
                  <strong className="block text-2xl tabular-nums text-[#2B362E]">
                    <bdi dir="ltr">{courseStats.average_rating == null ? t('companyAnalytics.noValue') : number.format(courseStats.average_rating)}</bdi>
                  </strong>
                  <p className="text-xs text-[#1C221E]/70">{t('companyAnalytics.reviews')} · <bdi dir="ltr">{number.format(courseStats.reviews_count)}</bdi></p>
                </div>
              </div>
            ) : training && (
              <div className="surface-card flex min-w-0 items-start gap-4"><IconBadge icon={ChartNoAxesCombined} /><div className="min-w-0"><p className="metric-label text-sm text-[#1C221E]/70">{t('companyOverview.averageMatch')}</p><strong className="block text-2xl tabular-nums text-[#2B362E]"><bdi dir="ltr">{number.format(stats?.average_match_percentage ?? 0)}%</bdi></strong><p className="text-xs text-[#1C221E]/70">{t('companyOverview.averageMatchHint')}</p></div></div>
            )}
          </div>
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOverview.businessTitle')}</h2>
              <p className="mt-1 text-sm text-[#1C221E]/70">{t(courses ? 'companyOverview.businessHint' : 'companyOverview.businessHintTraining')}</p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {courses && <>
                <div className="surface-card min-w-0"><p className="metric-label text-sm text-[#1C221E]/70">{t('companyOverview.grossRevenue')} <bdi dir="ltr">{displayNumber(100, i18n.language)}%</bdi></p><strong className="mt-2 block text-2xl tabular-nums text-[#2B362E]"><bdi dir="ltr">{formatJod(courseRevenue?.gross_amount)}</bdi></strong></div>
                <div className="surface-card min-w-0"><p className="metric-label text-sm text-[#1C221E]/70">{t('companyOverview.platformShare')} <bdi dir="ltr">{displayNumber(20, i18n.language)}%</bdi></p><strong className="mt-2 block text-2xl tabular-nums text-[#2B362E]"><bdi dir="ltr">{formatJod(courseRevenue?.platform_share)}</bdi></strong></div>
                <div className="surface-card min-w-0"><p className="metric-label text-sm text-[#1C221E]/70">{t('companyOverview.netEarnings')} <bdi dir="ltr">{displayNumber(80, i18n.language)}%</bdi></p><strong className="mt-2 block text-2xl tabular-nums text-[#2B362E]"><bdi dir="ltr">{formatJod(courseRevenue?.company_share)}</bdi></strong></div>
              </>}
              {training && <>
                <div className="surface-card min-w-0"><p className="metric-label text-sm text-[#1C221E]/70">{t('companyOverview.shortlistRate')}</p><strong className="mt-2 block text-2xl tabular-nums text-[#2B362E]"><bdi dir="ltr">{number.format(shortlistRate)}%</bdi></strong><p className="text-xs text-[#1C221E]/70"><bdi dir="ltr">{number.format(shortlistedCount)} / {number.format(applicationCount)}</bdi> {t('companyOverview.applicationsUnit')}</p></div>
                <div className="surface-card min-w-0"><p className="metric-label flex items-start gap-2 text-sm text-[#1C221E]/70"><CalendarDays className="mt-1 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{t('companyOverview.interviews')}</p><strong className="mt-2 block text-2xl tabular-nums text-[#2B362E]"><bdi dir="ltr">{number.format(interviewCount)}</bdi></strong></div>
              </>}
              <div className="surface-card min-w-0"><p className="metric-label text-sm text-[#1C221E]/70">{t('companyOverview.promotionSpend')}</p><strong className="mt-2 block text-2xl tabular-nums text-[#2B362E]"><bdi dir="ltr">{formatJod(promotionSpend?.amount)}</bdi></strong></div>
            </div>
            {courses && <div className="surface-card space-y-4 p-5">
              <div><h3 className="text-lg font-semibold text-[#2B362E]">{t('companyOverview.revenueChart')}</h3><p className="mt-1 text-sm text-[#1C221E]/70">{t('companyOverview.revenueChartHint')}</p></div>
              <div className="flex h-4 overflow-hidden rounded-full bg-[#E5E2D9]" dir="ltr" role="img" aria-label={t('companyOverview.revenueChartLabel', { company: formatJod(companyShare), platform: formatJod(platformShare) })}>
                <div className="h-full bg-[#2B362E]" style={{ width: `${grossRevenue ? companyShare / grossRevenue * 100 : 0}%` }} />
                <div className="h-full bg-[#A37E5E]" style={{ width: `${grossRevenue ? platformShare / grossRevenue * 100 : 0}%` }} />
              </div>
              <div className="flex flex-wrap gap-6 text-sm"><span className="text-[#2B362E]">● {t('companyOverview.netEarnings')} <bdi dir="ltr">{formatJod(companyShare)}</bdi></span><span className="text-[#A37E5E]">● {t('companyOverview.platformShare')} <bdi dir="ltr">{formatJod(platformShare)}</bdi></span></div>
              {grossRevenue === 0 && <p className="text-sm text-[#1C221E]/70">{t('companyOverview.noCoursePayments')}</p>}
            </div>}
          </section>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
            <section className="surface-card space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold text-[#2B362E]">{t(recentLabel)}</h2><Link className="button-secondary" to="/company/applicants">{t(reviewLabel)}</Link></div>
              {recent.length ? <div className="divide-y divide-[#E5E2D9]">{recent.map((item) => <div key={item.id} className="flex flex-wrap items-center gap-3 py-3">
                <ProfileAvatar src={item.candidate?.image_url} name={item.candidate?.name} className="h-12 w-12 shrink-0" />
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="min-w-0 truncate text-sm font-semibold text-[#2B362E]"><bdi dir="auto">{item.candidate?.name}</bdi></p><StatusPill tone={applicationStatusTone(item.status)}>{item.job?.provider_type === 'course_provider' ? t('companyApplicants.courseEnrollment') : t(`companyApplicants.status.${item.status}`, { defaultValue: t('companyApplicants.statusOther') })}</StatusPill></div><p className="truncate text-xs text-[#1C221E]/70"><bdi dir="auto">{item.job?.title}</bdi></p><p className="text-xs text-[#1C221E]/70">{t('applicantDetails.submittedAt')} <bdi>{displayDate(item.applied_at, i18n.language) || t('applicantDetails.notProvided')}</bdi></p></div>
                <Link className="button-secondary ms-auto" to={`/company/applicants/${item.id}`} state={{ from: '/company/dashboard' }}>{t('applicantDetails.view')}</Link>
              </div>)}</div> : <div className="flex flex-col items-center gap-3 py-4 text-center"><Users className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p className="text-sm text-[#1C221E]/70">{t(emptyLabel)}</p><Link className="button-primary" to={hasApplications ? '/company/applicants' : '/company/jobs'}>{t(hasApplications ? reviewLabel : 'companyOverview.postJob')}</Link></div>}
            </section>
            <aside className="surface-card flex flex-col gap-3 self-start p-5"><div className="flex items-center gap-3"><IconBadge icon={Sparkles} tone="bronze" /><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOverview.quickActions')}</h2></div><Link className="button-primary" to="/company/jobs">{t('companyOverview.postJob')}</Link><Link className="button-secondary" to="/company/applicants">{t(reviewLabel)}</Link></aside>
          </div>
          {courses && popularCourses.length > 0 && (
            <InsightBars title={t('companyAnalytics.popularCourses')} subtitle={t('companyAnalytics.enrollments')} rows={popularCourses} number={number.format} />
          )}
          {training && <section className="surface-card space-y-4 p-5"><div><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOverview.byOpportunity')}</h2><p className="mt-1 text-sm text-[#1C221E]/70">{t('companyOverview.chartHint')}</p></div>
            {hasApplications && chartPosts.length ? <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3"><h3 className="text-sm font-semibold text-[#2B362E]">{t('companyOverview.applicantChart')}</h3>{chartPosts.map((post) => <div key={post.job_post_id} className="space-y-1"><div className="flex items-center justify-between gap-4 text-sm"><span className="min-w-0 truncate text-[#2B362E]" title={post.title}><bdi dir="auto">{post.title}</bdi></span><span className="shrink-0 tabular-nums"><bdi dir="ltr">{number.format(post.applicants_count)}</bdi></span></div><div className="h-2 overflow-hidden rounded-full bg-[#E5E2D9]" role="img" aria-label={t('companyOverview.applicantBarLabel', { title: post.title, count: post.applicants_count })}><div className="h-full rounded-full bg-[#2B362E]" style={{ width: `${Math.max(0, Math.min(100, Number(post.applicants_count) / highestCount * 100))}%` }} /></div></div>)}</div>
              <div className="space-y-3"><h3 className="text-sm font-semibold text-[#2B362E]">{t('companyOverview.activityChart')}</h3>{applicationActivity.map((item) => <div key={item.label} className="space-y-1"><div className="flex items-center justify-between gap-4 text-sm"><span className="min-w-0 truncate text-[#2B362E]">{item.label}</span><span className="shrink-0 tabular-nums"><bdi dir="ltr">{number.format(item.count)}</bdi></span></div><div className="h-2 overflow-hidden rounded-full bg-[#E5E2D9]" role="img" aria-label={t('companyOverview.activityBarLabel', { label: item.label, count: item.count })}><div className="h-full rounded-full bg-[#2B362E]" style={{ width: `${item.count / applicationCount * 100}%` }} /></div></div>)}</div>
            </div> : <div className="flex flex-col items-center gap-2 py-4 text-center"><ChartNoAxesCombined className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p className="text-sm text-[#1C221E]/70">{t('companyOverview.noChartData')}</p></div>}
          </section>}
        </>}
  </section>;
}

