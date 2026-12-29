import OpportunityMedia from '../components/OpportunityMedia';
import { displayLocale, displayNumber, displayDate } from '../utils/displayFormat';
import { localizedSpecialization } from '../utils/opportunitySpecialization';
import { displayCompanyLocation } from '../utils/profileOptions';
import { useEffect, useState } from 'react';
import { ArrowLeft, BriefcaseBusiness, CircleAlert, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useConfirm } from '../components/ConfirmProvider';
import PaginationBar from '../components/PaginationBar';
import ProfileAvatar from '../components/ProfileAvatar';
import StatusPill from '../components/StatusPill';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';

const card = 'min-w-0 rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm';
const button = 'inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#E5E2D9] bg-white px-4 text-sm font-medium text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export default function AdminJobDetailsPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const confirm = useConfirm();
  const { notify } = useToast();
  const returnTo = /^\/admin\/jobs(?:\?|$)/.test(location.state?.returnTo ?? '')
    ? location.state.returnTo : '/admin/jobs';
  const [job, setJob] = useState(null);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/admin/job-posts/${id}`, { params: { applicants_page: page }, signal: controller.signal })
      .then((response) => { setJob(getApiData(response)); setErrorStatus(null); })
      .catch((error) => { if (error.code !== 'ERR_CANCELED') setErrorStatus(error.response?.status ?? 'network'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, page, retry]);

  const refresh = () => { setLoading(true); setErrorStatus(null); setRetry((value) => value + 1); };
  const formatDate = (value) => displayDate(value, i18n.language) || t('admin.jobDetails.notProvided');
  const formatMoney = (value) => new Intl.NumberFormat(displayLocale(i18n.language), { maximumFractionDigits: 2 }).format(Number(value));

  async function changeStatus() {
    if (!job || busy) return;
    const status = job.status === 'active' ? 'closed' : 'active';
    setBusy(true);
    try {
      await api.patch(`/admin/job-posts/${id}`, { status });
      setJob((current) => ({ ...current, status }));
      notify(t(status === 'active' ? 'admin.catalog.jobs.activated' : 'admin.catalog.jobs.closed'));
    } catch {
      notify(t('admin.catalog.actionError'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function removeJob() {
    if (!job || busy) return;
    if (!await confirm(t('admin.catalog.jobs.deleteConfirm', { title: job.title }))) return;
    setBusy(true);
    try {
      const response = await api.delete(`/admin/job-posts/${id}`);
      const result = getApiData(response);
      notify(t(result.closed ? 'admin.catalog.jobs.removedClosed' : 'admin.catalog.jobs.removed'));
      if (result.closed) refresh();
      else navigate(returnTo);
    } catch {
      notify(t('admin.catalog.actionError'), 'error');
    } finally {
      setBusy(false);
    }
  }

  let salary = t('admin.jobDetails.notProvided');
  if (job && (job.salary_min != null || job.salary_max != null)) {
    const amounts = [job.salary_min, job.salary_max].filter((value) => value != null).map(formatMoney);
    salary = amounts.join(' – ');
    if (job.currency) salary += ` ${job.currency}`;
  }

  const facts = job ? [
    ['specialization', localizedSpecialization(job.specialization, t)],
    ['jobType', job.job_type],
    ['workMode', job.work_mode],
    ['location', displayCompanyLocation(job.location, t)],
    ['experience', job.experience_level],
    ['salary', salary],
    ['posted', formatDate(job.created_at)],
    ['updated', formatDate(job.updated_at)],
    ['applicantsCount', new Intl.NumberFormat(displayLocale(i18n.language)).format(job.applicants_count ?? 0)],
  ] : [];

  return <section className="mx-auto min-w-0 max-w-7xl space-y-8 pb-8" aria-labelledby="admin-job-title">
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E2D9] pb-6">
      <div className="min-w-0"><p className="text-xs font-medium tracking-wide text-[#A37E5E]">{t('admin.jobs.eyebrow')}</p><h1 id="admin-job-title" className="mt-1 text-xl font-semibold text-[#1C221E] sm:text-2xl">{t('admin.jobDetails.pageTitle')}</h1></div>
      <button className={button} type="button" onClick={() => navigate(returnTo)}><ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />{t('admin.jobDetails.backToJobs')}</button>
    </div>
    {loading && !job && <div className="space-y-6" role="status" aria-label={t('common.loading')}><div className="h-36 animate-pulse rounded-xl border border-[#E5E2D9] bg-white p-6"><div className="h-6 w-1/3 rounded-lg bg-[#E5E2D9]/60" /><div className="mt-6 h-12 rounded-lg bg-[#E5E2D9]/60" /></div><div className="h-56 animate-pulse rounded-xl border border-[#E5E2D9] bg-white p-6"><div className="h-5 w-1/4 rounded-lg bg-[#E5E2D9]/60" /><div className="mt-6 h-20 rounded-lg bg-[#E5E2D9]/60" /></div><div className="h-48 animate-pulse rounded-xl border border-[#E5E2D9] bg-white p-6"><div className="h-5 w-1/4 rounded-lg bg-[#E5E2D9]/60" /><div className="mt-6 h-16 rounded-lg bg-[#E5E2D9]/60" /></div></div>}
    {!loading && errorStatus && !job && <div className={`${card} text-center`} role="alert"><CircleAlert className="mx-auto h-10 w-10 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p className="mt-3 text-sm text-[#1C221E]">{t(errorStatus === 404 ? 'admin.jobDetails.notFound' : 'admin.jobDetails.loadError')}</p>{errorStatus !== 404 && <button className={`${button} mt-4`} type="button" onClick={refresh}><RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('admin.catalog.retry')}</button>}</div>}
    {job && <>
      <div className="max-w-lg"><OpportunityMedia item={job} /></div>
      <header className={card}>
        <div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><h2 className="break-words text-xl font-semibold text-[#1C221E]"><bdi dir="auto">{job.title}</bdi></h2><p className="mt-2 text-xs tabular-nums text-[#1C221E]/65"><bdi dir="ltr">#{job.id}</bdi></p></div><StatusPill tone={job.status === 'active' ? 'success' : job.status === 'closed' ? 'warning' : 'neutral'}>{t(`admin.catalog.status.${job.status}`, { defaultValue: t('admin.catalog.status.unknown') })}</StatusPill></div>
        <dl className="mt-6 grid min-w-0 gap-6 border-t border-[#E5E2D9] pt-6 sm:grid-cols-2 lg:grid-cols-3">{facts.map(([key, value]) => <div key={key} className="min-w-0"><dt className="text-xs text-[#1C221E]/65">{t(`admin.jobDetails.${key}`)}</dt><dd className="mt-1 break-words text-sm tabular-nums text-[#1C221E]"><bdi dir={['salary', 'applicantsCount'].includes(key) ? 'ltr' : 'auto'}>{value || t('admin.jobDetails.notProvided')}</bdi></dd></div>)}</dl>
        <div className="mt-6 flex flex-wrap gap-2 border-t border-[#E5E2D9] pt-6"><Link className={button} to="/admin/jobs" state={{ editJob: job }}>{t('common.edit')}</Link><button className={button} type="button" onClick={changeStatus} disabled={busy}>{t(job.status === 'active' ? 'admin.catalog.jobs.closeAction' : 'admin.catalog.jobs.openAction')}</button><button className={button} type="button" onClick={removeJob} disabled={busy}>{t('common.delete')}</button></div>
      </header>
      <section className={card} aria-labelledby="admin-job-company"><h3 id="admin-job-company" className="text-base font-semibold text-[#1C221E]">{t('admin.jobDetails.company')}</h3>{job.company?.id ? <Link className="mt-4 flex min-w-0 items-center gap-4 rounded-lg p-2 transition-colors hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to={`/admin/companies/${job.company.id}`} state={{ returnTo: location.pathname }}><ProfileAvatar src={job.company.logo_url} name={job.company.name} className="h-12 w-12 rounded-xl" /><span className="min-w-0 flex-1 break-words text-sm font-semibold text-[#2B362E]"><bdi>{job.company.name}</bdi><span className="mt-1 block text-xs font-normal text-[#1C221E]/65">{t(`admin.usersCompanies.providerTypes.${job.company.provider_type || 'untyped'}`)}</span></span><StatusPill tone={job.company.verification_status === 'verified' ? 'success' : 'warning'}>{t(`admin.usersCompanies.companyStatuses.${job.company.verification_status}`, { defaultValue: t('admin.usersCompanies.companyStatuses.unverified') })}</StatusPill></Link> : <p className="mt-4 text-sm text-[#1C221E]/70">{t('admin.jobDetails.notProvided')}</p>}{job.company && <p className="mt-2 text-xs text-[#1C221E]/70">{t('admin.jobDetails.accountStatus')}: {t(`admin.usersCompanies.accountStatuses.${job.company.account_status}`)}</p>}</section>
      <div className="grid min-w-0 gap-6 lg:grid-cols-2"><section className={card}><h3 className="text-base font-semibold text-[#1C221E]">{t('admin.jobDetails.description')}</h3><p className="mt-4 max-w-prose whitespace-pre-wrap break-words text-sm leading-relaxed text-[#1C221E]/80"><bdi dir="auto">{job.description || t('admin.jobDetails.notProvided')}</bdi></p></section><section className={card}><h3 className="text-base font-semibold text-[#1C221E]">{t('admin.jobDetails.requirements')}</h3>{job.requirements?.length ? <ul className="mt-4 list-inside list-disc space-y-2 text-sm text-[#1C221E]/80">{job.requirements.map((item, index) => <li key={`${item}-${index}`} className="break-words"><bdi dir="auto">{item}</bdi></li>)}</ul> : <p className="mt-4 text-sm text-[#1C221E]/70">{t('admin.jobDetails.notProvided')}</p>}</section></div>
      {(job.responsibilities || job.benefits) && <div className="grid min-w-0 gap-6 lg:grid-cols-2">{job.responsibilities && <section className={card}><h3 className="text-base font-semibold text-[#1C221E]">{t('admin.jobDetails.responsibilities')}</h3><p className="mt-4 whitespace-pre-wrap break-words text-sm"><bdi dir="auto">{job.responsibilities}</bdi></p></section>}{job.benefits && <section className={card}><h3 className="text-base font-semibold text-[#1C221E]">{t('admin.jobDetails.benefits')}</h3><p className="mt-4 whitespace-pre-wrap break-words text-sm"><bdi dir="auto">{job.benefits}</bdi></p></section>}</div>}
      <section className={card} aria-labelledby="admin-job-applicants" aria-busy={loading}><div className="flex flex-wrap items-center gap-3 border-b border-[#E5E2D9] pb-4"><BriefcaseBusiness className="h-6 w-6 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h3 id="admin-job-applicants" className="text-base font-semibold text-[#1C221E]">{t('admin.jobDetails.applicants')}</h3><span className="text-xs tabular-nums text-[#1C221E]/70"><bdi dir="ltr">{displayNumber(job.applicants_count, i18n.language)}</bdi></span></div>{loading ? <div className="mt-4 space-y-3" role="status" aria-label={t('common.loading')}>{[1, 2, 3].map((item) => <div key={item} className="h-20 animate-pulse rounded-lg bg-[#E5E2D9]/60" />)}</div> : errorStatus ? null : job.applicants?.items?.length ? <ul className="mt-4 space-y-3">{job.applicants.items.map((item) => <li key={item.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-6"><div className="min-w-0">{item.seeker?.id ? <Link className="break-words text-sm font-semibold text-[#2B362E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to={`/admin/seekers/${item.seeker.id}`} state={{ returnTo: location.pathname }}><bdi dir="auto">{item.seeker.name}</bdi></Link> : <span className="text-sm text-[#1C221E]/70">{t('admin.jobDetails.unknownSeeker')}</span>}<p className="mt-1 text-xs tabular-nums text-[#1C221E]/65"><bdi>{formatDate(item.applied_at)}</bdi></p></div><StatusPill tone={item.status === 'Rejected' ? 'error' : ['Shortlisted', 'Interview Scheduled', 'Offered'].includes(item.status) ? 'success' : 'warning'}>{t(`seeker.applications.status.${item.status}`, { defaultValue: t('admin.jobDetails.otherStatus') })}</StatusPill></li>)}</ul> : <p className="mt-4 text-sm text-[#1C221E]/70">{t('admin.jobDetails.noApplicants')}</p>}{!errorStatus && <div className="mt-4"><PaginationBar page={job.applicants?.pagination?.current_page ?? 1} lastPage={job.applicants?.pagination?.last_page ?? 1} onChange={(next) => { setLoading(true); setPage(next); }} disabled={loading} /></div>}</section>
      {errorStatus && <p className="rounded-xl border border-[#E6D7C8] bg-[#F5EFEA] p-4 text-sm text-[#8E6B4D]" role="alert">{t('admin.jobDetails.applicantsLoadError')} <button className="ms-2 underline" type="button" onClick={refresh}>{t('admin.catalog.retry')}</button></p>}
    </>}
  </section>;
}
