import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Users, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import FormField from '../components/FormField';
import IconBadge from '../components/IconBadge';
import ModalShell from '../components/ModalShell';
import PaginationBar from '../components/PaginationBar';
import ProfileAvatar from '../components/ProfileAvatar';
import { useToast } from '../context/ToastContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { getValidationErrors } from '../utils/validationErrors';

const statuses = ['Applied', 'Shortlisted', 'Interview Scheduled', 'Offered', 'Rejected'];

export default function CompanyApplicantsPage() {
  const { t } = useTranslation();
  const { notify } = useToast();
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
  const [decision, setDecision] = useState('Applied');
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewLink, setInterviewLink] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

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
    setDecision(statuses.includes(item.status) ? item.status : 'Applied');
    setInterviewDate(item.interview_date ? item.interview_date.slice(0, 16) : '');
    setInterviewLink(item.interview_link || '');
    setNotes(item.company_notes || '');
    setFieldErrors({});
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    try {
      const response = await api.patch(`/company/applications/${selected.id}/status`, {
        status: decision,
        interview_date: decision === 'Interview Scheduled' ? interviewDate || null : null,
        interview_link: decision === 'Interview Scheduled' ? interviewLink || null : null,
        company_notes: notes || null,
      });
      const updated = getApiData(response);
      setApplications((items) => items.map((item) => item.id === updated.id ? updated : item));
      setSelected(null);
      notify(t('companyApplicants.saved'));
    } catch (requestError) {
      const fields = getValidationErrors(requestError);
      if (fields) setFieldErrors(fields);
      else notify(t('companyApplicants.saveError'), 'error');
    } finally {
      setSaving(false);
    }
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
          : <><div className="surface-card divide-y divide-[#E5E2D9] py-0">{applications.map((item) => <article key={item.id} className="flex flex-wrap items-center gap-6 py-6"><div className="flex min-w-0 flex-1 items-center gap-4"><ProfileAvatar src={item.candidate?.image_url} name={item.candidate?.name} className="h-12 w-12" /><div className="min-w-0"><h2 className="truncate font-semibold text-[#2B362E]" dir="auto">{item.candidate?.name || t('companyApplicants.unknown')}</h2><p className="truncate text-sm text-[#1C221E]/70" dir="auto">{majorLabel(item.candidate?.major)}</p></div></div><span className="rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs">{t(`companyApplicants.status.${item.status}`, { defaultValue: t('companyApplicants.statusOther') })}</span><Button variant="secondary" onClick={() => openApplication(item)}>{t('companyApplicants.decision')}</Button></article>)}</div><PaginationBar page={page} lastPage={lastPage} onChange={setPage} /></>}
    <AnimatePresence>{selected && <ModalShell className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C221E]/50 p-4" onClose={() => !saving && setSelected(null)} canClose={!saving}><section role="dialog" aria-modal="true" aria-labelledby="candidate-title" className="max-h-[90vh] w-full max-w-2xl space-y-6 overflow-y-auto rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm"><div className="flex items-center justify-between gap-4"><h2 id="candidate-title" className="text-lg font-semibold text-[#2B362E]" dir="auto">{selected.candidate?.name}</h2><button type="button" className="button-secondary h-10 w-10 px-0" aria-label={t('common.close')} onClick={() => setSelected(null)} disabled={saving}><X className="h-4 w-4" strokeWidth={1.75} /></button></div><div className="space-y-2"><p className="text-sm" dir="auto">{majorLabel(selected.candidate?.major)}</p>{selected.candidate?.email && <a className="text-sm underline" dir="ltr" href={`mailto:${selected.candidate.email}`}>{selected.candidate.email}</a>}</div><form className="space-y-4" onSubmit={save}><div><label className="mb-2 block text-sm font-medium text-[#2B362E]" htmlFor="candidate-status">{t('common.status')}</label><select id="candidate-status" className="control-input" value={decision} onChange={(event) => setDecision(event.target.value)}>{statuses.map((status) => <option key={status} value={status}>{t(`companyApplicants.status.${status}`)}</option>)}</select>{fieldErrors.status && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.status}</p>}</div>{decision === 'Interview Scheduled' && <><FormField label={t('companyApplicants.interviewDate')} type="datetime-local" dir="ltr" value={interviewDate} onChange={(event) => setInterviewDate(event.target.value)} error={fieldErrors.interview_date} required /><FormField label={t('companyApplicants.interviewLink')} type="url" dir="ltr" value={interviewLink} onChange={(event) => setInterviewLink(event.target.value)} error={fieldErrors.interview_link} /></>}<FormField as="textarea" inputClassName="h-24 py-3" label={t('companyApplicants.notes')} value={notes} onChange={(event) => setNotes(event.target.value)} error={fieldErrors.company_notes} /><Button type="submit" loading={saving}>{t('common.save')}</Button></form></section></ModalShell>}</AnimatePresence>
  </section>;
}

