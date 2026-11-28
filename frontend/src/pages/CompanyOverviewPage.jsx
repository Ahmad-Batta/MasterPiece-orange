import { useEffect, useState } from 'react';
import { BriefcaseBusiness, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import IconBadge from '../components/IconBadge';
import ProfileAvatar from '../components/ProfileAvatar';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { hasActivePro, openBilling } from '../utils/seekerProfile';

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
        const posts = nextStats.applicants_per_job || [];
        const pages = await Promise.all(posts.map((post) => api.get(`/company/jobs/${post.job_post_id}/applicants`, { params: { sort: 'latest' }, signal: controller.signal }).then((response) => getApiItems(getApiData(response))).catch(() => [])));
        if (!controller.signal.aborted) setRecent(pages.flat().sort((a, b) => new Date(b.applied_at) - new Date(a.applied_at)).slice(0, 5));
      })
      .catch((reason) => { if (reason.code !== 'ERR_CANCELED') setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);

  const verification = profile?.verification_status || 'unverified';
  return <section className="space-y-8">
    <header className="flex items-center gap-4"><IconBadge icon={BriefcaseBusiness} large /><div><h1 className="section-title">{t('companyOverview.title')}</h1><p className="mt-1 text-sm text-[#1C221E]/70">{t('companyOverview.intro')}</p></div></header>
    {loading ? <div className="grid gap-6 sm:grid-cols-3" role="status" aria-label={t('common.loading')}>{[0, 1, 2].map((key) => <div key={key} className="surface-card animate-pulse"><div className="h-12 w-12 rounded-2xl bg-[#E5E2D9]/60" /><div className="mt-4 h-8 w-1/2 rounded-lg bg-[#E5E2D9]/60" /></div>)}</div>
      : error ? <div className="surface-card" role="alert"><p>{t('companyOverview.loadError')}</p><Button className="mt-4" onClick={() => setRetry((value) => value + 1)}>{t('companyApplicants.retry')}</Button></div>
        : <>
          <div className={`surface-card flex flex-wrap items-center gap-4 ${verification === 'verified' ? 'border-[#BBF7D0] bg-[#F0FDF4]' : 'border-[#E6D7C8] bg-[#F5EFEA]'}`}><IconBadge icon={ShieldCheck} large tone={verification === 'verified' ? 'olive' : 'bronze'} /><div className="min-w-0 flex-1"><h2 className="font-semibold text-[#2B362E]">{t(`companyOverview.verification.${verification}`)}</h2><p className="mt-1 text-sm text-[#1C221E]/75">{t(`companyOverview.verificationHint.${verification}`)}</p></div><Link className="button-secondary" to="/company/profile">{t('companyOverview.viewProfile')}</Link></div>
          <div className="grid gap-6 sm:grid-cols-3"><div className="surface-card flex items-center gap-4"><IconBadge icon={BriefcaseBusiness} large /><div><p className="text-xs text-[#1C221E]/70">{t('companyOverview.activeJobs')}</p><strong className="text-2xl tabular-nums text-[#2B362E]">{stats?.active_jobs ?? 0}</strong></div></div><div className="surface-card flex items-center gap-4"><IconBadge icon={Users} large tone="bronze" /><div><p className="text-xs text-[#1C221E]/70">{t('companyOverview.applicants')}</p><strong className="text-2xl tabular-nums text-[#2B362E]">{stats?.total_applicants ?? 0}</strong></div></div><button type="button" className="surface-card flex cursor-pointer items-center gap-4 text-start transition-colors hover:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" onClick={openBilling}><IconBadge icon={Sparkles} large tone="bronze" /><div><p className="text-xs text-[#1C221E]/70">{t('companyOverview.quota')}</p><strong className="text-2xl tabular-nums text-[#2B362E]">{hasActivePro(profile) ? t('companyOverview.unlimited') : profile?.free_ai_uses_remaining ?? 0}</strong></div></button></div>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]"><section className="surface-card space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOverview.recent')}</h2><Link className="button-secondary" to="/company/applicants">{t('companyOverview.reviewApplicants')}</Link></div>{recent.length ? <div className="divide-y divide-[#E5E2D9]">{recent.map((item) => <div key={item.id} className="flex items-center gap-3 py-4"><ProfileAvatar src={item.candidate?.image_url} name={item.candidate?.name} className="h-12 w-12" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-[#2B362E]" dir="auto">{item.candidate?.name}</p><p className="truncate text-xs text-[#1C221E]/70" dir="auto">{item.job?.title}</p></div><span className="rounded-full border border-[#E6D7C8] bg-[#F5EFEA] px-3 py-1 text-xs font-semibold tabular-nums text-[#8E6B4D]">{item.match_percentage == null ? '—' : `${item.match_percentage}%`}</span></div>)}</div> : <p className="text-sm text-[#1C221E]/70">{t('companyOverview.noApplicants')}</p>}</section><aside className="surface-card flex flex-col gap-4"><IconBadge icon={Sparkles} large tone="bronze" /><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOverview.quickActions')}</h2><Link className="button-primary" to="/company/jobs">{t('companyOverview.postJob')}</Link><Link className="button-secondary" to="/company/applicants">{t('companyOverview.reviewApplicants')}</Link></aside></div>
        </>}
  </section>;
}
