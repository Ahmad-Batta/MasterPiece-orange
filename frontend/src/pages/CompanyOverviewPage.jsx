import { useEffect, useState } from 'react';
import { BriefcaseBusiness, CalendarDays, ChartNoAxesCombined, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import IconBadge from '../components/IconBadge';
import ProfileAvatar from '../components/ProfileAvatar';
import StatusPill from '../components/StatusPill';
import { getApiData, getApiItems } from '../utils/apiResponse';

function displayDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

function textDirection(value) {
  return /[\u0600-\u06FF]/.test(String(value || '')) ? 'auto' : 'ltr';
}

function applicationStatusTone(status) {
  if (status === 'Offered' || status === 'Accepted') return 'success';
  if (status === 'Rejected') return 'error';
  if (status === 'Shortlisted' || status === 'Interview Scheduled' || status === 'Interview' || status === 'Pending' || status === 'pending') return 'warning';
  return 'neutral';
}

export default function CompanyOverviewPage() {
  const { t } = useTranslation();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(false);
    Promise.all([api.get('/company/profile', { signal: controller.signal }), api.get('/company/stats', { signal: controller.signal })])
      .then(async ([profileResponse, statsResponse]) => {
        const nextStats = getApiData(statsResponse);
        setProfile(getApiData(profileResponse)); setStats(nextStats);
        const posts = (nextStats.applicants_per_job || []).filter((post) => Number(post.applicants_count) > 0);
        const pages = await Promise.all(posts.map((post) => api.get(`/company/jobs/${post.job_post_id}/applicants`, { params: { sort: 'latest' }, signal: controller.signal }).then((response) => getApiItems(getApiData(response))).catch(() => [])));
        if (!controller.signal.aborted) setRecent(pages.flat().sort((a, b) => new Date(b.applied_at) - new Date(a.applied_at)).slice(0, 5));
      })
      .catch((reason) => { if (reason.code !== 'ERR_CANCELED') setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);

  const verification = profile?.verification_status || 'unverified';
  let providerKey = 'provider.selectType';
  if (profile?.provider_type === 'course_provider') providerKey = 'provider.course';
  if (profile?.provider_type === 'internship_provider') providerKey = 'provider.internship';
  const chartPosts = (stats?.applicants_per_job || []).slice(0, 5);
  const highestCount = Math.max(1, ...chartPosts.map((post) => Number(post.applicants_count) || 0));
  const applicationCount = Number(stats?.total_applicants) || 0;
  const shortlistedCount = Number(stats?.shortlisted_count) || 0;
  const interviewCount = Number(stats?.interview_count) || 0;
  const shortlistRate = applicationCount ? Math.round(shortlistedCount / applicationCount * 100) : 0;
  const hasApplications = applicationCount > 0;
  const courseRevenue = stats?.course_revenue;
  const promotionSpend = stats?.featured_promotion_spend;
  const grossRevenue = Number(courseRevenue?.gross_amount) || 0;
  const companyShare = Number(courseRevenue?.company_share) || 0;
  const platformShare = Number(courseRevenue?.platform_share) || 0;
  const formatJod = (amount) => `${Number(amount || 0).toFixed(3)} JOD`;
  const applicationActivity = [
    { label: t('companyOverview.applicants'), count: applicationCount },
    { label: t('companyOverview.shortlisted'), count: shortlistedCount },
    { label: t('companyOverview.interviews'), count: interviewCount },
  ];
  return <section className="space-y-5">
    <header className="flex items-center gap-3"><IconBadge icon={BriefcaseBusiness} /><div><h1 className="section-title">{t('companyOverview.title')}</h1><p className="text-sm text-[#1C221E]/70">{t('companyOverview.intro')}</p></div></header>
    {loading ? <div className="grid gap-6 sm:grid-cols-3" role="status" aria-label={t('common.loading')}>{[0, 1, 2].map((key) => <div key={key} className="surface-card animate-pulse"><div className="h-12 w-12 rounded-2xl bg-[#E5E2D9]/60" /><div className="mt-4 h-8 w-1/2 rounded-lg bg-[#E5E2D9]/60" /></div>)}</div>
      : error ? <div className="surface-card" role="alert"><p>{t('companyOverview.loadError')}</p><Button className="mt-4" onClick={() => setRetry((value) => value + 1)}>{t('companyApplicants.retry')}</Button></div>
        : <>
          <div className={`surface-card px-5 py-3 ${verification === 'verified' ? 'border-[#BBF7D0] bg-[#F0FDF4]' : 'border-[#E6D7C8] bg-[#F5EFEA]'}`}>
            <div className="flex flex-wrap items-center gap-3"><IconBadge icon={ShieldCheck} tone={verification === 'verified' ? 'olive' : 'bronze'} /><div className="min-w-0 flex-1"><h2 className="font-semibold text-[#2B362E]">{t(`companyOverview.verification.${verification}`, { defaultValue: t('companyOverview.verification.unverified') })}</h2><p className="text-sm text-[#1C221E]/75">{t(`companyOverview.verificationHint.${verification}`, { defaultValue: t('companyOverview.verificationHint.unverified') })}</p><p className="text-xs text-[#1C221E]/75">{t('companyOverview.providerType')}: {t(providerKey)}{profile?.provider_type === 'course_provider' && <> · {t('companyOverview.courseShare')} <bdi dir="ltr">20%</bdi></>}</p></div><Link className="button-secondary w-full justify-center sm:w-auto" to="/company/profile">{t('companyOverview.viewProfile')}</Link></div>
            {profile?.provider_type === 'internship_provider' && <p className="mt-2 border-t border-[#E5E2D9] pt-2 text-sm leading-relaxed text-[#2B362E]">{t('provider.trainingFree')}</p>}
          </div>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            <div className="surface-card flex items-center gap-4 p-5"><IconBadge icon={BriefcaseBusiness} /><div><p className="text-xs text-[#1C221E]/70">{t('companyOverview.activeJobs')}</p><strong className="text-2xl tabular-nums text-[#2B362E]" dir="ltr">{stats?.active_jobs ?? 0}</strong></div></div>
            <div className="surface-card flex items-center gap-4 p-5"><IconBadge icon={Users} tone="bronze" /><div><p className="text-xs text-[#1C221E]/70">{t('companyOverview.applicants')}</p><strong className="text-2xl tabular-nums text-[#2B362E]" dir="ltr">{stats?.total_applicants ?? 0}</strong></div></div>
            <div className="surface-card flex items-center gap-4 p-5"><IconBadge icon={ChartNoAxesCombined} /><div><p className="text-xs text-[#1C221E]/70">{t('companyOverview.averageMatch')}</p><strong className="text-2xl tabular-nums text-[#2B362E]" dir="ltr">{stats?.average_match_percentage ?? 0}%</strong><p className="text-xs text-[#1C221E]/70">{t('companyOverview.averageMatchHint')}</p></div></div>
          </div>
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOverview.businessTitle')}</h2>
              <p className="mt-1 text-sm text-[#1C221E]/70">{t(profile?.provider_type === 'course_provider' ? 'companyOverview.businessHint' : 'companyOverview.businessHintTraining')}</p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {profile?.provider_type === 'course_provider' && <>
                <div className="surface-card p-5"><p className="text-sm text-[#1C221E]/70">{t('companyOverview.grossRevenue')} <bdi dir="ltr">100%</bdi></p><strong className="mt-2 block text-xl tabular-nums text-[#2B362E]" dir="ltr">{formatJod(courseRevenue?.gross_amount)}</strong></div>
                <div className="surface-card p-5"><p className="text-sm text-[#1C221E]/70">{t('companyOverview.platformShare')} <bdi dir="ltr">20%</bdi></p><strong className="mt-2 block text-xl tabular-nums text-[#2B362E]" dir="ltr">{formatJod(courseRevenue?.platform_share)}</strong></div>
                <div className="surface-card p-5"><p className="text-sm text-[#1C221E]/70">{t('companyOverview.netEarnings')} <bdi dir="ltr">80%</bdi></p><strong className="mt-2 block text-xl tabular-nums text-[#2B362E]" dir="ltr">{formatJod(courseRevenue?.company_share)}</strong></div>
              </>}
              <div className="surface-card p-5"><p className="text-sm text-[#1C221E]/70">{t('companyOverview.shortlistRate')}</p><strong className="mt-2 block text-xl tabular-nums text-[#2B362E]" dir="ltr">{shortlistRate}%</strong><p className="text-xs text-[#1C221E]/70"><bdi dir="ltr">{shortlistedCount} / {applicationCount}</bdi> {t('companyOverview.applicationsUnit')}</p></div>
              <div className="surface-card p-5"><p className="flex items-center gap-2 text-sm text-[#1C221E]/70"><CalendarDays className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('companyOverview.interviews')}</p><strong className="mt-2 block text-xl tabular-nums text-[#2B362E]" dir="ltr">{interviewCount}</strong></div>
              <div className="surface-card p-5"><p className="text-sm text-[#1C221E]/70">{t('companyOverview.promotionSpend')}</p><strong className="mt-2 block text-xl tabular-nums text-[#2B362E]" dir="ltr">{formatJod(promotionSpend?.amount)}</strong></div>
            </div>
            {profile?.provider_type === 'course_provider' && <div className="surface-card space-y-4 p-5">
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
              <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOverview.recent')}</h2><Link className="button-secondary" to="/company/applicants">{t('companyOverview.reviewApplicants')}</Link></div>
              {recent.length ? <div className="divide-y divide-[#E5E2D9]">{recent.map((item) => <div key={item.id} className="flex flex-wrap items-center gap-3 py-3">
                <ProfileAvatar src={item.candidate?.image_url} name={item.candidate?.name} className="h-12 w-12 shrink-0" />
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="min-w-0 truncate text-sm font-semibold text-[#2B362E]" dir={textDirection(item.candidate?.name)}>{item.candidate?.name}</p><StatusPill tone={applicationStatusTone(item.status)}>{t(`companyApplicants.status.${item.status}`, { defaultValue: t('companyApplicants.statusOther') })}</StatusPill></div><p className="truncate text-xs text-[#1C221E]/70" dir={textDirection(item.job?.title)}>{item.job?.title}</p><p className="text-xs text-[#1C221E]/70">{t('applicantDetails.submittedAt')} <span dir={item.applied_at ? 'ltr' : 'auto'}>{displayDate(item.applied_at) || t('applicantDetails.notProvided')}</span></p></div>
                <Link className="button-secondary ms-auto" to={`/company/applicants/${item.id}`} state={{ from: '/company/dashboard' }}>{t('applicantDetails.view')}</Link>
              </div>)}</div> : <div className="flex flex-col items-center gap-3 py-4 text-center"><Users className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p className="text-sm text-[#1C221E]/70">{t(hasApplications ? 'companyOverview.recentUnavailable' : 'companyOverview.noApplicants')}</p><Link className="button-primary" to={hasApplications ? '/company/applicants' : '/company/jobs'}>{t(hasApplications ? 'companyOverview.reviewApplicants' : 'companyOverview.postJob')}</Link></div>}
            </section>
            <aside className="surface-card flex flex-col gap-3 self-start p-5"><div className="flex items-center gap-3"><IconBadge icon={Sparkles} tone="bronze" /><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOverview.quickActions')}</h2></div><Link className="button-primary" to="/company/jobs">{t('companyOverview.postJob')}</Link><Link className="button-secondary" to="/company/applicants">{t('companyOverview.reviewApplicants')}</Link></aside>
          </div>
          <section className="surface-card space-y-4 p-5"><div><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOverview.byOpportunity')}</h2><p className="mt-1 text-sm text-[#1C221E]/70">{t('companyOverview.chartHint')}</p></div>
            {hasApplications && chartPosts.length ? <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3"><h3 className="text-sm font-semibold text-[#2B362E]">{t('companyOverview.applicantChart')}</h3>{chartPosts.map((post) => <div key={post.job_post_id} className="space-y-1"><div className="flex items-center justify-between gap-4 text-sm"><span className="min-w-0 truncate text-[#2B362E]" dir="auto" title={post.title}>{post.title}</span><span className="shrink-0 tabular-nums" dir="ltr">{post.applicants_count}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#E5E2D9]" role="img" aria-label={t('companyOverview.applicantBarLabel', { title: post.title, count: post.applicants_count })}><div className="h-full rounded-full bg-[#2B362E]" style={{ width: `${Math.max(0, Math.min(100, Number(post.applicants_count) / highestCount * 100))}%` }} /></div></div>)}</div>
              <div className="space-y-3"><h3 className="text-sm font-semibold text-[#2B362E]">{t('companyOverview.activityChart')}</h3>{applicationActivity.map((item) => <div key={item.label} className="space-y-1"><div className="flex items-center justify-between gap-4 text-sm"><span className="min-w-0 truncate text-[#2B362E]">{item.label}</span><span className="shrink-0 tabular-nums" dir="ltr">{item.count}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#E5E2D9]" role="img" aria-label={t('companyOverview.activityBarLabel', { label: item.label, count: item.count })}><div className="h-full rounded-full bg-[#2B362E]" style={{ width: `${item.count / applicationCount * 100}%` }} /></div></div>)}</div>
            </div> : <div className="flex flex-col items-center gap-2 py-4 text-center"><ChartNoAxesCombined className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p className="text-sm text-[#1C221E]/70">{t('companyOverview.noChartData')}</p></div>}
          </section>
        </>}
  </section>;
}

