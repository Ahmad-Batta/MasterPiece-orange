import { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, MapPin, ShieldCheck, Building2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import Button from '../components/Button';
import CroppedImageDropzone from '../components/CroppedImageDropzone';
import FileDropzone from '../components/FileDropzone';
import FormField from '../components/FormField';
import ProfileAvatar from '../components/ProfileAvatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import { getValidationErrors } from '../utils/validationErrors';
import { courseDomains, courseLevels, courseOutcomes, displayCourseValue } from '../utils/profileOptions';

const governorates = ['Amman', 'Irbid', 'Zarqa', 'Balqa', 'Madaba', 'Karak', 'Tafilah', 'Maan', 'Aqaba', 'Mafraq', 'Jerash', 'Ajloun'];

function startingForm(profile) {
  const details = profile.master_profile || {};
  const location = (profile.location || '').split(',');
  const savedDetails = Array.isArray(details.benefits) ? details.benefits : [];
  const registration = (profile.culture || '').match(/(?:Commercial registration number|رقم السجل التجاري):\s*([^\n]+)/);
  return {
    provider_type: profile.provider_type || '',
    company_name: profile.company_name || '',
    email: profile.email || '',
    phone_number: details.phone_number || '',
    specialization: profile.industry && profile.industry !== 'Technology' && profile.industry !== 'Not specified' ? profile.industry : 'Web development',
    domains: Array.isArray(details.tools) ? details.tools.join(', ') : '',
    governorate: details.headquarters_country || location[0]?.trim() || '',
    area: details.headquarters_city || location.slice(1).join(',').trim() || '',
    mode: details.work_mode || '',
    level: profile.provider_type === 'course_provider' ? savedDetails[0] || '' : '',
    highlight: profile.provider_type === 'course_provider' ? savedDetails[1] || '' : '',
    duration: profile.provider_type === 'internship_provider' ? savedDetails[0] || '' : '',
    compensation: profile.provider_type === 'internship_provider' ? savedDetails[1] || '' : '',
    about: profile.about || '',
    registration_number: registration?.[1]?.trim() || '',
    contact_name: details.username || '',
    website: profile.website || '',
    linkedin_url: details.linkedin_url || '',
    agreement: Boolean(profile.courses_commission_agreed_at),
  };
}

function isUrl(value) {
  if (!value.trim()) return true;
  try {
    return ['https:', 'http:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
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
  const [document, setDocument] = useState(null);
  const [step, setStep] = useState(() => Math.min(5, Math.max(1, Number(searchParams.get('step')) || 1)));

  useEffect(() => {
    if (profile && !form) setForm(startingForm(profile));
  }, [profile, form]);

  useEffect(() => {
    if (!logo) {
      setLogoPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(logo);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logo]);

  function change(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function toggleDomain(value) {
    const selected = form.domains.split(',').map((item) => item.trim()).filter(Boolean);
    const next = selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
    change('domains', next.join(', '));
  }

  function moveTo(next) {
    setStep(next);
    setErrors({});
    setSearchParams({ step: String(next) }, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function validate() {
    const next = {};
    if (step === 1) {
      if (!form.provider_type) next.provider_type = t('validation.required');
      if (!form.company_name.trim()) next.company_name = t('validation.required');
      if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = t('validation.email');
      if (!/^07\d{8}$/.test(form.phone_number)) next.phone_number = t('companyOnboarding.phoneRule');
    }
    if (step === 2) {
      if (!form.specialization.trim()) next.specialization = t('validation.required');
      if (!form.domains.trim()) next.domains = t('validation.required');
      if (form.domains.split(',').some((part) => part.trim().length > 80)) next.domains = t('companyOnboarding.domainLength');
    }
    if (step === 3) {
      if (!form.governorate) next.governorate = t('validation.required');
      if (!form.area.trim()) next.area = t('validation.required');
      if (`${form.governorate}, ${form.area}`.length > 100) next.area = t('companyOnboarding.locationLength');
    }
    if (step === 4) {
      if (!form.mode) next.mode = t('validation.required');
      if (!form.about.trim()) next.about = t('validation.required');
    }
    if (step === 5) {
      if (!form.contact_name.trim()) next.contact_name = t('validation.required');
      if (!form.registration_number.trim() && !document && !profile.has_verification_document) next.registration_number = t('companyOnboarding.registrationRequired');
      if (!isUrl(form.website)) next.website = t('companyOnboarding.urlInvalid');
      if (!isUrl(form.linkedin_url)) next.linkedin_url = t('companyOnboarding.urlInvalid');
      if (!form.agreement && form.provider_type === 'course_provider') next.agreement = t('companyOnboarding.agreementRequired');
    }
    return next;
  }

  function selectLogo(file) {
    if (file && (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024)) {
      setErrors((current) => ({ ...current, logo: t('companyProfileUploads.logo.invalid') }));
      return;
    }
    setLogo(file);
    setErrors((current) => ({ ...current, logo: undefined }));
  }

  function selectDocument(file) {
    if (file && (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024)) {
      setErrors((current) => ({ ...current, document: t('companyProfileUploads.document.invalid') }));
      return;
    }
    setDocument(file);
    setErrors((current) => ({ ...current, document: undefined }));
  }

  async function upload(endpoint, field, file) {
    const body = new FormData();
    body.append(field, file);
    return getApiData(await api.post(endpoint, body));
  }

  async function saveStep(event) {
    event.preventDefault();
    if (saving) return;
    const nextErrors = validate();
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      let payload;
      if (step === 1) {
        payload = {
          provider_type: form.provider_type,
          company_name: form.company_name.trim(),
          email: form.email.trim(),
          master_profile: { phone_country_code: '+962', phone_number: form.phone_number },
        };
      }
      if (step === 2) {
        payload = {
          industry: form.specialization.trim(),
          master_profile: { tools: form.domains.split(',').map((part) => part.trim()).filter(Boolean).slice(0, 30) },
        };
      }
      if (step === 3) {
        payload = {
          location: `${form.governorate}, ${form.area.trim()}`,
          master_profile: { headquarters_country: form.governorate, headquarters_city: form.area.trim() },
        };
      }
      if (step === 4) {
        const details = [form.level, form.highlight, form.duration, form.compensation].filter(Boolean);
        payload = {
          about: form.about.trim(),
          master_profile: { work_mode: form.mode, benefits: details },
        };
      }
      if (step === 5) {
        const existingCulture = (profile.culture || '').replace(/(?:Commercial registration number|رقم السجل التجاري):[^\n]*(?:\n|$)/g, '').trim();
        const registrationLine = form.registration_number.trim() ? t('companyOnboarding.registrationRecord', { number: form.registration_number.trim() }) : '';
        payload = {
          website: form.website.trim() || null,
          master_profile: { username: form.contact_name.trim(), linkedin_url: form.linkedin_url.trim() || null },
          culture: [existingCulture, registrationLine].filter(Boolean).join('\n'),
          ...(form.provider_type === 'course_provider' && form.agreement ? { courses_commission_agreed: true } : {}),
        };
      }
      const saved = getApiData(await api.put('/company/profile', payload));
      setProfile(saved);
      if (step === 1) {
        updateCurrentUser({ ...user, name: saved.company_name, email: saved.email, email_verified: saved.email_verified });
        if (logo) {
          const uploaded = await upload('/company/logo', 'image', logo);
          if (!uploaded.image_url || !uploaded.logo_url) {
            setErrors({ logo: t('companyProfileUploads.uploadError') });
            return;
          }
          setProfile(uploaded);
          updateProfileImage(uploaded.image_url);
          setLogo(null);
        }
      }
      if (step === 5 && document) {
        const uploaded = await upload('/company/verification-document', 'document', document);
        setProfile(uploaded);
        setDocument(null);
      } else if (step === 5 && saved.verification_status === 'unverified') {
        const verified = getApiData(await api.post('/company/verify-request'));
        setProfile(verified);
      }
      if (step === 5) {
        try { localStorage.setItem(`careerhub:company-onboarding:${profile.id}`, 'seen'); } catch { /* Profile is saved on the server. */ }
        notify(t('companyOnboarding.finished'));
        navigate('/company/dashboard', { replace: true });
      } else {
        moveTo(step + 1);
      }
    } catch (reason) {
      const fields = getValidationErrors(reason, {
        normalizeField: (name) => name.split('.').at(-1),
        messageForField: () => t('companyOnboarding.checkFields'),
      });
      setErrors(fields || { form: t('companyOnboarding.saveError') });
    } finally {
      setSaving(false);
    }
  }

  if (!profile || !form) return <section className="surface-card" role="status">
    {profileError ? <><p>{t('companyOnboarding.loadError')}</p><Button onClick={reloadProfile}>{t('seeker.retry')}</Button></> : <div className="h-48 animate-pulse rounded-lg bg-[#E5E2D9]/60" aria-label={t('common.loading')} aria-busy={profileLoading} />}
  </section>;

  const field = (name, props = {}) => <FormField label={t(`companyOnboarding.fields.${name}`)} value={form[name]}
    onChange={(event) => change(name, event.target.value)} error={errors[name]} {...props} />;
  const choice = (name, options) => field(name, { as: 'select', required: true, children: <>
    <option value="">{t('companyOnboarding.selectOption')}</option>
    {options.map((option) => <option key={option} value={option}>{t(`companyOnboarding.options.${name}.${option}`)}</option>)}
  </> });
  const course = form.provider_type === 'course_provider';
  const selectedDomains = form.domains.split(',').map((item) => item.trim()).filter(Boolean);
  const icons = [Building2, BookOpen, MapPin, GraduationCap, ShieldCheck];
  const Icon = icons[step - 1];

  return <section className="space-y-8">
    <header className="flex flex-wrap items-center gap-4">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2B362E]/10 text-[#2B362E]"><Icon className="h-7 w-7" strokeWidth={1.75} aria-hidden="true" /></span>
      <div><p className="text-xs font-medium text-[#A37E5E]">{t('companyOnboarding.stepOf', { step })}</p><h1 className="section-title">{t('companyOnboarding.title')}</h1><p className="mt-1 text-sm text-[#1C221E]/70">{t(`companyOnboarding.steps.${step}`)}</p></div>
    </header>
    <ol className="grid grid-cols-5 gap-2 sm:gap-4" aria-label={t('companyOnboarding.progress')}>
      {[1, 2, 3, 4, 5].map((number) => <li key={number} aria-current={step === number ? 'step' : undefined}
        className={`flex min-h-10 items-center justify-center rounded-lg border px-2 text-xs font-semibold tabular-nums ${step === number ? 'border-[#2B362E] bg-[#2B362E] text-white' : 'border-[#E5E2D9] bg-white text-[#2B362E]'}`}>
        <span dir="ltr">{number}</span><span className="ms-2 hidden sm:inline">{t(`companyOnboarding.steps.${number}`)}</span>
      </li>)}
    </ol>
    <form onSubmit={saveStep} noValidate className="space-y-6">
      <fieldset disabled={saving} className="surface-card space-y-6">
        <legend className="sr-only">{t(`companyOnboarding.steps.${step}`)}</legend>
        {step === 1 && <>
          <div><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOnboarding.typeQuestion')}</h2><p className="mt-1 text-sm text-[#1C221E]/70">{t('companyOnboarding.typeHint')}</p></div>
          <div className="grid gap-6 sm:grid-cols-2">{['course_provider', 'internship_provider'].map((value) => <button key={value} type="button" onClick={() => change('provider_type', value)}
            className={`flex min-h-24 flex-col items-start justify-between rounded-xl border p-6 text-start transition-colors hover:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] ${form.provider_type === value ? 'border-[#2B362E] bg-[#FAF9F5]' : 'border-[#E5E2D9] bg-white'}`}
            aria-pressed={form.provider_type === value}><span className="text-base font-semibold text-[#2B362E]">{t(value === 'course_provider' ? 'provider.course' : 'provider.internship')}</span><span className="text-sm text-[#1C221E]/70">{t(`companyOnboarding.typeDescription.${value}`)}</span></button>)}</div>
          {form.provider_type === 'internship_provider' && <p className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-6 text-sm leading-relaxed text-[#2B362E]">{t('provider.trainingFree')}</p>}
          {errors.provider_type && <p role="alert" className="text-xs text-[#B91C1C]">{errors.provider_type}</p>}
          <div className="grid gap-6 sm:grid-cols-2">{field('company_name', { required: true, maxLength: 255 })}{field('email', { type: 'email', dir: 'ltr', required: true })}{field('phone_number', { type: 'tel', dir: 'ltr', inputMode: 'numeric', maxLength: 10, placeholder: '07XXXXXXXX', required: true })}</div>
          <p className="text-sm text-[#1C221E]/70">{t('companyOnboarding.phoneHintStart')} <bdi dir="ltr">07XXXXXXXX</bdi> {t('companyOnboarding.phoneHintEnd')}</p>
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 text-center">
            <ProfileAvatar src={logoPreview || profile.image_url} name={form.company_name} className="h-20 w-20 rounded-xl" />
            <p className="text-sm text-[#1C221E]/70">{t('companyOnboarding.logoHint')}</p>
            <div className="w-full"><CroppedImageDropzone accept="image/jpeg,image/png,image/webp" actionAbove={t('companyOnboarding.logoSelect')} label={t('companyOnboarding.logoDropPrompt')} hint={<>{t('uploads.imageFormatsLabel')} <bdi dir="ltr">JPG · PNG · WEBP</bdi> · {t('uploads.maxImageSizeLabel')} <bdi dir="ltr">2MB</bdi></>} file={logo} onSelect={selectLogo} error={errors.logo} invalidMessage={t('companyProfileUploads.logo.invalid')} disabled={saving} /></div>
          </div>
        </>}
        {step === 2 && <div className="space-y-6">
          {field('specialization', { as: 'select', required: true, children: <>{form.specialization && !courseDomains.includes(form.specialization) && <option value={form.specialization}>{form.specialization}</option>}{courseDomains.map((domain) => <option key={domain} value={domain}>{displayCourseValue(domain, 'domains', t)}</option>)}</> })}
          <div><p className="mb-2 text-sm font-semibold text-[#2B362E]">{t('companyOnboarding.fields.domains')}</p><div className="flex flex-wrap gap-2" role="group" aria-label={t('companyOnboarding.fields.domains')}>
            {[...new Set([...courseDomains, ...selectedDomains])].map((domain) => <button key={domain} type="button" aria-pressed={selectedDomains.includes(domain)} onClick={() => toggleDomain(domain)} className={`min-h-10 rounded-full border px-4 py-2 text-sm transition-colors duration-150 hover:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:cursor-not-allowed disabled:opacity-50 ${selectedDomains.includes(domain) ? 'border-[#2B362E] bg-[#2B362E] text-white' : 'border-[#E5E2D9] bg-white text-[#2B362E]'}`}>{displayCourseValue(domain, 'domains', t)}</button>)}
          </div>{errors.domains && <p role="alert" className="mt-2 text-xs text-[#B91C1C]">{errors.domains}</p>}<p className="mt-2 text-sm text-[#1C221E]/70">{t('companyOnboarding.domainsHint')}</p></div>
        </div>}
        {step === 3 && <div className="grid gap-6 sm:grid-cols-2">
          {field('governorate', { as: 'select', required: true, children: <><option value="">{t('companyOnboarding.selectOption')}</option>{governorates.map((name) => <option key={name} value={name}>{t(`companyOnboarding.governorates.${name}`)}</option>)}</> })}
          {field('area', { required: true, maxLength: 80, placeholder: t('companyOnboarding.areaExample') })}
        </div>}
        {step === 4 && <div className="grid gap-6 sm:grid-cols-2">
          {choice('mode', course ? ['onsite', 'remote', 'hybrid'] : ['onsite', 'remote', 'hybrid'])}
          {course ? <>{field('level', { as: 'select', children: <><option value="">{t('companyOnboarding.selectOption')}</option>{form.level && !courseLevels.includes(form.level) && <option value={form.level}>{form.level}</option>}{courseLevels.map((level) => <option key={level} value={level}>{displayCourseValue(level, 'levels', t)}</option>)}</> })}{field('highlight', { as: 'select', children: <><option value="">{t('companyOnboarding.selectOption')}</option>{form.highlight && !courseOutcomes.includes(form.highlight) && <option value={form.highlight}>{form.highlight}</option>}{courseOutcomes.map((outcome) => <option key={outcome} value={outcome}>{displayCourseValue(outcome, 'outcomes', t)}</option>)}</> })}</>
            : <>{field('duration', { placeholder: t('companyOnboarding.durationExample') })}{choice('compensation', ['paid', 'unpaid', 'stipend'])}</>}
          {field('about', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-28 py-2 sm:col-span-2', className: 'sm:col-span-2', required: true, placeholder: t(course ? 'companyOnboarding.courseSummaryHint' : 'companyOnboarding.trainingSummaryHint') })}
        </div>}
        {step === 5 && <div className="space-y-6">
          <p className="text-sm text-[#1C221E]/70">{t('companyOnboarding.verificationHint')}</p>
          <div className="grid gap-6 sm:grid-cols-2">
            {field('registration_number', { placeholder: t('companyOnboarding.registrationExample') })}
            {field('contact_name', { required: true, maxLength: 100 })}
            {field('website', { type: 'url', dir: 'ltr', placeholder: 'https://example.com' })}
            {field('linkedin_url', { type: 'url', dir: 'ltr', placeholder: 'https://linkedin.com/company/example' })}
          </div>
          <FileDropzone accept=".pdf,.jpg,.jpeg,.png" label={t('companyOnboarding.documentSelect')} hint={t('companyProfileUploads.document.hint')} file={document} onSelect={selectDocument} error={errors.document} disabled={saving} />
          {errors.registration_number && <p role="alert" className="text-xs text-[#B91C1C]">{errors.registration_number}</p>}
          {course && <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-6"><label className="flex items-start gap-3 text-sm leading-relaxed text-[#1C221E]"><input type="checkbox" checked={form.agreement} onChange={(event) => change('agreement', event.target.checked)} className="mt-1 accent-[#2B362E]" /><span>{t('companyOnboarding.agreementStart')} <bdi dir="ltr">20%</bdi> {t('companyOnboarding.agreementEnd')}</span></label>{errors.agreement && <p role="alert" className="mt-2 text-xs text-[#B91C1C]">{errors.agreement}</p>}</div>}
        </div>}
      </fieldset>
      {errors.form && <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">{errors.form}</p>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {step > 1 ? <Button variant="secondary" onClick={() => moveTo(step - 1)} disabled={saving}>{t('companyOnboarding.back')}</Button> : <span />}
        <Button type="submit" loading={saving}>{t(step === 5 ? 'companyOnboarding.submit' : 'companyOnboarding.next')}</Button>
      </div>
    </form>
  </section>;
}
