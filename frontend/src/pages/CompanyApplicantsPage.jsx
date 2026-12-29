import { displayNumber, displayDate } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import CompanyApplicationStatusModal from '../components/CompanyApplicationStatusModal';
import IconBadge from '../components/IconBadge';
import PaginationBar from '../components/PaginationBar';
import ProfileAvatar from '../components/ProfileAvatar';
import StatusPill from '../components/StatusPill';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { localizedSpecialization } from '../utils/opportunitySpecialization';

export default function CompanyApplicantsPage() {
  const { t, i18n } = useTranslation();
  const [jobs, setJobs] = useState([]);
  const [jobsPage, setJobsPage] = useState(1);
  const [jobsLastPage, setJobsLastPage] = useState(1);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobId, setJobId] = useState('');
  const [applications, setApplications] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState(null);

  function appliedDate(value) {
    return displayDate(value, i18n.language) || t('applicantDetails.notProvided');
  }

  function statusTone(status) {
    if (status === 'Offered' || status === 'Shortlisted') return 'success';
    if (status === 'Rejected') return 'error';
    if (status === 'Interview Scheduled') return 'warning';
    return 'neutral';
  }

  function programLabel(type) {
    if (type === 'course_provider') return t('provider.course');
    if (type === 'internship_provider') return t('provider.internship');
    return t('provider.legacy');
  }

  function majorLabel(major) {
    if (!major) return t('companyApplicants.noHeadline');
    const fallback = /^[A-Za-z0-9_]+$/.test(major) ? t('companyApplicants.noHeadline') : major;
    const translated = localizedSpecialization(major, t);
    return translated === major ? fallback : translated;
  }

  useEffect(() => {
    const controller = new AbortController();
    setJobsLoading(true);
    setError(false);
    api.get('/company/jobs', { params: { page: jobsPage }, signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const data = getApiData(response);
        setJobs(getApiItems(data));
        setJobsLastPage(data.pagination?.last_page ?? 1);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setJobsLoading(false); });
    return () => controller.abort();
  }, [jobsPage, retry]);

  useEffect(() => {
    if (!jobId) {
      setApplications([]);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    api.get(`/company/jobs/${jobId}/applicants`, { params: { page, sort: 'latest' }, signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const data = getApiData(response);
        setApplications(getApiItems(data));
        setLastPage(data.pagination?.last_page ?? 1);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [jobId, page, retry]);

  function openApplication(item) {
    setSelected(item);
  }

  function applicationSaved(updated) {
    setApplications((items) => items.map((item) => item.id === updated.id ? updated : item));
    setSelected(null);
  }

  return <section className="min-w-0 space-y-5">
    <header className="flex items-center gap-4"><IconBadge icon={Users} large /><div><h1 className="section-title">{t('companyApplicants.title')}</h1><p className="mt-1 text-sm text-[#1C221E]/70">{t('companyApplicants.intro')}</p></div></header>
    <div className="surface-card py-3">
      <label className="mb-1 block text-sm font-medium text-[#2B362E]" htmlFor="applicants-job">{t('companyApplicants.job')}</label>
      <select id="applicants-job" className="control-input" value={jobId} disabled={jobsLoading} onChange={(event) => { setJobId(event.target.value); setPage(1); }}>
        <option value="">{t('companyApplicants.selectJob')}</option>
        {jobs.map((job) => <option key={job.id} value={job.id}>{programLabel(job.provider_type)} · {job.title}</option>)}
      </select>
      {jobsLastPage > 1 && <div className="mt-3"><PaginationBar page={jobsPage} lastPage={jobsLastPage} onChange={(nextPage) => { setJobsPage(nextPage); setJobId(''); setPage(1); }} disabled={jobsLoading} /></div>}
    </div>
    {error ? <div className="surface-card space-y-4" role="alert"><p>{t('companyApplicants.loadError')}</p><Button onClick={() => setRetry((value) => value + 1)}>{t('companyApplicants.retry')}</Button></div>
      : jobsLoading ? <div className="surface-card h-40 animate-pulse bg-[#E5E2D9]/60" role="status" aria-label={t('common.loading')} />
      : loading ? <div className="surface-card h-40 animate-pulse" role="status" aria-label={t('common.loading')} />
        : !jobId || !applications.length ? <div className="surface-card flex flex-col items-center gap-3 text-center"><IconBadge icon={Users} large /><h2 className="font-semibold text-[#2B362E]">{t(!jobs.length ? 'provider.emptyTitle' : !jobId ? 'companyApplicants.chooseJob' : 'companyApplicants.empty')}</h2><p className="text-sm text-[#1C221E]/70">{t(!jobs.length ? 'provider.emptyBody' : !jobId ? 'companyApplicants.chooseJobHint' : 'companyApplicants.emptyHint')}</p>{!jobs.length && <Link className="button-primary" to="/company/jobs">{t('provider.opportunitiesTitle')}</Link>}</div>
          : <><div className="overflow-x-auto rounded-xl border border-[#E5E2D9] bg-white shadow-sm"><table className="w-full text-start text-sm"><thead className="hidden bg-[#FAF9F5] text-xs text-[#2B362E] md:table-header-group"><tr><th scope="col" className="px-4 py-3 text-start">{t('companyApplicants.profile')}</th><th scope="col" className="px-4 py-3 text-start">{t('companyApplicants.job')}</th><th scope="col" className="px-4 py-3 text-start">{t('applicantDetails.submittedAt')}</th><th scope="col" className="px-4 py-3 text-start">{t('companyApplicants.match')}</th><th scope="col" className="px-4 py-3 text-start">{t('common.status')}</th><th scope="col" className="px-4 py-3 text-start">{t('common.actions')}</th></tr></thead><tbody className="block divide-y divide-[#E5E2D9] md:table-row-group">{applications.map((item) => <tr key={item.id} className="block p-3 align-middle md:table-row md:p-0"><td className="block md:table-cell md:px-4 md:py-2"><div className="flex min-w-0 items-center gap-3"><ProfileAvatar src={item.candidate?.image_url} name={item.candidate?.name} className="h-10 w-10 shrink-0" /><div className="min-w-0"><strong className="block truncate text-[#2B362E]"><bdi dir="auto">{item.candidate?.name || t('companyApplicants.unknown')}</bdi></strong><span className="block truncate text-xs text-[#1C221E]/70"><bdi dir="auto">{majorLabel(item.candidate?.major)}</bdi></span></div></div></td><td className="mt-3 block break-words text-[#1C221E]/80 md:mt-0 md:table-cell md:px-4 md:py-2"><bdi dir="auto">{jobs.find((job) => String(job.id) === String(jobId))?.title || t('applicantDetails.notProvided')}</bdi></td><td className="mt-2 block text-xs text-[#1C221E]/70 md:mt-0 md:table-cell md:px-4 md:py-2"><bdi>{appliedDate(item.applied_at)}</bdi></td><td className="mt-2 block md:mt-0 md:table-cell md:px-4 md:py-2">{item.match_percentage != null ? <bdi dir="ltr" className="tabular-nums">{displayNumber(item.match_percentage, i18n.language)}%</bdi> : t('applicantDetails.notProvided')}</td><td className="mt-2 block md:mt-0 md:table-cell md:px-4 md:py-2"><StatusPill tone={statusTone(item.status)}>{item.job?.provider_type === 'course_provider' ? t('companyApplicants.courseEnrollment') : t(`companyApplicants.status.${item.status}`, { defaultValue: t('companyApplicants.statusOther') })}</StatusPill></td><td className="mt-3 block md:mt-0 md:table-cell md:px-4 md:py-2"><div className="flex flex-wrap gap-1.5"><Link className="button-secondary !h-8 !px-2 !text-xs" to={`/company/applicants/${item.id}`}>{t('applicantDetails.view')}</Link>{item.job?.provider_type !== 'course_provider' && <Button variant="secondary" className="!h-8 !px-2 !text-xs" onClick={() => openApplication(item)}>{t('companyApplicants.decision')}</Button>}</div></td></tr>)}</tbody></table></div><PaginationBar page={page} lastPage={lastPage} onChange={setPage} /></>}
    <AnimatePresence>{selected && <CompanyApplicationStatusModal key={selected.id} application={selected} onClose={() => setSelected(null)} onSaved={applicationSaved} />}</AnimatePresence>
  </section>;
}

