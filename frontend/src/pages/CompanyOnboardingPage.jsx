import { useEffect, useState } from 'react';
import { Building2, ImagePlus, Settings2, Tags, UserRound, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import Button from '../components/Button';
import CroppedImageDropzone from '../components/CroppedImageDropzone';
import FormField from '../components/FormField';
import IconBadge from '../components/IconBadge';
import PasswordStrength from '../components/PasswordStrength';
import ProfileAvatar from '../components/ProfileAvatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import { isStrongPassword } from '../utils/passwordValidation';
import { countries, industries, isTenDigitPhone, splitLocation } from '../utils/profileOptions';
import { getValidationErrors } from '../utils/validationErrors';

const selectOptions = {
  company_size: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'],
  business_model: ['b2b', 'b2c', 'b2g', 'nonprofit', 'mixed', 'other'],
  workflow: ['project', 'agile', 'waterfall', 'lean', 'research', 'clinical', 'other'],
  work_mode: ['onsite', 'hybrid', 'remote', 'flexible'],
};

function initialForm(profile) {
  const master = profile.master_profile || {};
  const savedLocation = profile.location === 'Not specified' ? '' : profile.location;
  const saved = splitLocation(savedLocation);
  const foundedDate = master.founded_date || (master.founded_year ? `${master.founded_year}-01-01` : '');
  return {
    company_name: profile.company_name || '', email: profile.email || '',
    username: master.username || '', phone_country_code: master.phone_country_code || '+962', phone_number: master.phone_number || '',
    current_password: '', password: '', password_confirmation: '',
    industry: profile.industry || '', headquarters_city: master.headquarters_city || saved.city,
    headquarters_country: master.headquarters_country || saved.country,
    website: profile.website || '', linkedin_url: master.linkedin_url || '',
    founded_date: foundedDate, company_size: master.company_size || '', about: profile.about || '',
    business_model: master.business_model || '', workflow: master.workflow || '', work_mode: master.work_mode || '',
    tools: Array.isArray(master.tools) ? master.tools : [], benefits: Array.isArray(master.benefits) ? master.benefits : [],
  };
}

function validUrl(value) {
  if (!value.trim()) return true;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
}

function ChipField({ label, hint, values, onChange, disabled, t }) {
  const [draft, setDraft] = useState('');
  function add() {
    const text = draft.trim();
    if (!text || values.length >= 30) return;
    if (!values.some((item) => item.toLowerCase() === text.toLowerCase())) onChange([...values, text]);
    setDraft('');
  }
  return <div className="min-w-0 space-y-2">
    <label className="block text-sm font-semibold text-[#2B362E]">{label}</label>
    <p className="text-xs leading-relaxed text-[#1C221E]/70">{hint}</p>
    <div className="flex min-w-0 flex-wrap gap-2 rounded-lg border border-[#E5E2D9] bg-white p-3">
      {values.map((item) => <span key={item} className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-full border border-[#E5E2D9] bg-[#FAF9F5] ps-3 text-xs text-[#2B362E]">
        <span className="min-w-0 break-words" dir="auto">{item}</span>
        <button type="button" disabled={disabled} aria-label={t('companyOnboarding.removeChip', { item })}
          onClick={() => onChange(values.filter((value) => value !== item))}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-[#E5E2D9] focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:opacity-50"><X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /></button>
      </span>)}
      <input type="text" value={draft} disabled={disabled || values.length >= 30} maxLength={80} aria-label={label}
        placeholder={t('companyOnboarding.addMore')} onChange={(event) => setDraft(event.target.value)}
        onBlur={add}
        onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); add(); } }}
        className="h-8 min-w-0 flex-1 bg-transparent text-sm text-[#1C221E] outline-none placeholder:text-[#1C221E]/50" />
      <Button variant="secondary" onClick={add} disabled={disabled || !draft.trim() || values.length >= 30} className="h-8 px-3 text-xs">{t('common.add')}</Button>
    </div>
  </div>;
}

