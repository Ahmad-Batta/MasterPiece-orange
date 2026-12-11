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
import { getApiData, getApiItems } from '../utils/apiResponse';

export default function CompanyApplicantsPage() {
  const { t } = useTranslation();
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

  function programLabel(type) {
    if (type === 'course_provider') return t('provider.course');
    if (type === 'internship_provider') return t('provider.internship');
    return t('provider.legacy');
  }

  function majorLabel(major) {
    if (!major) return t('companyApplicants.noHeadline');
    const fallback = /^[A-Za-z0-9_]+$/.test(major) ? t('companyApplicants.noHeadline') : major;
    return t(`opportunities.catalogFallback.${major}`, { defaultValue: fallback });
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

  return <section className="space-y-8">
    <header className="flex items-center gap-4"><IconBadge icon={Users} large /><div><h1 className="section-title">{t('companyApplicants.title')}</h1><p className="mt-1 text-sm text-[#1C221E]/70">{t('companyApplicants.intro')}</p></div></header>
    <div className="surface-card">
      <label className="mb-2 block text-sm font-medium text-[#2B362E]" htmlFor="applicants-job">{t('companyApplicants.job')}</label>
      <select id="applicants-job" className="control-input" value={jobId} disabled={jobsLoading} onChange={(event) => { setJobId(event.target.value); setPage(1); }}>
        <option value="">{t('companyApplicants.selectJob')}</option>
        {jobs.map((job) => <option key={job.id} value={job.id}>{programLabel(job.provider_type)} · {job.title}</option>)}
      </select>
      <div className="mt-4"><PaginationBar page={jobsPage} lastPage={jobsLastPage} onChange={(nextPage) => { setJobsPage(nextPage); setJobId(''); setPage(1); }} disabled={jobsLoading} /></div>
    </div>
    {error ? <div className="surface-card space-y-4" role="alert"><p>{t('companyApplicants.loadError')}</p><Button onClick={() => setRetry((value) => value + 1)}>{t('companyApplicants.retry')}</Button></div>
      : loading ? <div className="surface-card h-40 animate-pulse" role="status" aria-label={t('common.loading')} />
        : !jobId || !applications.length ? <div className="surface-card flex flex-col items-center gap-3 text-center"><IconBadge icon={Users} large /><h2 className="font-semibold text-[#2B362E]">{t(!jobId ? 'companyApplicants.chooseJob' : 'companyApplicants.empty')}</h2><p className="text-sm text-[#1C221E]/70">{t(!jobId ? 'companyApplicants.chooseJobHint' : 'companyApplicants.emptyHint')}</p>{!jobs.length && <Link className="button-primary" to="/company/jobs">{t('provider.opportunitiesTitle')}</Link>}</div>
          : <><div className="surface-card divide-y divide-[#E5E2D9] py-0">{applications.map((item) => <article key={item.id} className="flex flex-wrap items-center gap-6 py-6"><div className="flex min-w-0 flex-1 items-center gap-4"><ProfileAvatar src={item.candidate?.image_url} name={item.candidate?.name} className="h-12 w-12" /><div className="min-w-0"><h2 className="truncate font-semibold text-[#2B362E]" dir="auto">{item.candidate?.name || t('companyApplicants.unknown')}</h2><p className="truncate text-sm text-[#1C221E]/70" dir="auto">{majorLabel(item.candidate?.major)}</p></div></div><span className="rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs">{t(`companyApplicants.status.${item.status}`, { defaultValue: t('companyApplicants.statusOther') })}</span><Link className="button-secondary" to={`/company/applicants/${item.id}`}>{t('applicantDetails.view')}</Link><Button variant="secondary" onClick={() => openApplication(item)}>{t('companyApplicants.decision')}</Button></article>)}</div><PaginationBar page={page} lastPage={lastPage} onChange={setPage} /></>}
    <AnimatePresence>{selected && <CompanyApplicationStatusModal key={selected.id} application={selected} onClose={() => setSelected(null)} onSaved={applicationSaved} />}</AnimatePresence>
  </section>;
}

