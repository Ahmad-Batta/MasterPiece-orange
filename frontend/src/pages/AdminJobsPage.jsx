import OpportunityMedia from '../components/OpportunityMedia';
import { displayLocale, displayDate } from '../utils/displayFormat';
import { localizedSpecialization } from '../utils/opportunitySpecialization';
import { displayCompanyLocation } from '../utils/profileOptions';
import { useCallback, useEffect, useState } from 'react';
import { Archive, BriefcaseBusiness, CircleAlert, Edit3, LoaderCircle, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import ModalShell from '../components/ModalShell';
import PaginationBar from '../components/PaginationBar';
import StatusPill from '../components/StatusPill';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../context/ToastContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { getValidationErrors } from '../utils/validationErrors';

const inputClass = 'mt-1 h-10 w-full rounded-lg border border-[#E5E2D9] bg-white px-4 text-sm text-[#1C221E] focus:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]';
const actionClass = 'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#E5E2D9] bg-white px-4 text-sm font-medium text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:cursor-not-allowed disabled:opacity-50';

function EditJobModal({ job, categories, onClose, onSaved }) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const [values, setValues] = useState({ title: job.title || '', description: job.description || '', category_id: job.category_id || '', location: job.location || '', job_type: job.job_type || '', required_skills: Array.isArray(job.required_skills) ? job.required_skills.join(', ') : '', salary_min: job.salary_min ?? '', salary_max: job.salary_max ?? '', status: job.status || 'active' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const change = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    if (!values.title.trim() || !values.description.trim()) {
      setErrors({ title: values.title.trim() ? '' : t('admin.catalog.forms.required'), description: values.description.trim() ? '' : t('admin.catalog.forms.required') });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: values.title.trim(), description: values.description.trim(),
        location: values.location.trim() || null, job_type: values.job_type.trim() || undefined,
        required_skills: values.required_skills.split(/[,\n]/).map((skill) => skill.trim()).filter(Boolean),
        salary_min: values.salary_min === '' ? null : Number(values.salary_min),
        salary_max: values.salary_max === '' ? null : Number(values.salary_max), status: values.status,
      };
      if (values.category_id) payload.category_id = Number(values.category_id);
      await api.patch(`/admin/job-posts/${job.id}`, payload);
      notify(t('admin.catalog.jobs.updated'));
      onSaved();
    } catch (error) {
      const fields = getValidationErrors(error);
      if (fields) setErrors(fields);
      else notify(t('admin.catalog.actionError'), 'error');
    } finally {
      setSaving(false);
    }
  }

  const field = (name, label, type = 'text') => <label className="block text-sm font-medium text-[#1C221E]" htmlFor={`job-${name}`}>{label}<input id={`job-${name}`} className={`${inputClass} ${errors[name] ? 'border-[#B91C1C]' : ''}`} type={type} value={values[name]} onChange={change(name)} disabled={saving} dir={type === 'number' ? 'ltr' : 'auto'} aria-invalid={Boolean(errors[name])} />{errors[name] && <span className="block text-xs text-[#B91C1C]">{errors[name]}</span>}</label>;

  return <ModalShell className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1C221E]/45 p-4" onClose={onClose} canClose={!saving}><section role="dialog" aria-modal="true" aria-labelledby="job-edit-title" className="my-auto w-full max-w-2xl rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm">
    <div className="flex items-start justify-between gap-4"><h2 id="job-edit-title" className="text-lg font-semibold text-[#2B362E]">{t('admin.catalog.jobs.editTitle')}</h2><button type="button" className={actionClass} onClick={onClose} disabled={saving} aria-label={t('common.close')}><X className="h-4 w-4" strokeWidth={1.75} /></button></div>
    <form className="mt-6 grid gap-6 border-t border-[#E5E2D9] pt-6 sm:grid-cols-2" onSubmit={submit}>
      {field('title', t('admin.catalog.forms.title'))}
      <label className="text-sm font-medium" htmlFor="job-category">{t('admin.catalog.forms.category')}<select id="job-category" className={inputClass} value={values.category_id} onChange={change('category_id')} disabled={saving}><option value="">{t('admin.catalog.forms.selectCategory')}</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="text-sm font-medium sm:col-span-2" htmlFor="job-description">{t('admin.catalog.forms.description')}<textarea id="job-description" className={`mt-1 min-h-24 w-full rounded-lg border border-[#E5E2D9] bg-white p-4 text-sm focus:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] ${errors.description ? 'border-[#B91C1C]' : ''}`} value={values.description} onChange={change('description')} disabled={saving} dir="auto" aria-invalid={Boolean(errors.description)} />{errors.description && <span className="block text-xs text-[#B91C1C]">{errors.description}</span>}</label>
      {field('location', t('admin.catalog.forms.location'))}
      {field('job_type', t('admin.catalog.forms.jobType'))}
      {field('required_skills', t('admin.catalog.forms.requiredSkills'))}
      <label className="text-sm font-medium" htmlFor="job-status">{t('common.status')}<select id="job-status" className={inputClass} value={values.status} onChange={change('status')} disabled={saving}><option value="active">{t('admin.catalog.status.active')}</option><option value="closed">{t('admin.catalog.status.closed')}</option></select></label>
      {field('salary_min', t('admin.catalog.forms.salaryMin'), 'number')}{field('salary_max', t('admin.catalog.forms.salaryMax'), 'number')}
      <div className="flex flex-wrap justify-end gap-2 border-t border-[#E5E2D9] pt-6 sm:col-span-2"><button type="button" className={actionClass} onClick={onClose} disabled={saving}>{t('common.cancel')}</button><button type="submit" className="button-primary h-10 px-4 text-sm" disabled={saving}>{saving && <LoaderCircle className="h-4 w-4 animate-spin" strokeWidth={1.75} />}{t('common.save')}</button></div>
    </form>
  </section></ModalShell>;
}

