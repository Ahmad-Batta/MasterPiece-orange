import { useEffect, useRef, useState } from 'react';
import { Bookmark, BriefcaseBusiness, MapPin, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import FormField from '../components/FormField';
import IconBadge from '../components/IconBadge';
import JobCardSkeleton from '../components/JobCardSkeleton';
import PaginationBar from '../components/PaginationBar';
import { useToast } from '../context/ToastContext';
import { getApiData, getApiItems } from '../utils/apiResponse';

const emptyFilters = { keyword: '', category_id: '', location: '', job_type: '' };
const jobTypes = ['full-time', 'part-time', 'contract', 'internship', 'remote'];

function formatSalary(job, language) {
  const values = [job.salary_min, job.salary_max].filter((value) => value !== null && value !== undefined);
  if (!values.length) return '';
  const formatter = new Intl.NumberFormat(language === 'ar' ? 'ar-JO' : 'en-US', { maximumFractionDigits: 0 });
  return values.map((value) => formatter.format(Number(value))).join(' – ');
}

function CompanyMark({ company }) {
  const name = company?.name || '';
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || 'CH';
  return <span className="relative inline-flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#2B362E]/10 text-sm font-semibold text-[#2B362E]" aria-hidden="true">
    {initials}
    {company?.image_url && <img src={company.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
  </span>;
}

async function applicationsForJobs(jobIds, signal) {
  if (!jobIds.length) return [];
  const response = await api.get('/seeker/applications', { params: { job_post_ids: jobIds }, signal });
  return getApiItems(getApiData(response));
}

function JobListCard({ job, active, applied, onSelect, language, t }) {
  const salary = formatSalary(job, language);
  const company = job.company?.name || t('jobs.companyFallback');
  return <button type="button" onClick={() => onSelect(job.id)} aria-pressed={active}
    className={`w-full cursor-pointer rounded-xl border bg-white p-6 text-start shadow-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] ${active ? 'border-[#2B362E]' : 'border-[#E5E2D9] hover:border-[#2B362E]'}`}>
    <span className="flex min-w-0 items-start gap-3">
      <CompanyMark company={job.company} />
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-semibold text-[#2B362E]" dir="auto">{job.title}</span>
        <span className="mt-1 block break-words text-xs text-[#1C221E]/70" dir="auto">{company}{job.location && ` · ${job.location}`}</span>
      </span>
    </span>
    <span className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E5E2D9] pt-3">
      {job.job_type && <span className="rounded-full bg-[#FAF9F5] px-3 py-1 text-xs text-[#2B362E]">{t(`seeker.jobs.types.${job.job_type}`, { defaultValue: job.job_type })}</span>}
      {salary && <span className="rounded-full bg-[#FAF9F5] px-3 py-1 text-xs tabular-nums text-[#2B362E]">{salary}</span>}
      {applied && <span className="rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-xs text-[#15803D]">{t('seeker.jobs.applied')}</span>}
    </span>
  </button>;
}

function JobPreview({ job, applied, applying, saved, saving, savedLoading, savedError, onRetrySaved, onSave, onApply, activeTab, onTabChange, report, analyzing, onAnalyze, t, language }) {
  const salary = formatSalary(job, language);
  const companyName = job.company?.name || t('jobs.companyFallback');
  const requiredSkills = Array.isArray(job.required_skills) ? job.required_skills : [];
  const tabs = ['overview'];
  if (requiredSkills.length) tabs.push('requirements');
  tabs.push('ai');

  return <article className="min-w-0 rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm">
    <div className="flex min-w-0 flex-wrap items-start gap-4">
      <CompanyMark company={job.company} />
      <div className="min-w-0 flex-1">
        <h2 className="break-words text-xl font-semibold text-[#2B362E]" dir="auto">{job.title}</h2>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#1C221E]/75">
          <span dir="auto">{companyName}</span>
          {job.company?.verification_status === 'verified' && <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-1 text-xs text-[#15803D]"><ShieldCheck className="h-4 w-4" aria-hidden="true" />{t('jobs.verified')}</span>}
        </div>
      </div>
      <button type="button" onClick={() => onSave(job.id)} disabled={saving || savedLoading || savedError}
        aria-label={saved ? t('seeker.jobs.removeSaved') : t('seeker.jobs.saveJob')}
        aria-pressed={saved}
        className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E5E2D9] text-[#2B362E] hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:cursor-not-allowed disabled:opacity-50">
        <Bookmark className="h-5 w-5" fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
    </div>
    {savedError && <div className="mt-3 text-sm text-[#B91C1C]" role="alert">{t('seeker.jobs.savedLoadError')} <button type="button" className="min-h-10 cursor-pointer underline" onClick={onRetrySaved}>{t('seeker.retry')}</button></div>}
    <div className="mt-5 flex flex-wrap gap-2">
      {job.job_type && <span className="rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs text-[#2B362E]">{t(`seeker.jobs.types.${job.job_type}`, { defaultValue: job.job_type })}</span>}
      {job.category && <span className="rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs text-[#2B362E]" dir="auto">{job.category}</span>}
      {job.experience_level && <span className="rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs text-[#2B362E]" dir="auto">{job.experience_level}</span>}
    </div>
    <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E5E2D9]" role="tablist" aria-label={t('seeker.jobs.detailTabs')}>
      {tabs.map((tab) => <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} onClick={() => onTabChange(tab)}
        className={`h-10 cursor-pointer whitespace-nowrap border-b-2 px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] ${activeTab === tab ? 'border-[#A37E5E] text-[#2B362E]' : 'border-transparent text-[#1C221E]/65 hover:text-[#2B362E]'}`}>
        {t(`seeker.jobs.tabs.${tab}`)}
      </button>)}
    </div>
    <div className="min-h-40 py-6" role="tabpanel">
      {activeTab === 'overview' && <div><h3 className="text-base font-semibold text-[#2B362E]">{t('seeker.jobs.description')}</h3><p className="mt-3 max-w-prose whitespace-pre-wrap break-words text-sm leading-7 text-[#1C221E]/80" dir="auto">{job.description || t('seeker.jobs.unspecified')}</p></div>}
      {activeTab === 'requirements' && <div><h3 className="text-base font-semibold text-[#2B362E]">{t('seeker.jobs.requirements')}</h3><ul className="mt-4 flex flex-wrap gap-2">{requiredSkills.map((skill) => <li key={skill} dir="auto" className="max-w-full break-words rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-2 text-sm text-[#2B362E]">{skill}</li>)}</ul></div>}
      {activeTab === 'ai' && <div>
        <h3 className="text-base font-semibold text-[#2B362E]">{t('seeker.jobs.tabs.ai')}</h3>
        {report ? <div className="mt-4 space-y-4">
          <p className="text-2xl font-semibold tabular-nums text-[#A37E5E]">{t('seeker.jobs.aiScore', { score: report.match_percentage ?? 0 })}</p>
          {report.source === 'fallback' && <p className="text-sm leading-relaxed text-[#8E6B4D]">{t('seeker.jobs.fallbackMatch')}</p>}
          {report.source === 'unknown' && <p className="text-sm leading-relaxed text-[#8E6B4D]">{t('seeker.jobs.unknownMatchSource')}</p>}
          {Array.isArray(report.missing_skills) && report.missing_skills.length > 0 && <div><h4 className="text-sm font-semibold text-[#2B362E]">{t('seeker.jobs.missingSkills')}</h4><ul className="mt-2 flex flex-wrap gap-2">{report.missing_skills.map((skill) => <li key={skill} dir="auto" className="rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs text-[#2B362E]">{skill}</li>)}</ul></div>}
          {Array.isArray(report.roadmap) && report.roadmap.length > 0 && <div><h4 className="text-sm font-semibold text-[#2B362E]">{t('seeker.jobs.roadmap')}</h4><ol className="mt-2 space-y-2">{report.roadmap.map((step, index) => <li key={index} className="rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-3 text-sm text-[#1C221E]" dir="auto">{index + 1}. {step.action}{step.focus ? ` · ${step.focus}` : ''}</li>)}</ol></div>}
          {Array.isArray(report.interview_questions) && report.interview_questions.length > 0 && <div className="min-w-0"><h4 className="text-sm font-semibold text-[#2B362E]">{t('seeker.jobs.interviewQuestions')}</h4><ol className="mt-2 min-w-0 space-y-2">{report.interview_questions.map((question, index) => <li key={index} className="min-w-0 break-words rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-3 text-sm leading-relaxed text-[#1C221E]" dir="auto">{index + 1}. {question}</li>)}</ol></div>}
        </div> : <p className="mt-3 text-sm leading-relaxed text-[#1C221E]/70">{t('seeker.jobs.aiIntro')}</p>}
        <Button className="mt-4" variant="secondary" loading={analyzing} onClick={() => onAnalyze(job.id, Boolean(report))}><Sparkles className="h-4 w-4" aria-hidden="true" />{report ? t('seeker.jobs.refreshMatch') : t('seeker.jobs.analyzeMatch')}</Button>
      </div>}
    </div>
    <dl className="grid min-w-0 gap-4 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-6 text-sm sm:grid-cols-2">
      {salary && <div><dt className="text-xs text-[#1C221E]/65">{t('seeker.jobs.salary')}</dt><dd className="mt-1 font-semibold tabular-nums text-[#2B362E]" dir="auto">{salary}</dd></div>}
      {(job.location || job.company?.location) && <div><dt className="text-xs text-[#1C221E]/65">{t('seeker.jobs.location')}</dt><dd className="mt-1 flex items-center gap-2 break-words font-semibold text-[#2B362E]" dir="auto"><MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />{job.location || job.company.location}{job.job_type ? ` · ${t(`seeker.jobs.types.${job.job_type}`, { defaultValue: job.job_type })}` : ''}</dd></div>}
    </dl>
    <div className="mt-6 flex flex-wrap gap-3 border-t border-[#E5E2D9] pt-6">
      {applied ? <span className="inline-flex h-10 items-center rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-4 text-sm font-medium text-[#15803D]">{t('seeker.jobs.applied')}</span> : <Button loading={applying} onClick={() => onApply(job.id)}>{t('seeker.jobs.apply')}</Button>}
      <Button variant="secondary" loading={analyzing} onClick={() => { onTabChange('ai'); onAnalyze(job.id); }}><Sparkles className="h-4 w-4" aria-hidden="true" />{t('seeker.jobs.analyzeMatch')}</Button>
      <Link className="button-secondary" to="/seeker/applications">{t('seeker.navigation.applications')}</Link>
    </div>
  </article>;
}

export default function SeekerJobsPage() {
  const { t, i18n } = useTranslation();
  const { notify } = useToast();
  const detailRef = useRef(null);
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ last_page: 1, total: 0 });
  const [categories, setCategories] = useState([]);
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [savedIds, setSavedIds] = useState(new Set());
  const [savedLoading, setSavedLoading] = useState(true);
  const [savedError, setSavedError] = useState(false);
  const [savedAttempt, setSavedAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [reports, setReports] = useState({});
  const [analyzing, setAnalyzing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get('/categories', { signal: controller.signal })
      .then((response) => setCategories(getApiItems(getApiData(response))))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadSaved() {
      setSavedLoading(true);
      setSavedError(false);
      try {
        const ids = [];
        let savedPage = 1;
        let lastPage = 1;
        while (savedPage <= lastPage) {
          const response = await api.get('/seeker/saved-jobs', { params: { page: savedPage }, signal: controller.signal });
          const data = getApiData(response);
          for (const item of getApiItems(data)) ids.push(Number(item.job?.id));
          lastPage = data.pagination?.last_page || 1;
          savedPage += 1;
        }
        if (!controller.signal.aborted) setSavedIds(new Set(ids.filter(Boolean)));
      } catch (reason) {
        if (!controller.signal.aborted && reason.code !== 'ERR_CANCELED') setSavedError(true);
      } finally {
        if (!controller.signal.aborted) setSavedLoading(false);
      }
    }
    loadSaved();
    return () => controller.abort();
  }, [savedAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadJobs() {
      setLoading(true);
      setError(false);
      const params = { page };
      for (const [key, value] of Object.entries(filters)) {
        if (value) params[key] = value;
      }
      try {
        const result = getApiData(await api.get('/jobs', { params, signal: controller.signal }));
        const jobs = getApiItems(result);
        const applications = await applicationsForJobs(jobs.map((job) => job.id), controller.signal).catch(() => []);
        if (controller.signal.aborted) return;
        setItems(jobs);
        setSelectedId((current) => jobs.some((job) => job.id === current) ? current : jobs[0]?.id ?? null);
        setActiveTab('overview');
        setAppliedIds((current) => new Set([...current, ...applications.map((application) => Number(application.job?.id)).filter(Boolean)]));
        setPagination(result.pagination || { last_page: 1, total: 0 });
      } catch (reason) {
        if (!controller.signal.aborted && reason.code !== 'ERR_CANCELED') setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadJobs();
    return () => controller.abort();
  }, [filters, page, attempt]);

  function selectJob(id) {
    setSelectedId(id);
    setActiveTab('overview');
    if (window.innerWidth < 1024) {
      requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }

  function clearFilters() {
    setDraft(emptyFilters);
    setFilters(emptyFilters);
    setPage(1);
  }

  async function apply(id) {
    if (applying) return;
    setApplying(true);
    try {
      await api.post(`/jobs/${id}/apply`);
      setAppliedIds((current) => new Set(current).add(Number(id)));
      notify(t('seeker.jobs.applySuccess'));
    } catch (reason) {
      if (reason.response?.status === 409) {
        try {
          const applications = await applicationsForJobs([id]);
          if (applications.some((application) => Number(application.job?.id) === Number(id))) {
            setAppliedIds((current) => new Set(current).add(Number(id)));
          }
        } catch { /* The server still prevents a duplicate application. */ }
        notify(t('seeker.jobs.alreadyApplied'));
      } else if (reason.response?.status !== 402) {
        notify(t('seeker.jobs.applyError'), 'error');
      }
    } finally {
      setApplying(false);
    }
  }

  async function toggleSave(id) {
    if (saving || savedLoading || savedError) return;
    setSaving(true);
    try {
      const result = getApiData(await api.post(`/seeker/jobs/${id}/toggle-save`));
      setSavedIds((current) => {
        const next = new Set(current);
        if (result.saved) next.add(Number(id));
        else next.delete(Number(id));
        return next;
      });
      notify(t(result.saved ? 'seeker.jobs.savedSuccess' : 'seeker.jobs.removedSaved'));
    } catch {
      notify(t('seeker.jobs.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function analyze(id, refresh = false) {
    if (analyzing) return;
    setAnalyzing(true);
    try {
      const result = getApiData(await api.get(`/jobs/${id}/skill-gap`, { params: refresh ? { refresh: 1 } : {} }));
      setReports((current) => ({ ...current, [id]: result }));
      setActiveTab('ai');
    } catch (reason) {
      if (reason.response?.status !== 402) notify(t('seeker.jobs.aiError'), 'error');
    } finally {
      setAnalyzing(false);
    }
  }

  const selected = items.find((job) => job.id === selectedId) || items[0];

  return <section className="min-w-0 space-y-6">
    <header className="flex items-center gap-4"><IconBadge icon={Search} large /><div className="min-w-0"><h1 className="section-title">{t('seeker.navigation.jobs')}</h1><p className="mt-1 text-sm text-[#1C221E]/70">{t('seeker.jobs.intro')}</p></div></header>
    <form className="surface-card grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-6" onSubmit={(event) => { event.preventDefault(); setPage(1); setFilters({ ...draft }); }}>
      <FormField className="min-w-0 md:col-span-2 xl:col-span-3" label={t('seeker.jobs.keyword')} value={draft.keyword} onChange={(event) => setDraft({ ...draft, keyword: event.target.value })} placeholder={t('seeker.jobs.keywordPlaceholder')} />
      <div className="min-w-0"><label htmlFor="seeker-job-type" className="mb-2 block text-sm font-semibold text-[#2B362E]">{t('seeker.jobs.type')}</label><select id="seeker-job-type" className="control-input" value={draft.job_type} onChange={(event) => setDraft({ ...draft, job_type: event.target.value })}><option value="">{t('seeker.jobs.allTypes')}</option>{jobTypes.map((type) => <option key={type} value={type}>{t(`seeker.jobs.types.${type}`)}</option>)}</select></div>
      <div className="min-w-0"><label htmlFor="seeker-job-category" className="mb-2 block text-sm font-semibold text-[#2B362E]">{t('seeker.jobs.category')}</label><select id="seeker-job-category" className="control-input" value={draft.category_id} onChange={(event) => setDraft({ ...draft, category_id: event.target.value })}><option value="">{t('seeker.jobs.allCategories')}</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
      <FormField className="min-w-0" label={t('seeker.jobs.location')} value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder={t('seeker.jobs.locationPlaceholder')} />
      <div className="flex flex-wrap gap-3 md:col-span-2 xl:col-span-6"><Button type="submit">{t('common.search')}</Button><Button variant="secondary" onClick={clearFilters}>{t('seeker.jobs.clear')}</Button></div>
    </form>
    {loading ? <div className="grid min-w-0 gap-6 lg:grid-cols-12" role="status" aria-label={t('common.loading')}><div className="space-y-4 lg:col-span-5">{[0, 1, 2].map((index) => <JobCardSkeleton key={index} />)}</div><div className="lg:col-span-7"><JobCardSkeleton /></div></div>
      : error ? <div className="surface-card text-center" role="alert"><p>{t('seeker.jobs.loadError')}</p><Button className="mt-4" onClick={() => setAttempt((value) => value + 1)}>{t('seeker.retry')}</Button></div>
        : items.length ? <>
          <p className="text-xs tabular-nums text-[#1C221E]/70">{t('seeker.jobs.resultCount', { count: pagination.total })}</p>
          <div className="grid min-w-0 items-start gap-6 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 lg:col-span-5 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto lg:pe-2" aria-label={t('seeker.jobs.listLabel')}>
              {items.map((job) => <JobListCard key={job.id} job={job} active={selected?.id === job.id} applied={appliedIds.has(Number(job.id))} onSelect={selectJob} language={i18n.language} t={t} />)}
            </div>
            <div ref={detailRef} className="min-w-0 scroll-mt-24 lg:col-span-7">
              {selected && <JobPreview job={selected} applied={appliedIds.has(Number(selected.id))} applying={applying} saved={savedIds.has(Number(selected.id))} saving={saving} savedLoading={savedLoading} savedError={savedError} onRetrySaved={() => setSavedAttempt((value) => value + 1)} onSave={toggleSave} onApply={apply} activeTab={activeTab} onTabChange={setActiveTab} report={reports[selected.id]} analyzing={analyzing} onAnalyze={analyze} t={t} language={i18n.language} />}
            </div>
          </div>
          <PaginationBar page={page} lastPage={pagination.last_page} onChange={setPage} disabled={loading} />
        </> : <div className="surface-card flex flex-col items-center gap-3 text-center"><IconBadge icon={Search} large /><h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.jobs.emptyTitle')}</h2><p className="text-sm text-[#1C221E]/70">{t('seeker.jobs.emptyBody')}</p><Button onClick={clearFilters}>{t('seeker.jobs.clear')}</Button></div>}
  </section>;
}
