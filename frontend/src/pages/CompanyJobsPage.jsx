import { useEffect, useState } from 'react';
import { BriefcaseBusiness, Plus, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import FormField from '../components/FormField';
import IconBadge from '../components/IconBadge';
import ModalShell from '../components/ModalShell';
import PaginationBar from '../components/PaginationBar';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../context/ToastContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { getValidationErrors } from '../utils/validationErrors';

const blank = {
  title: '', content: '', status: 'closed', location: '', category_id: '', job_type: '',
  salary_min: '', salary_max: '', experience_level: '', required_skills: '',
  target_major_codes: [], target_career_path_slugs: [], internship_details: '',
  internship_duration_weeks: '', course_details: '', course_fee_amount: '', course_fee_currency: 'JOD',
};

export default function CompanyJobsPage() {
  const { t, i18n } = useTranslation();
  const { notify } = useToast();
  const confirm = useConfirm();
  const [profile, setProfile] = useState(null);
  const [items, setItems] = useState([]);
  const [majors, setMajors] = useState([]);
  const [paths, setPaths] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ last_page: 1 });
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [writing, setWriting] = useState(false);
  const [actionId, setActionId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(false);
    Promise.all([
      api.get('/company/profile', { signal: controller.signal }),
      api.get('/company/jobs', { params: { page }, signal: controller.signal }),
      api.get('/majors', { signal: controller.signal }),
      api.get('/career-paths', { signal: controller.signal }),
      api.get('/categories', { signal: controller.signal }),
    ]).then(([company, jobs, majorResult, pathResult, categoryResult]) => {
      if (controller.signal.aborted) return;
      const result = getApiData(jobs);
      setProfile(getApiData(company));
      setItems(getApiItems(result));
      setPagination(result.pagination || { last_page: 1 });
      setMajors(getApiItems(getApiData(majorResult)));
      setPaths(getApiItems(getApiData(pathResult)));
      setCategories(getApiItems(getApiData(categoryResult)));
      if (page > (result.pagination?.last_page || 1)) setPage(result.pagination?.last_page || 1);
    }).catch(() => { if (!controller.signal.aborted) setLoadError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, retry]);

  const verified = profile?.verification_status === 'verified';
  const typed = Boolean(profile?.provider_type);
  const isTypedPost = typed && (!editing || Boolean(editing.provider_type));
  const name = (item) => i18n.language === 'ar' ? item.name_ar : item.name_en;
  const refresh = () => setRetry((value) => value + 1);

  function open(item = null) {
    setEditing(item);
    setForm(item ? {
      title: item.title || '', content: item.description || '', status: item.status || 'closed',
      location: item.location || '', category_id: String(item.category_id || ''), job_type: item.job_type || '',
      salary_min: item.salary_min ?? '', salary_max: item.salary_max ?? '', experience_level: item.experience_level || '', required_skills: (item.required_skills || []).join(', '),
      target_major_codes: item.target_major_codes || [], target_career_path_slugs: item.target_career_path_slugs || [],
      internship_details: item.internship_details || '', internship_duration_weeks: item.internship_duration_weeks ?? '',
      course_details: item.course_details || '', course_fee_amount: item.course_fee_amount ?? '',
      course_fee_currency: item.course_fee_currency || 'JOD',
    } : { ...blank, target_major_codes: [], target_career_path_slugs: [] });
    setErrors({});
    setModalOpen(true);
  }

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  }

  function toggleTarget(field, value) {
    const selected = form[field].includes(value);
    change(field, selected ? form[field].filter((item) => item !== value) : [...form[field], value]);
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    const problems = {};
    if (!form.title.trim()) problems.title = t('validation.required');
    if (!form.content.trim()) problems.content = t('validation.required');
    if (isTypedPost && !form.target_major_codes.length) problems.target_major_codes = t('provider.targetRequired');
    if (isTypedPost && !form.target_career_path_slugs.length) problems.target_career_path_slugs = t('provider.targetRequired');
    if (isTypedPost && profile.provider_type === 'course_provider' && (form.course_fee_amount === '' || Number(form.course_fee_amount) < 0)) problems.course_fee_amount = t('provider.feeRequired');
    if (!isTypedPost && !form.category_id) problems.category_id = t('validation.required');
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const payload = {
      title: form.title.trim(), content: form.content.trim(), status: verified ? form.status : 'closed',
      location: form.location.trim() || null,
      category_id: form.category_id ? Number(form.category_id) : null,
    };
    if (isTypedPost) {
      payload.target_major_codes = form.target_major_codes;
      payload.target_career_path_slugs = form.target_career_path_slugs;
      if (profile.provider_type === 'internship_provider') {
        payload.internship_details = form.internship_details.trim() || null;
        payload.internship_duration_weeks = form.internship_duration_weeks === '' ? null : Number(form.internship_duration_weeks);
      } else {
        payload.course_details = form.course_details.trim() || null;
        payload.course_fee_amount = Number(form.course_fee_amount);
        payload.course_fee_currency = form.course_fee_currency.trim().toUpperCase();
      }
    } else {
      payload.job_type = form.job_type.trim() || 'Full-time';
      payload.salary_min = form.salary_min === '' ? null : Number(form.salary_min);
      payload.salary_max = form.salary_max === '' ? null : Number(form.salary_max);
      payload.experience_level = form.experience_level.trim() || null;
      payload.required_skills = form.required_skills.split(',').map((skill) => skill.trim()).filter(Boolean);
    }
    setBusy(true);
    try {
      if (editing) await api.put(`/company/jobs/${editing.id}`, payload);
      else await api.post('/company/jobs', payload);
      notify(t(editing ? 'provider.updated' : 'provider.created'));
      setModalOpen(false);
      refresh();
    } catch (reason) {
      const fields = getValidationErrors(reason, { normalizeField: (field) => field.split('.')[0], messageForField: () => t('provider.checkFields') });
      if (fields && Object.keys(fields).length) setErrors(fields);
      else notify(t('provider.saveError'), 'error');
    } finally { setBusy(false); }
  }

  async function writeDescription() {
    if (!form.title.trim()) { setErrors({ title: t('validation.required') }); return; }
    setWriting(true);
    try {
      const response = await api.post('/company/jobs/ai-description', {
        title: form.title.trim(), category_id: form.category_id ? Number(form.category_id) : undefined,
        job_type: form.job_type, location: form.location.trim() || undefined,
      });
      const draft = getApiData(response);
      setForm((current) => ({ ...current, content: draft.description, required_skills: (draft.required_skills || []).join(', ') }));
      notify(t(draft.source === 'fallback' ? 'companyWorkspace.aiFallback' : 'companyWorkspace.aiWritten'));
    } catch { notify(t('companyWorkspace.aiError'), 'error'); }
    finally { setWriting(false); }
  }

  async function changeStatus(item) {
    if (actionId) return;
    setActionId(item.id);
    try {
      await api.patch(`/company/jobs/${item.id}`, { status: item.status === 'active' ? 'closed' : 'active' });
      notify(t('provider.updated'));
      refresh();
    } catch { notify(t('provider.saveError'), 'error'); }
    finally { setActionId(null); }
  }

  async function remove(item) {
    if (!await confirm(t('provider.deleteConfirm', { title: item.title }))) return;
    setActionId(item.id);
    try {
      const response = await api.delete(`/company/jobs/${item.id}`);
      notify(t(getApiData(response).closed ? 'provider.closedInstead' : 'provider.deleted'));
      refresh();
    } catch { notify(t('provider.saveError'), 'error'); }
    finally { setActionId(null); }
  }

  return <section className="space-y-8">
    <header className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-4"><IconBadge icon={BriefcaseBusiness} large /><div><h1 className="section-title">{t('provider.opportunitiesTitle')}</h1><p className="mt-1 text-sm text-[#1C221E]/70">{t('provider.opportunitiesIntro')}</p></div></div><Button onClick={() => open()} disabled={loading || !profile}><Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('provider.create')}</Button></header>
    {profile && <div className="surface-card flex flex-wrap items-center justify-between gap-4"><p className="text-sm">{t('provider.currentType')}: <strong>{t(profile.provider_type ? `provider.${profile.provider_type}` : 'provider.legacy')}</strong></p><Link className="button-secondary" to="/company/profile">{t('provider.changeType')}</Link></div>}
    {!verified && profile && <p className="surface-card text-sm text-[#8E6B4D]" role="status">{t('provider.draftOnly')}</p>}
    {loading ? <div className="grid gap-6 md:grid-cols-2" aria-busy="true" aria-label={t('common.loading')}><div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" /><div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" /></div>
      : loadError ? <div className="surface-card space-y-4"><p role="alert">{t('provider.loadError')}</p><Button onClick={refresh}>{t('seeker.retry')}</Button></div>
        : items.length ? <><div className="grid gap-6 md:grid-cols-2">{items.map((item) => <article key={item.id} className="surface-card flex flex-col gap-4"><h2 className="text-lg font-semibold text-[#2B362E]" dir="auto">{item.title}</h2><p className="text-sm text-[#1C221E]/75">{t(item.provider_type ? `provider.${item.provider_type}` : 'provider.legacy')} · {t(`companyWorkspace.status.${item.status}`)}</p>{item.target_major_codes?.length > 0 && <p className="text-sm" dir="auto">{t('provider.majors')}: {item.target_major_codes.join(', ')}</p>}{item.target_career_path_slugs?.length > 0 && <p className="text-sm" dir="auto">{t('provider.paths')}: {item.target_career_path_slugs.join(', ')}</p>}{item.course_fee_amount != null && <p className="text-sm tabular-nums">{Number(item.course_fee_amount) === 0 ? t('provider.free') : t('provider.fee', { amount: item.course_fee_amount, currency: item.course_fee_currency })}</p>}{item.internship_duration_weeks && <p className="text-sm tabular-nums">{t('provider.weeks', { count: item.internship_duration_weeks })}</p>}<div className="mt-auto flex flex-wrap gap-2"><Button variant="secondary" onClick={() => open(item)}>{t('common.edit')}</Button><Button variant="secondary" onClick={() => changeStatus(item)} loading={actionId === item.id} disabled={!verified && item.status !== 'active'}>{t(item.status === 'active' ? 'provider.close' : 'provider.publish')}</Button><Button variant="secondary" onClick={() => remove(item)} disabled={actionId === item.id}>{t('common.delete')}</Button></div></article>)}</div><PaginationBar page={page} lastPage={pagination.last_page} onChange={setPage} /></>
          : <div className="surface-card flex flex-col items-center gap-4 text-center"><BriefcaseBusiness className="h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h2 className="text-lg font-semibold">{t('provider.emptyTitle')}</h2><p className="text-sm">{t('provider.emptyBody')}</p><Button onClick={() => open()}>{t('provider.create')}</Button></div>}
    {modalOpen && <ModalShell className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C221E]/50 p-4" canClose={!busy} onClose={() => setModalOpen(false)}><form className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm" onSubmit={save} noValidate><div className="flex items-center justify-between gap-4"><h2 className="text-lg font-semibold text-[#2B362E]">{t(editing ? 'provider.edit' : 'provider.create')}</h2><button type="button" className="button-secondary h-10 w-10 px-0" onClick={() => setModalOpen(false)} disabled={busy} aria-label={t('common.close')}><X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /></button></div><p className="text-sm text-[#1C221E]/70">{t(profile.provider_type ? `provider.${profile.provider_type}` : 'provider.legacy')}</p>
      <FormField label={t('provider.title')} value={form.title} onChange={(event) => change('title', event.target.value)} error={errors.title} required />
      <FormField as="textarea" inputClassName="h-32 py-3" label={t('provider.description')} value={form.content} onChange={(event) => change('content', event.target.value)} error={errors.content} required />
      <div className="grid gap-4 sm:grid-cols-2"><FormField label={t('provider.location')} value={form.location} onChange={(event) => change('location', event.target.value)} error={errors.location} /><FormField as="select" label={t('provider.category')} value={form.category_id} onChange={(event) => change('category_id', event.target.value)} error={errors.category_id}><option value="">{t('provider.selectCategory')}</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</FormField></div>
      {isTypedPost ? <><TargetChoices title={t('provider.majors')} options={majors} field="target_major_codes" valueKey="code" selected={form.target_major_codes} onToggle={toggleTarget} name={name} error={errors.target_major_codes} /><TargetChoices title={t('provider.paths')} options={paths} field="target_career_path_slugs" valueKey="slug" selected={form.target_career_path_slugs} onToggle={toggleTarget} name={name} error={errors.target_career_path_slugs} />
        {profile.provider_type === 'internship_provider' ? <div className="grid gap-4 sm:grid-cols-2"><FormField as="textarea" inputClassName="h-28 py-3" label={t('provider.internshipDetails')} value={form.internship_details} onChange={(event) => change('internship_details', event.target.value)} error={errors.internship_details} /><FormField type="number" min="1" step="1" label={t('provider.durationWeeks')} value={form.internship_duration_weeks} onChange={(event) => change('internship_duration_weeks', event.target.value)} error={errors.internship_duration_weeks} /></div>
          : <div className="space-y-4"><FormField as="textarea" inputClassName="h-28 py-3" label={t('provider.courseDetails')} value={form.course_details} onChange={(event) => change('course_details', event.target.value)} error={errors.course_details} /><div className="grid gap-4 sm:grid-cols-2"><FormField type="number" min="0" step="0.01" label={t('provider.feeAmount')} value={form.course_fee_amount} onChange={(event) => change('course_fee_amount', event.target.value)} error={errors.course_fee_amount} required /><FormField label={t('provider.currency')} maxLength={3} value={form.course_fee_currency} onChange={(event) => change('course_fee_currency', event.target.value.toUpperCase())} error={errors.course_fee_currency} required /></div><p className="text-xs text-[#1C221E]/70">{t('provider.lowCostHint')}</p></div>}</>
        : <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><FormField label={t('companyWorkspace.jobType')} value={form.job_type} onChange={(event) => change('job_type', event.target.value)} /><FormField label={t('companyWorkspace.experienceLevel')} value={form.experience_level} onChange={(event) => change('experience_level', event.target.value)} /><FormField type="number" min="0" label={t('companyWorkspace.salaryMin')} value={form.salary_min} onChange={(event) => change('salary_min', event.target.value)} /><FormField type="number" min="0" label={t('companyWorkspace.salaryMax')} value={form.salary_max} onChange={(event) => change('salary_max', event.target.value)} /></div><FormField label={t('companyWorkspace.requirements')} value={form.required_skills} onChange={(event) => change('required_skills', event.target.value)} placeholder={t('companyWorkspace.skillsHint')} /><Button variant="secondary" onClick={writeDescription} loading={writing} disabled={busy}>{t('companyWorkspace.writeAi')}</Button></div>}
      <FormField as="select" label={t('common.status')} value={verified ? form.status : 'closed'} onChange={(event) => change('status', event.target.value)} disabled={!verified}><option value="closed">{t('companyWorkspace.status.closed')}</option><option value="active">{t('companyWorkspace.status.active')}</option></FormField>
      <div className="flex flex-wrap gap-3"><Button type="submit" loading={busy}>{t('common.save')}</Button><Button variant="secondary" onClick={() => setModalOpen(false)} disabled={busy}>{t('common.cancel')}</Button></div>
    </form></ModalShell>}
  </section>;
}

function TargetChoices({ title, options, field, valueKey, selected, onToggle, name, error }) {
  return <fieldset className="space-y-3"><legend className="text-sm font-semibold text-[#2B362E]">{title}</legend><div className="grid gap-3 sm:grid-cols-2">{options.map((item) => <label key={item[valueKey]} className="flex min-w-0 cursor-pointer items-center gap-3 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-4 text-sm hover:border-[#A37E5E] focus-within:ring-2 focus-within:ring-[#A37E5E]"><input type="checkbox" checked={selected.includes(item[valueKey])} onChange={() => onToggle(field, item[valueKey])} className="h-4 w-4 accent-[#2B362E]" /><span dir="auto">{name(item)}</span></label>)}</div>{error && <p className="text-xs text-[#B91C1C]" role="alert">{error}</p>}</fieldset>;
}
