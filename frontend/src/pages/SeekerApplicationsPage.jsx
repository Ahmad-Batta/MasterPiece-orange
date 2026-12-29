import { displayNumber, displayDate } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { BriefcaseBusiness, CalendarDays, ClipboardList, ExternalLink, MapPin, Search, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import IconBadge from '../components/IconBadge';
import ProfileAvatar from '../components/ProfileAvatar';
import PaginationBar from '../components/PaginationBar';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { displayCompanyLocation } from '../utils/profileOptions';

const statusStyles = {
  Applied: 'border-[#E6D7C8] bg-[#F5EFEA] text-[#8E6B4D]',
  Pending: 'border-[#E6D7C8] bg-[#F5EFEA] text-[#8E6B4D]',
  pending: 'border-[#E6D7C8] bg-[#F5EFEA] text-[#8E6B4D]',
  Shortlisted: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
  'Interview Scheduled': 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
  Offered: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
  Rejected: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
};

export default function SeekerApplicationsPage() {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ last_page: 1, total: 0 });
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    api.get('/seeker/applications', {
      params: { page, status: status === 'all' ? undefined : status },
      signal: controller.signal,
    }).then((response) => {
      if (controller.signal.aborted) return;
      const payload = getApiData(response);
      const lastPage = payload.pagination?.last_page ?? 1;
      if (page > lastPage) setPage(lastPage);
      setItems(getApiItems(payload));
      setPagination(payload.pagination);
      setSummary(payload.summary);
    }).catch((reason) => { if (reason.code !== 'ERR_CANCELED') setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt, page, status]);

  const date = (value) => displayDate(value, i18n.language) || t('seeker.applications.unknownDate');
  const statusLabel = (value) => t(`seeker.applications.status.${value}`, { defaultValue: value || t('seeker.applications.unknownStatus') });
  const counters = [
    { key: 'total', value: summary.total, Icon: ClipboardList },
    { key: 'review', value: summary.review, Icon: CalendarDays },
    { key: 'shortlisted', value: summary.shortlisted, Icon: Star },
  ];

  return <section className="space-y-6">
    <header className="flex items-center gap-4 border-b border-[#E5E2D9] pb-4"><IconBadge icon={BriefcaseBusiness} compact tone="bronze" /><div><h1 className="section-title">{t('seeker.navigation.applications')}</h1><p className="mt-1 text-sm text-[#1C221E]/70">{t('seeker.applications.intro')}</p></div></header>
    {loading ? <div className="space-y-4" role="status" aria-label={t('common.loading')}><div className="surface-card h-24 animate-pulse bg-[#E5E2D9]/60" /><div className="surface-card h-32 animate-pulse bg-[#E5E2D9]/60" /><div className="surface-card h-32 animate-pulse bg-[#E5E2D9]/60" /></div>
      : error ? <div className="surface-card text-center" role="alert"><p>{t('seeker.applications.loadError')}</p><Button className="mt-4" onClick={() => setAttempt((value) => value + 1)}>{t('seeker.retry')}</Button></div>
        : <>
          <div className="surface-card grid gap-4 sm:grid-cols-3">{counters.map(({ key, value, Icon }) => <div key={key} className="flex items-start gap-3 border-b border-[#E5E2D9] pb-4 last:border-b-0 last:pb-0 sm:border-b-0 sm:border-s sm:pb-0 sm:ps-4 sm:first:border-s-0 sm:first:ps-0"><Icon className="h-5 w-5 shrink-0 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><div><p className="text-xl font-semibold tabular-nums text-[#2B362E]"><bdi dir="ltr">{displayNumber(value ?? 0, i18n.language)}</bdi></p><p className="text-xs text-[#1C221E]/70">{t(`seeker.applications.counters.${key}`)}</p></div></div>)}</div>
          <section className="surface-card" aria-labelledby="applications-history-title">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E2D9] pb-4"><div><h2 id="applications-history-title" className="text-lg font-semibold text-[#2B362E]">{t('seeker.applications.history')}</h2><p className="mt-1 text-sm tabular-nums text-[#1C221E]/70">{t('seeker.applications.resultCount', { count: pagination.total ?? 0 })}</p></div><div><label htmlFor="application-status" className="mb-2 block text-sm font-semibold text-[#2B362E]">{t('common.status')}</label><select id="application-status" className="control-input min-w-40" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="all">{t('seeker.applications.allStatuses')}</option>{['Applied', 'Pending', 'Shortlisted', 'Interview Scheduled', 'Offered', 'Rejected'].map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}</select></div></div>
            {items.length ? <div className="mt-4 divide-y divide-[#E5E2D9]">{items.map((item) => <article key={item.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex min-w-0 flex-wrap items-start gap-3"><ProfileAvatar src={item.job?.company?.image_url || item.job?.company?.logo_url} name={item.job?.company?.name || t('jobs.companyFallback')} className="h-10 w-10 shrink-0 rounded-lg" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="min-w-0 text-sm font-semibold text-[#2B362E]"><bdi dir="auto">{item.job?.title || t('seeker.applications.unavailableJob')}</bdi></h3><span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusStyles[item.status] || 'border-[#E5E2D9] bg-white text-[#2B362E]'}`}>{item.job?.provider_type === 'course_provider' ? t('companyApplicants.courseEnrollment') : statusLabel(item.status)}</span></div><p className="mt-1 text-sm text-[#1C221E]/75"><bdi dir="auto">{item.job?.company?.name || t('jobs.companyFallback')}</bdi></p></div></div>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#1C221E]/70">{item.job?.company?.location && <span className="inline-flex items-center gap-1" dir="auto"><MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{displayCompanyLocation(item.job.company.location, t)}</span>}<span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{t('seeker.applications.appliedDate', { date: date(item.applied_at) })}</span>{item.interview_date && <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{t('seeker.applications.interviewDate', { date: displayDate(item.interview_date, i18n.language, { dateStyle: 'medium', timeStyle: 'short' }) || t('seeker.applications.unknownDate') })}</span>}</div>
              {item.interview_link && <a className="button-secondary mt-3 inline-flex text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2" href={item.interview_link} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('seeker.applications.interviewLink')}</a>}
            </article>)}</div> : <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-6 text-center"><IconBadge icon={Search} large /><h3 className="text-base font-semibold text-[#2B362E]">{t('seeker.applications.emptyTitle')}</h3><p className="text-sm text-[#1C221E]/70">{t('seeker.applications.emptyBody')}</p><div className="flex flex-wrap justify-center gap-3"><Link className="button-primary" to="/seeker/trainings">{t('seeker.navigation.trainings')}</Link><Link className="button-secondary" to="/seeker/profile">{t('seeker.navigation.profile')}</Link></div></div>}
            <div className="mt-6"><PaginationBar page={page} lastPage={pagination.last_page} onChange={setPage} /></div>
          </section>
        </>}
  </section>;
}