export default function CompanyOnboardingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, updateCurrentUser, updateProfileImage } = useAuth();
  const { notify } = useToast();
  const { profile, setProfile, profileLoading, profileError, reloadProfile } = useOutletContext();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [logo, setLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [step, setStep] = useState(() => Math.min(5, Math.max(1, Number(searchParams.get('step')) || 1)));

  useEffect(() => { if (profile && !form) setForm(initialForm(profile)); }, [profile, form]);
  useEffect(() => {
    if (!logo) { setLogoPreview(''); return undefined; }
    const url = URL.createObjectURL(logo);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logo]);

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function goTo(next) {
    setErrors({});
    setStep(next);
    setSearchParams({ step: String(next) }, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function finish() {
    try { localStorage.setItem(`careerhub:company-onboarding:${profile.id}`, 'seen'); } catch { /* Saved profile remains available. */ }
    notify(t('companyOnboarding.finished'));
    navigate('/company/dashboard', { replace: true });
  }

  function validate() {
    const next = {};
    if (step === 1) {
      if (!form.company_name.trim()) next.company_name = t('validation.required');
      if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = t('validation.email');
      if (!form.username.trim()) next.username = t('validation.required');
      if (!/^\+[1-9][0-9]{0,3}$/.test(form.phone_country_code)) next.phone_country_code = t('companyOnboarding.phoneInvalid');
      if (!isTenDigitPhone(form.phone_number.trim())) next.phone_number = t('validation.tenDigitPhone');
      if (form.current_password || form.password || form.password_confirmation) {
        if (!form.current_password) next.current_password = t('validation.required');
        if (!isStrongPassword(form.password)) next.password = t('validation.passwordRequirements');
        if (form.password !== form.password_confirmation) next.password_confirmation = t('validation.passwordConfirmation');
      }
    }
    if (step === 2) {
      if (!form.industry.trim()) next.industry = t('validation.required');
      if (!form.headquarters_city.trim()) next.headquarters_city = t('validation.required');
      if (!form.headquarters_country.trim()) next.headquarters_country = t('validation.required');
      if ([form.headquarters_city, form.headquarters_country].join(', ').length > 100) next.headquarters_city = t('companyOnboarding.locationLength');
      if (!validUrl(form.website)) next.website = t('companyOnboarding.urlInvalid');
      if (!validUrl(form.linkedin_url)) next.linkedin_url = t('companyOnboarding.urlInvalid');
      if (form.founded_date && (form.founded_date < '1800-01-01' || form.founded_date > new Date().toISOString().slice(0, 10))) next.founded_date = t('companyOnboarding.foundedDateInvalid');
    }
    if (step === 4) {
      if (form.tools.some((item) => item.length > 80)) next.tools = t('companyOnboarding.chipLength');
      if (form.benefits.some((item) => item.length > 80)) next.benefits = t('companyOnboarding.chipLength');
    }
    return next;
  }

  async function saveStep(event) {
    event.preventDefault();
    if (saving) return;
    const nextErrors = validate();
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return; }
    setSaving(true);
    setErrors({});
    try {
      let payload = null;
      if (step === 1) payload = {
        company_name: form.company_name.trim(), email: form.email.trim(),
        master_profile: { username: form.username.trim(), phone_country_code: form.phone_country_code.trim(), phone_number: form.phone_number.trim() },
      };
      if (step === 2) payload = {
        industry: form.industry.trim(), location: `${form.headquarters_city.trim()}, ${form.headquarters_country.trim()}`,
        website: form.website.trim() || null, about: form.about.trim(),
        master_profile: { headquarters_city: form.headquarters_city.trim(), headquarters_country: form.headquarters_country.trim(), linkedin_url: form.linkedin_url.trim() || null, founded_date: form.founded_date || null, founded_year: form.founded_date ? Number(form.founded_date.slice(0, 4)) : null, company_size: form.company_size || null },
      };
      if (step === 3) payload = { master_profile: { business_model: form.business_model || null, workflow: form.workflow || null, work_mode: form.work_mode || null } };
      if (step === 4) payload = { master_profile: { tools: form.tools, benefits: form.benefits } };
      if (payload) {
        const saved = getApiData(await api.put('/company/profile', payload));
        setProfile(saved);
        if (step === 1) updateCurrentUser({ ...user, name: saved.company_name, email: saved.email, email_verified: saved.email_verified });
      }
      if (step === 1 && form.password) {
        await api.put('/me/password', { current_password: form.current_password, password: form.password, password_confirmation: form.password_confirmation });
        setForm((current) => ({ ...current, current_password: '', password: '', password_confirmation: '' }));
      }
      if (step === 5 && logo) {
        const body = new FormData();
        body.append('image', logo);
        const saved = getApiData(await api.post('/company/logo', body));
        setProfile(saved);
        updateProfileImage(saved.image_url);
        setLogo(null);
      }
      if (step === 5) finish();
      else goTo(step + 1);
    } catch (reason) {
      const fields = getValidationErrors(reason, { normalizeField: (field) => field.split('.').at(-1), messageForField: (_, field) => field.endsWith('phone_number') ? t('validation.tenDigitPhone') : t('companyOnboarding.checkFields') });
      setErrors(fields || { form: t('companyOnboarding.saveError') });
    } finally { setSaving(false); }
  }

  if (!profile || !form) return <main id="main-content" className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
    {profileError ? <div className="surface-card"><p role="alert">{t('companyOnboarding.loadError')}</p><Button className="mt-4" onClick={reloadProfile}>{t('seeker.retry')}</Button></div>
      : <div className="surface-card h-64 animate-pulse bg-[#E5E2D9]/60" role="status" aria-label={t('common.loading')} aria-busy={profileLoading} />}
  </main>;

  const field = (name, props = {}) => <FormField label={t(`companyOnboarding.fields.${name}`)} value={form[name]}
    onChange={(event) => change(name, event.target.value)} error={errors[name]} {...props} />;
  const select = (name) => field(name, { as: 'select', children: <>
    <option value="">{t('companyOnboarding.selectOption')}</option>
    {selectOptions[name].map((option) => <option key={option} value={option}>{t(`companyOnboarding.options.${name}.${option}`)}</option>)}
  </> });
  const stepIcons = [UserRound, Building2, Settings2, Tags, ImagePlus];
  const Icon = stepIcons[step - 1];

  return <main id="main-content" className="mx-auto w-full max-w-4xl min-w-0 px-4 py-8 sm:px-6 lg:py-12">
    <header className="mb-8 min-w-0 text-center">
      <IconBadge icon={Icon} large tone="bronze" />
      <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-[#2B362E] sm:text-3xl">{t('companyOnboarding.title')}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#1C221E]/70">{t('companyOnboarding.stepOf', { step })} · {t(`companyOnboarding.steps.${step}`)}</p>
    </header>
    <ol className="mb-8 grid grid-cols-5 gap-2" aria-label={t('companyOnboarding.progress')}>
      {[1, 2, 3, 4, 5].map((number) => <li key={number} aria-current={step === number ? 'step' : undefined}
        className={`flex h-10 min-w-0 items-center justify-center rounded-lg border text-xs font-semibold tabular-nums ${step === number ? 'border-[#2B362E] bg-[#2B362E] text-white' : 'border-[#E5E2D9] bg-white text-[#2B362E]'}`}>{number}</li>)}
    </ol>
    <form onSubmit={saveStep} noValidate className="min-w-0 space-y-6">
      <fieldset disabled={saving} className="surface-card min-w-0 space-y-6">
        <legend className="sr-only">{t(`companyOnboarding.steps.${step}`)}</legend>
        <div className="flex min-w-0 items-center gap-3"><IconBadge icon={Icon} /><h2 className="min-w-0 break-words text-lg font-semibold text-[#2B362E]">{t(`companyOnboarding.steps.${step}`)}</h2></div>
        {step === 1 && <>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">{field('company_name', { required: true, maxLength: 255, autoComplete: 'organization' })}{field('username', { required: true, maxLength: 100, autoComplete: 'username' })}</div>
          <p className="text-xs leading-relaxed text-[#1C221E]/70">{t('companyOnboarding.usernameNote')}</p>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">{field('email', { type: 'email', required: true, autoComplete: 'email' })}<div className="grid min-w-0 grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-2">{field('phone_country_code', { type: 'tel', required: true, maxLength: 5 })}{field('phone_number', { type: 'tel', required: true, maxLength: 10, inputMode: 'numeric' })}</div></div>
          <div className="border-t border-[#E5E2D9] pt-6"><p className="text-sm font-semibold text-[#2B362E]">{t('companyOnboarding.passwordHeading')}</p><p className="mt-1 text-xs leading-relaxed text-[#1C221E]/70">{t('companyOnboarding.passwordOptional')}</p></div>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">{field('current_password', { type: 'password', autoComplete: 'current-password' })}{field('password', { type: 'password', autoComplete: 'new-password' })}{field('password_confirmation', { type: 'password', autoComplete: 'new-password' })}</div>
          {form.password && <PasswordStrength value={form.password} />}
        </>}
        {step === 2 && <>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {field('industry', { as: 'select', required: true, children: <><option value="">{t('companyOnboarding.selectOption')}</option>{industries.map(([value, key]) => <option key={key} value={value}>{t(`companyOnboarding.industries.${key}`)}</option>)}{form.industry && !industries.some(([value]) => value === form.industry) && <option value={form.industry}>{form.industry}</option>}</> })}
            {field('headquarters_country', { as: 'select', required: true, children: <><option value="">{t('seeker.manualCv.countryPlaceholder')}</option>{countries.map((item) => <option key={item} value={item}>{t(`seeker.manualCv.countries.${item}`)}</option>)}{form.headquarters_country && !countries.includes(form.headquarters_country) && <option value={form.headquarters_country}>{form.headquarters_country}</option>}</> })}
            {field('headquarters_city', { required: true, maxLength: 80 })}{field('website', { type: 'url', placeholder: 'https://example.com' })}{field('linkedin_url', { type: 'url', placeholder: 'https://linkedin.com/company/example' })}
            {field('founded_date', { type: 'date', min: '1800-01-01', max: new Date().toISOString().slice(0, 10) })}{select('company_size')}</div>
          {field('about', { as: 'textarea', rows: 5, inputClassName: 'h-auto min-h-28 py-2' })}
        </>}
        {step === 3 && <div className="grid min-w-0 gap-4 sm:grid-cols-2">{select('business_model')}{select('workflow')}{select('work_mode')}</div>}
        {step === 4 && <div className="space-y-6">
          <ChipField label={t('companyOnboarding.fields.tools')} hint={t('companyOnboarding.toolsHint')} values={form.tools} onChange={(value) => change('tools', value)} disabled={saving} t={t} />
          <ChipField label={t('companyOnboarding.fields.benefits')} hint={t('companyOnboarding.benefitsHint')} values={form.benefits} onChange={(value) => change('benefits', value)} disabled={saving} t={t} />
          {(errors.tools || errors.benefits) && <p role="alert" className="text-sm text-[#B91C1C]">{errors.tools || errors.benefits}</p>}
        </div>}
        {step === 5 && <div className="mx-auto max-w-md min-w-0 space-y-4 text-center">
          <ProfileAvatar src={logoPreview || profile.image_url} name={form.company_name} className="mx-auto h-20 w-20 rounded-2xl text-xl" />
          <p className="text-sm leading-relaxed text-[#1C221E]/75">{t('companyOnboarding.logoHint')}</p>
          <CroppedImageDropzone accept="image/jpeg,image/png,image/webp" label={t('companyOnboarding.logoSelect')} hint={t('uploads.photoHint')}
            file={logo} onSelect={setLogo} error={errors.image} invalidMessage={t('companyProfileUploads.logo.invalid')} disabled={saving} />
        </div>}
      </fieldset>
      {errors.form && <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">{errors.form}</p>}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        {step > 1 ? <Button variant="secondary" onClick={() => goTo(step - 1)} disabled={saving}>{t('companyOnboarding.back')}</Button> : <span />}
        <Button type="submit" loading={saving}>{t(step === 5 ? 'common.save' : 'companyOnboarding.next')}</Button>
      </div>
    </form>
  </main>;
}
