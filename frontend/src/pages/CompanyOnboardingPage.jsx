import { displayDigits, displayNumber } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { ArrowRight, Check, Circle, BookOpen, GraduationCap, MapPin, ShieldCheck, Building2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import Button from '../components/Button';
import CompanyLogoField from '../components/CompanyLogoField';
import CompanyProviderChoices from '../components/CompanyProviderChoices';
import CompanyVerificationStatus from '../components/CompanyVerificationStatus';
import FileDropzone from '../components/FileDropzone';
import FormField from '../components/FormField';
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
  const { t, i18n } = useTranslation();
  const phoneExample = displayDigits('07XXXXXXXX', i18n.language);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, updateCurrentUser, updateProfileImage } = useAuth();
  const { notify } = useToast();
  const { profile, setProfile, profileLoading, profileError, reloadProfile } = useOutletContext();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [logo, setLogo] = useState(null);
  const [document, setDocument] = useState(null);
  const [step, setStep] = useState(() => Math.min(5, Math.max(1, Math.trunc(Number(searchParams.get('step'))) || 1)));

  useEffect(() => {
    if (profile && !form) setForm(startingForm(profile));
  }, [profile, form]);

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

  function field(name, props = {}) {
    const alignEnd = props.dir === 'ltr' && i18n.dir() === 'rtl';
    return (
      <FormField label={t(`companyOnboarding.fields.${name}`)} value={form[name]}
        onChange={(event) => change(name, event.target.value)} error={errors[name]}
        dir={i18n.dir()} {...props}
        inputClassName={`${alignEnd ? 'text-end' : 'text-start'} ${props.inputClassName || ''}`} />
    );
  }

  const choice = (name, options) => field(name, { as: 'select', required: true, children: <>
    <option value="">{t('companyOnboarding.selectOption')}</option>
    {options.map((option) => <option key={option} value={option}>{t(`companyOnboarding.options.${name}.${option}`)}</option>)}
  </> });
  function courseChoice(name, options, group) {
    const saved = form[name];
    return field(name, {
      as: 'select',
      children: <>
        <option value="">{t('companyOnboarding.selectOption')}</option>
        {saved && !options.includes(saved) && <option value={saved}>{saved}</option>}
        {options.map((value) => <option key={value} value={value}>{displayCourseValue(value, group, t)}</option>)}
      </>,
    });
  }

  const course = form.provider_type === 'course_provider';
  const selectedDomains = form.domains.split(',').map((item) => item.trim()).filter(Boolean);
  const icons = [Building2, BookOpen, MapPin, GraduationCap, ShieldCheck];
  const Icon = icons[step - 1];

  return <section className="mx-auto min-w-0 max-w-5xl space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="section-title">{t('companyOnboarding.title')}</h1>
      <p className="text-sm font-semibold tabular-nums text-[#2B362E]">{t('companyOnboarding.stepOf', { step })}</p>
    </header>
    <ol className="flex items-start" aria-label={t('companyOnboarding.progress')}>
      {[1, 2, 3, 4, 5].map((number) => {
        const current = step === number;
        const completed = number < step;
        const label = t(`companyOnboarding.steps.${number}`);
        return (
          <li key={number} aria-current={current ? 'step' : undefined}
            className="relative flex min-w-0 flex-1 flex-col items-center text-center sm:gap-2">
            {number < icons.length && <span aria-hidden="true"
              className={`absolute start-1/2 top-5 h-px w-full ${completed ? 'bg-[#2B362E]' : 'bg-[#E5E2D9]'}`} />}
            <span className={`relative flex h-10 w-10 items-center justify-center rounded-full border text-sm font-semibold tabular-nums
              ${current ? 'border-[#2B362E] bg-[#2B362E] text-white ring-4 ring-[#2B362E]/10' : completed ? 'border-[#2B362E] bg-[#FAF9F5] text-[#2B362E]' : 'border-[#E5E2D9] bg-white text-[#1C221E]/65'}`}>
              {completed ? <Check className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> : <bdi dir="ltr">{displayNumber(number, i18n.language)}</bdi>}
            </span>
            <span className={`text-sm ${current ? 'font-semibold text-[#2B362E]' : 'text-[#1C221E]/70'}`}>
              {completed && <bdi dir="ltr" className="sr-only">{displayNumber(number, i18n.language)} </bdi>}
              <span className="sr-only sm:not-sr-only">{label}</span>
            </span>
          </li>
        );
      })}
    </ol>
    <form onSubmit={saveStep} noValidate className="surface-card min-w-0 space-y-4">
      <div className="flex items-center gap-3 border-b border-[#E5E2D9] pb-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F5EFEA] text-[#A37E5E]">
          <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h2 id="company-step-title" aria-live="polite" className="text-lg font-semibold text-[#2B362E]">{t(`companyOnboarding.steps.${step}`)}</h2>
      </div>
      <fieldset disabled={saving} aria-labelledby="company-step-title" className="min-w-0 space-y-6">
        {step === 1 && <>
          <div className="space-y-3">
            <h3 className="font-semibold text-[#2B362E]">{t('companyOnboarding.typeQuestion')}</h3>
            <p className="text-sm text-[#1C221E]/70">{t('companyOnboarding.typeHint')}</p>
            <CompanyProviderChoices value={form.provider_type} onChange={(value) => change('provider_type', value)} error={errors.provider_type} />
            {form.provider_type === 'internship_provider' && (
              <p className="border-s-2 border-[#A37E5E] ps-3 text-sm leading-relaxed text-[#2B362E]">{t('provider.trainingFree')}</p>
            )}
          </div>
          <div className="grid min-w-0 gap-6 border-t border-[#E5E2D9] pt-4 lg:grid-cols-2">
            <div className="min-w-0 space-y-4">
              {field('company_name', { required: true, maxLength: 255 })}
              {field('email', { type: 'email', dir: 'ltr', required: true })}
              <div>
                {field('phone_number', { type: 'tel', dir: 'ltr', inputMode: 'numeric', maxLength: 10, placeholder: phoneExample, required: true })}
                <p className="mt-1 text-xs text-[#1C221E]/70">{t('companyOnboarding.phoneHintStart')} <bdi dir="ltr">{phoneExample}</bdi> {t('companyOnboarding.phoneHintEnd')}</p>
              </div>
            </div>
            <CompanyLogoField onboarding accept="image/jpeg,image/png,image/webp" src={profile.image_url || profile.logo_url} name={form.company_name}
              file={logo} onSelect={selectLogo} error={errors.logo} disabled={saving} />
          </div>
        </>}
        {step === 2 && <div className="space-y-6">
          {field('specialization', { as: 'select', inputClassName: form.specialization && !errors.specialization ? 'border-[#2B362E] bg-[#FAF9F5] font-semibold' : '', required: true, children: <>{form.specialization && !courseDomains.includes(form.specialization) && <option value={form.specialization}>{form.specialization}</option>}{courseDomains.map((domain) => <option key={domain} value={domain}>{displayCourseValue(domain, 'domains', t)}</option>)}</> })}
          <div>
            <p className="text-sm font-semibold text-[#2B362E]">{t('companyOnboarding.fields.domains')}</p>
            <p className="mb-3 text-sm text-[#1C221E]/70">{t('companyOnboarding.domainsHint')}</p>
            <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label={t('companyOnboarding.fields.domains')} aria-invalid={Boolean(errors.domains)}>
              {[...new Set([...courseDomains, ...selectedDomains])].map((domain) => {
                const selected = selectedDomains.includes(domain);
                return (
                  <button key={domain} type="button" aria-pressed={selected} onClick={() => toggleDomain(domain)}
                    className={`flex min-h-12 min-w-0 items-center gap-3 rounded-lg border px-4 py-2 text-start text-sm transition-colors duration-150 hover:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:cursor-not-allowed disabled:opacity-50 ${selected ? 'border-[#2B362E] bg-[#2B362E] text-white' : 'border-[#E5E2D9] bg-white text-[#2B362E]'}`}>
                    {selected ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Circle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                    <span className="min-w-0 break-words"><bdi>{displayCourseValue(domain, 'domains', t)}</bdi></span>
                  </button>
                );
              })}
            </div>
            {errors.domains && <p role="alert" className="mt-2 text-xs text-[#B91C1C]">{errors.domains}</p>}
          </div>
        </div>}
        {step === 3 && <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {field('governorate', { as: 'select', required: true, children: <><option value="">{t('companyOnboarding.selectOption')}</option>{governorates.map((name) => <option key={name} value={name}>{t(`companyOnboarding.governorates.${name}`)}</option>)}</> })}
          {field('area', { required: true, maxLength: 80, placeholder: t('companyOnboarding.areaExample') })}
        </div>}
        {step === 4 && <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
          {choice('mode', ['onsite', 'remote', 'hybrid'])}
          {course ? (
            <>
              {courseChoice('level', courseLevels, 'levels')}
              {courseChoice('highlight', courseOutcomes, 'outcomes')}
            </>
          ) : (
            <>
              {field('duration', { placeholder: t('companyOnboarding.durationExample') })}
              {choice('compensation', ['paid', 'unpaid', 'stipend'])}
            </>
          )}
          {field('about', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-28 py-2', className: 'sm:col-span-2 xl:col-span-3', required: true, placeholder: t(course ? 'companyOnboarding.courseSummaryHint' : 'companyOnboarding.trainingSummaryHint') })}
        </div>}
        {step === 5 && <div className="space-y-4">
          <p className="text-sm text-[#1C221E]/70">{t('companyOnboarding.verificationHint')}</p>
          <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {field('registration_number', { dir: 'ltr', placeholder: t('companyOnboarding.registrationExample') })}
            {field('contact_name', { required: true, maxLength: 100 })}
            {field('website', { type: 'url', dir: 'ltr', placeholder: 'https://example.com' })}
            {field('linkedin_url', { type: 'url', dir: 'ltr', placeholder: 'https://linkedin.com/company/example' })}
          </div>
          <div className="space-y-3 border-t border-[#E5E2D9] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-[#2B362E]">{t('companyProfileUploads.document.title')}</h3>
              <CompanyVerificationStatus profile={profile} showDocument />
            </div>
            <FileDropzone compact accept=".pdf,.jpg,.jpeg,.png" label={t('companyOnboarding.documentSelect')} hint={<bdi>{t('companyProfileUploads.document.hint')}</bdi>} file={document} onSelect={selectDocument} error={errors.document} disabled={saving} />
          </div>
          {course && <div className="rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-4"><label className="flex items-start gap-3 text-sm leading-relaxed text-[#1C221E]"><input type="checkbox" checked={form.agreement} onChange={(event) => change('agreement', event.target.checked)} aria-invalid={Boolean(errors.agreement)} className="mt-1 h-4 w-4 shrink-0 accent-[#2B362E] focus-visible:ring-2 focus-visible:ring-[#A37E5E]" /><span>{t('companyOnboarding.agreementStart')} <bdi dir="ltr">{displayNumber(20, i18n.language)}%</bdi> {t('companyOnboarding.agreementEnd')}</span></label>{errors.agreement && <p role="alert" className="mt-2 text-xs text-[#B91C1C]">{errors.agreement}</p>}</div>}
        </div>}
      </fieldset>
      {errors.form && <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">{errors.form}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2D9] pt-4">
        {step > 1 ? <Button variant="secondary" onClick={() => moveTo(step - 1)} disabled={saving}>
          <ArrowRight className="h-4 w-4 ltr:rotate-180" strokeWidth={1.75} aria-hidden="true" />
          {t('companyOnboarding.back')}
        </Button> : <span />}
        <Button type="submit" loading={saving}>
          {t(step === 5 ? 'companyOnboarding.submit' : 'companyOnboarding.next')}
          {step < 5 && <ArrowRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />}
        </Button>
      </div>
    </form>
  </section>;
}