function AdminOpportunityCard({ job, t, language, returnTo, busy, onEdit, onStatus, onRemove }) {
  const majorNames = (job.target_major_codes || []).map((code) => t(`opportunities.catalogFallback.${code}`, { defaultValue: t('provider.unknownTarget') }));
  const specialization = majorNames.length ? majorNames.join(' · ') : localizedSpecialization(job.category, t) || t('admin.catalog.jobs.categoryUnknown');
  const createdText = displayDate(job.created_at, language) || t('admin.jobDetails.notProvided');
  const facts = [
    ['specialization', specialization],
    ['location', displayCompanyLocation(job.location, t) || t('admin.catalog.jobs.locationUnknown')],
    ['jobType', job.job_type || t('admin.catalog.jobs.typeUnknown')],
  ];

  return <article className="min-w-0 rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm">
    <div className="mb-4 max-w-sm"><OpportunityMedia item={job} /></div>
    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E2D9] pb-6">
      <div className="min-w-0 space-y-2">
        <Link className="block break-words text-lg font-semibold text-[#2B362E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to={`/admin/jobs/${job.id}`} state={{ returnTo }}><bdi dir="auto">{job.title}</bdi></Link>
        <p className="text-xs text-[#1C221E]/60"><bdi dir="ltr">#{job.id}</bdi></p>
      </div>
      <StatusPill tone={job.status === 'active' ? 'success' : 'warning'}>{t(`admin.catalog.status.${job.status}`, { defaultValue: t('admin.catalog.status.unknown') })}</StatusPill>
    </header>
    <dl className="grid gap-x-6 gap-y-4 py-6 text-sm sm:grid-cols-2 xl:grid-cols-3">
      <div className="min-w-0"><dt className="text-xs text-[#1C221E]/65">{t('admin.catalog.jobs.columns.company')}</dt><dd className="mt-1 break-words">{job.company?.id ? <Link className="font-medium text-[#2B362E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to={`/admin/companies/${job.company.id}`} state={{ returnTo }}><bdi>{job.company.name}</bdi></Link> : t('admin.catalog.jobs.companyUnknown')}</dd><p className="mt-1 text-xs text-[#1C221E]/60">{t(`admin.usersCompanies.providerTypes.${job.provider_type || 'untyped'}`)}</p></div>
      {facts.map(([key, value]) => <div key={key} className="min-w-0"><dt className="text-xs text-[#1C221E]/65">{t(`admin.jobDetails.${key}`)}</dt><dd className="mt-1 break-words text-[#1C221E]"><bdi dir="auto">{value}</bdi></dd></div>)}
      <div><dt className="text-xs text-[#1C221E]/65">{t('admin.jobDetails.applicantsCount')}</dt><dd className="mt-1 tabular-nums text-[#1C221E]"><bdi dir="ltr">{new Intl.NumberFormat(displayLocale(language)).format(job.applicants_count ?? 0)}</bdi></dd></div>
      <div><dt className="text-xs text-[#1C221E]/65">{t('admin.jobDetails.posted')}</dt><dd className="mt-1 tabular-nums text-[#1C221E]"><bdi dir="auto">{createdText}</bdi></dd></div>
    </dl>
    <footer className="flex flex-wrap gap-2 border-t border-[#E5E2D9] pt-6">
      <Link className={actionClass} to={`/admin/jobs/${job.id}`} state={{ returnTo }}>{t('admin.jobDetails.viewDetails')}</Link>
      <button className={actionClass} type="button" onClick={() => onEdit(job)} disabled={busy}><Edit3 className="h-4 w-4" strokeWidth={1.75} />{t('common.edit')}</button>
      <button className={actionClass} type="button" onClick={() => onStatus(job)} disabled={busy}><Archive className="h-4 w-4" strokeWidth={1.75} />{t(job.status === 'active' ? 'admin.catalog.jobs.closeAction' : 'admin.catalog.jobs.openAction')}</button>
      <button className={actionClass} type="button" onClick={() => onRemove(job)} disabled={busy}><Trash2 className="h-4 w-4" strokeWidth={1.75} />{t('common.delete')}</button>
    </footer>
  </article>;
}

export default function AdminJobsPage() {
  const { t, i18n } = useTranslation();
  const { notify } = useToast();
  const confirm = useConfirm();
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [specialization, setSpecialization] = useState('all');
  const [providerType, setProviderType] = useState('all');
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, last_page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [editing, setEditing] = useState(null);
  const count = new Intl.NumberFormat(displayLocale(i18n.language));

  useEffect(() => { const timer = window.setTimeout(() => setQuery(search.trim()), 250); return () => window.clearTimeout(timer); }, [search]);
  useEffect(() => setPage(1), [query, status, specialization, providerType]);
  useEffect(() => {
    const controller = new AbortController();
    api.get('/categories', { signal: controller.signal }).then((response) => setCategories(getApiItems(getApiData(response)))).catch((failure) => { if (failure.code !== 'ERR_CANCELED') setCategories([]); });
    return () => controller.abort();
  }, []);

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError(false);
    try {
      const response = await api.get('/admin/job-posts', { params: { page, per_page: 25, search: query || undefined, status: status === 'all' ? undefined : status, specialization: specialization === 'all' ? undefined : specialization, provider_type: providerType === 'all' ? undefined : providerType }, signal });
      if (signal?.aborted) return;
      const data = getApiData(response);
      setItems(getApiItems(data));
      setPagination(data.pagination || { total: 0, last_page: 1 });
    } catch (failure) {
      if (!signal?.aborted && failure.code !== 'ERR_CANCELED') setError(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, query, status, specialization, providerType]);
  useEffect(() => { const controller = new AbortController(); load(controller.signal); return () => controller.abort(); }, [load, attempt]);
  useEffect(() => { if (location.state?.editJob) { setEditing(location.state.editJob); navigate(location.pathname + location.search, { replace: true, state: null }); } }, [location, navigate]);

  async function changeStatus(job) {
    const next = job.status === 'active' ? 'closed' : 'active';
    setBusyId(job.id);
    try { await api.patch(`/admin/job-posts/${job.id}`, { status: next }); notify(t(next === 'active' ? 'admin.catalog.jobs.activated' : 'admin.catalog.jobs.closed')); setAttempt((current) => current + 1); }
    catch { notify(t('admin.catalog.actionError'), 'error'); }
    finally { setBusyId(null); }
  }
  async function remove(job) {
    if (!await confirm(t('admin.catalog.jobs.deleteConfirm', { title: job.title }))) return;
    setBusyId(job.id);
    try { const response = await api.delete(`/admin/job-posts/${job.id}`); notify(t(getApiData(response)?.closed ? 'admin.catalog.jobs.removedClosed' : 'admin.catalog.jobs.removed')); setAttempt((current) => current + 1); }
    catch { notify(t('admin.catalog.actionError'), 'error'); }
    finally { setBusyId(null); }
  }

  return <section className="space-y-8" aria-labelledby="admin-jobs-title">
    <header className="border-b border-[#E5E2D9] pb-6"><p className="mb-2 text-xs font-semibold text-[#A37E5E]">{t('admin.jobs.eyebrow')}</p><h1 id="admin-jobs-title" className="text-xl font-semibold text-[#2B362E] sm:text-2xl">{t('admin.jobs.title')}</h1><p className="mt-2 max-w-prose text-sm leading-relaxed text-[#1C221E]/70">{t('admin.jobs.subtitle')}</p>
      <Link className="button-secondary mt-4" to="/admin/jobs/reviews">{t('reviews.manage')}</Link>
    </header>
    <div className="rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-medium" htmlFor="admin-jobs-search">{t('common.search')}<span className="relative block"><Search className="pointer-events-none absolute start-3 top-4 h-4 w-4" strokeWidth={1.75} /><input id="admin-jobs-search" className={`${inputClass} ps-9`} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('admin.catalog.jobs.searchPlaceholder')} /></span></label>
        <label className="text-sm font-medium" htmlFor="admin-jobs-specialization">{t('admin.catalog.jobs.categoryFilter')}<select id="admin-jobs-specialization" className={inputClass} value={specialization} onChange={(event) => setSpecialization(event.target.value)}><option value="all">{t('admin.catalog.jobs.allCategories')}</option>{['ai', 'cs', 'se', 'cyber', 'data_ml', 'cis'].map((key) => <option key={key} value={key}>{t(`admin.charts.specializations.${key}`)}</option>)}</select></label>
        <label className="text-sm font-medium" htmlFor="admin-jobs-status">{t('admin.catalog.jobs.statusFilter')}<select id="admin-jobs-status" className={inputClass} value={status} onChange={(event) => setStatus(event.target.value)}>{['all', 'active', 'closed'].map((value) => <option key={value} value={value}>{t(`admin.catalog.jobs.statusOptions.${value}`)}</option>)}</select></label>
        <label className="text-sm font-medium" htmlFor="admin-jobs-provider">{t('admin.usersCompanies.providerType')}<select id="admin-jobs-provider" className={inputClass} value={providerType} onChange={(event) => setProviderType(event.target.value)}><option value="all">{t('admin.catalog.jobs.allProviderTypes')}</option><option value="internship_provider">{t('admin.usersCompanies.providerTypes.internship_provider')}</option><option value="course_provider">{t('admin.usersCompanies.providerTypes.course_provider')}</option></select></label>
      </div>
      <p className="mt-4 text-xs leading-7 text-[#1C221E]/65">{t('admin.catalog.jobs.sharedSpecializationFilter')} <bdi dir="ltr">DS_AI</bdi>.</p>
      <p className="mt-6 text-xs text-[#1C221E]/70">{loading ? t('common.loading') : <><bdi dir="ltr" className="tabular-nums">{count.format(pagination.total)}</bdi> {t('admin.catalog.jobs.recordsUnit')}</>}</p>
      {loading ? <div className="mt-5 grid gap-6" aria-busy="true" role="status" aria-label={t('common.loading')}>{[0, 1, 2].map((key) => <div key={key} className="animate-pulse rounded-xl border border-[#E5E2D9] bg-white p-6"><div className="h-5 w-1/3 rounded-lg bg-[#E5E2D9]/60" /><div className="mt-6 grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-12 rounded-lg bg-[#E5E2D9]/60" />)}</div><div className="mt-6 h-10 w-1/2 rounded-lg bg-[#E5E2D9]/60" /></div>)}</div>
        : error ? <div className="mt-5 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-8 text-center" role="alert"><CircleAlert className="mx-auto h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} /><p className="mt-3 text-sm text-[#1C221E]">{t('admin.catalog.loadError')}</p><button className={`${actionClass} mt-4`} type="button" onClick={() => setAttempt((current) => current + 1)}>{t('admin.catalog.retry')}</button></div>
          : items.length === 0 ? <div className="mt-5 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-8 text-center"><BriefcaseBusiness className="mx-auto h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} /><h2 className="mt-3 text-sm font-semibold text-[#2B362E]">{t('admin.catalog.jobs.emptyTitle')}</h2><p className="mt-1 text-sm text-[#1C221E]/70">{t('admin.catalog.jobs.emptyBody')}</p><button className={`${actionClass} mt-4`} type="button" onClick={() => { setSearch(''); setSpecialization('all'); setStatus('all'); setProviderType('all'); setAttempt((current) => current + 1); }}><RefreshCw className="h-4 w-4" strokeWidth={1.75} />{t('admin.catalog.retry')}</button></div>
            : <>
              <div className="mt-5 grid gap-6">
                {items.map((job) => <AdminOpportunityCard key={job.id} job={job} t={t} language={i18n.language} returnTo={location.pathname + location.search} busy={busyId === job.id} onEdit={setEditing} onStatus={changeStatus} onRemove={remove} />)}
              </div>
              <div className="mt-6"><PaginationBar page={page} lastPage={pagination.last_page} onChange={setPage} disabled={loading} /></div>
            </>}
    </div>
    {editing && <EditJobModal key={editing.id} job={editing} categories={categories} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setAttempt((current) => current + 1); }} />}
  </section>;
}
