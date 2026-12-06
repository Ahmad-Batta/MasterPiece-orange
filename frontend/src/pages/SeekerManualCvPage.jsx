import { useEffect, useState } from 'react';
import { BriefcaseBusiness, GraduationCap, Languages, Plus, Trash2, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import Button from '../components/Button';
import FormField from '../components/FormField';
import CroppedImageDropzone from '../components/CroppedImageDropzone';
import IconBadge from '../components/IconBadge';
import ProfileAvatar from '../components/ProfileAvatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { getValidationErrors } from '../utils/validationErrors';
import { countries, isTenDigitPhone, splitLocation } from '../utils/profileOptions';

const emptyExperience = () => ({ title: '', organization: '', start_date: '', end_date: '', responsibilities: '' });
const emptyEducation = () => ({ degree: '', institution: '', start_date: '', end_date: '' });
const splitItems = (text) => text.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
const citiesByCountry = {
  Jordan: ['Amman', 'Irbid', 'Zarqa', 'Aqaba', 'Salt', 'Madaba', 'Karak', 'Mafraq'],
  Palestine: ['Jerusalem', 'Ramallah', 'Nablus', 'Hebron', 'Gaza'],
  'Saudi Arabia': ['Riyadh', 'Jeddah', 'Mecca', 'Medina', 'Dammam'],
  'United Arab Emirates': ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman'],
  Egypt: ['Cairo', 'Alexandria', 'Giza', 'Mansoura'],
  Lebanon: ['Beirut', 'Tripoli', 'Sidon'],
  Iraq: ['Baghdad', 'Basra', 'Erbil', 'Mosul'],
  Syria: ['Damascus', 'Aleppo', 'Homs'],
  Qatar: ['Doha', 'Al Rayyan'],
  Kuwait: ['Kuwait City', 'Hawalli'],
  Oman: ['Muscat', 'Salalah'],
  Bahrain: ['Manama', 'Riffa'],
  'United Kingdom': ['London', 'Manchester', 'Birmingham'],
  'United States': ['New York', 'Chicago', 'Los Angeles'],
  Canada: ['Toronto', 'Montreal', 'Vancouver'],
};
const hasRowContent = (row) => Object.entries(row).some(([key, value]) => key !== 'current' && String(value).trim());
const dateInputValue = (value) => {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (/^\d{4}$/.test(value)) return `${value}-01-01`;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
};

function formFromProfile(profile) {
  const { city, country } = splitLocation(profile.city || profile.location);
  const groups = Array.isArray(profile.skills_grouped) ? profile.skills_grouped : [];
  const technical = groups.filter((group) => group.category !== 'Soft Skills').flatMap((group) => group.items || []);
  const soft = groups.filter((group) => group.category === 'Soft Skills').flatMap((group) => group.items || []);
  return {
    fullName: profile.name || [profile.first_name, profile.last_name].filter(Boolean).join(' '),
    email: profile.email || '', phone: profile.phone || '', city, country,
    linkedin_url: profile.linkedin_url || '', github_url: profile.github_url || '', portfolio_url: profile.portfolio_url || '', bio: profile.bio || '',
    headline: profile.headline || '', major: profile.major || '', category_id: profile.category_id || '',
    projects: (profile.projects || []).map((item) => ({ title: item.title || '', description: item.description || (item.bullets || []).join('\n') })),
    experience: (profile.experience?.length ? profile.experience : [emptyExperience()]).map((item) => ({
      title: item.title || '', organization: item.organization || '', start_date: dateInputValue(item.start_date),
      end_date: dateInputValue(item.end_date), current: Boolean(item.title && (!item.end_date || /^(present|current|now|ongoing|حتى الآن)$/i.test(item.end_date))), responsibilities: (item.bullets || []).join('\n'),
    })),
    education: (profile.education?.length ? profile.education : [emptyEducation()]).map((item) => ({
      degree: item.degree || '', institution: [item.institution, item.location].filter(Boolean).join(', '),
      start_date: dateInputValue(item.start_date), end_date: dateInputValue(item.end_date),
    })),
    technical: groups.length ? technical.join(', ') : (profile.skills || []).join(', '),
    soft: soft.join(', '),
    languages: (profile.languages || []).map((item) => [item.language, item.proficiency].filter(Boolean).join(': ')).join('\n'),
    certifications: (profile.certifications || []).map((item) => [item.title, item.issuer, item.year].filter(Boolean).join(' | ')).join('\n'),
  };
}

export default function SeekerManualCvPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, updateCurrentUser } = useAuth();
  const { notify } = useToast();
  const { profile, profileLoading, profileError, reloadProfile, setProfile } = useOutletContext();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [step, setStep] = useState(() => Math.min(5, Math.max(1, Number(searchParams.get('step')) || 1)));
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState(false);
  const [categoryAttempt, setCategoryAttempt] = useState(0);
  const [photo, setPhoto] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setCategoryError(false);
    api.get('/categories', { signal: controller.signal })
      .then((response) => {
        const items = getApiItems(getApiData(response));
        setCategories(items);
        if (!items.length) setCategoryError(true);
      })
      .catch(() => { if (!controller.signal.aborted) setCategoryError(true); });
    return () => controller.abort();
  }, [categoryAttempt]);

  useEffect(() => {
    if (profile && !form) setForm(formFromProfile(profile));
  }, [profile, form]);

  useEffect(() => {
    if (!photo) return undefined;
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value, ...(field === 'country' ? { city: '' } : {}) }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setMessage('');
  }

  function changeRow(section, index, field, value) {
    setForm((current) => ({
      ...current,
      [section]: current[section].map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value, ...(field === 'current' && value ? { end_date: '' } : {}) } : row),
    }));
    setErrors((current) => ({ ...current, [`${section}.${index}.${field}`]: undefined }));
  }

  function addRow(section) {
    let row = emptyEducation();
    if (section === 'experience') row = emptyExperience();
    if (section === 'projects') row = { title: '', description: '' };
    setForm((current) => ({ ...current, [section]: [...current[section], row] }));
  }

  function removeRow(section, index) {
    setForm((current) => ({ ...current, [section]: current[section].filter((_, rowIndex) => rowIndex !== index) }));
  }

  function nextStep() {
    const problems = {};
    if (step === 1 && form.fullName.trim().split(/\s+/).length < 2) problems.fullName = t('seeker.manualCv.nameError');
    if (step === 2 && !/^\S+@\S+\.\S+$/.test(form.email.trim())) problems.email = t('validation.email');
    if (step === 2 && form.phone.trim() && !isTenDigitPhone(form.phone.trim())) problems.phone = t('validation.tenDigitPhone');
    if (step === 2 && [form.city.trim(), form.country.trim()].filter(Boolean).join(', ').length > 100) problems.country = t('seeker.manualCv.locationError');
    if (step === 3) {
      if (!form.category_id) problems.category_id = t('seeker.manualCv.categoryRequired');
      form.experience.forEach((row, index) => {
        if (hasRowContent(row) && !row.title.trim()) problems[`experience.${index}.title`] = t('validation.required');
        if (!row.current && row.start_date && row.end_date && row.end_date < row.start_date) problems[`experience.${index}.end_date`] = t('seeker.manualCv.dateOrderError');
      });
      form.education.forEach((row, index) => {
        if (row.start_date && row.end_date && row.end_date < row.start_date) problems[`education.${index}.end_date`] = t('seeker.manualCv.dateOrderError');
      });
      form.projects.forEach((row, index) => {
        if (row.description.trim() && !row.title.trim()) problems[`projects.${index}.title`] = t('validation.required');
      });
    }
    if (Object.keys(problems).length) {
      setErrors(problems);
      setMessage(t('seeker.manualCv.checkFields'));
      return;
    }
    setErrors({});
    setMessage('');
    setStep(step + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function selectPhoto(file) {
    setPhotoError('');
    if (!file) {
      setPhoto(null);
      setPhotoPreview('');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size === 0 || file.size > 2 * 1024 * 1024) {
      setPhotoError(t('seeker.profile.photoInvalid'));
      return;
    }
    setPhoto(file);
  }

  async function save(event) {
    event.preventDefault();
    if (!form || saving) return;
    const nameParts = form.fullName.trim().split(/\s+/);
    const problems = {};
    if (nameParts.length < 2) problems.fullName = t('seeker.manualCv.nameError');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) problems.email = t('validation.email');
    if (form.phone.trim() && !isTenDigitPhone(form.phone.trim())) problems.phone = t('validation.tenDigitPhone');
    if (!form.category_id) problems.category_id = t('seeker.manualCv.categoryRequired');
    const city = [form.city.trim(), form.country.trim()].filter(Boolean).join(', ');
    if (city.length > 100) problems.country = t('seeker.manualCv.locationError');
    form.experience.forEach((row, index) => {
      if (hasRowContent(row) && !row.title.trim()) problems[`experience.${index}.title`] = t('validation.required');
      if (!row.current && row.start_date && row.end_date && row.end_date < row.start_date) problems[`experience.${index}.end_date`] = t('seeker.manualCv.dateOrderError');
    });
    form.education.forEach((row, index) => {
      if (row.start_date && row.end_date && row.end_date < row.start_date) problems[`education.${index}.end_date`] = t('seeker.manualCv.dateOrderError');
    });
    form.projects.forEach((row, index) => {
      if (row.description.trim() && !row.title.trim()) problems[`projects.${index}.title`] = t('validation.required');
    });
    if (Object.keys(problems).length) {
      setErrors(problems);
      setMessage(t('seeker.manualCv.checkFields'));
      if (problems.fullName) setStep(1);
      else if (problems.email || problems.phone || problems.country) setStep(2);
      else setStep(3);
      return;
    }

    const technical = splitItems(form.technical);
    const soft = splitItems(form.soft);
    const skills_grouped = [];
    if (technical.length) skills_grouped.push({ category: 'Technical Skills', items: technical });
    if (soft.length) skills_grouped.push({ category: 'Soft Skills', items: soft });
    const experience = form.experience.filter(hasRowContent).map((row) => ({
      title: row.title.trim(), organization: row.organization.trim(), start_date: row.start_date.trim(),
      end_date: row.current ? '' : row.end_date.trim(), bullets: row.responsibilities.split('\n').map((line) => line.trim()).filter(Boolean),
    }));
    const education = form.education.filter((row) => Object.values(row).some((value) => value.trim())).map((row) => {
      const [institution, ...location] = row.institution.split(', ');
      return { degree: row.degree.trim(), institution: institution.trim(), location: location.join(', ').trim(), start_date: row.start_date.trim(), end_date: row.end_date.trim() };
    });
    const languages = form.languages.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
      const [language, ...proficiency] = line.split(':');
      return { language: language.trim(), proficiency: proficiency.join(':').trim() };
    });
    const certifications = form.certifications.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
      const [title, issuer = '', year = ''] = line.split('|');
      return { title: title.trim(), issuer: issuer.trim(), year: year.trim() };
    });
    const projects = form.projects.filter((row) => row.title.trim()).map((row) => ({
      title: row.title.trim(), organization: '', date_range: '',
      bullets: row.description.split('\n').map((line) => line.trim()).filter(Boolean),
    }));

    setSaving(true);
    setErrors({});
    setMessage('');
    try {
      const first_name = nameParts[0];
      const last_name = nameParts.slice(1).join(' ');
      const changingEmail = form.email.trim().toLowerCase() !== user.email.toLowerCase();
      const profileValues = {
        first_name, last_name, email: changingEmail ? user.email : form.email.trim(), phone: form.phone.trim(), city,
        headline: form.headline.trim() || null, major: form.major.trim() || null,
        linkedin_url: form.linkedin_url.trim() || null, github_url: form.github_url.trim() || null,
        portfolio_url: form.portfolio_url.trim() || null,
        bio: form.bio.trim(), skills: [...new Set([...technical, ...soft])],
      };
      if (form.category_id) profileValues.category_id = form.category_id;
      const profileResponse = await api.put('/seeker/profile', profileValues);
      const updated = getApiData(profileResponse);
      setProfile(updated);
      updateCurrentUser({ ...user, name: updated.name, email: updated.email, email_verified: updated.email_verified });
      const cvResponse = await api.post('/seeker/cv/generate', {
        bio: form.bio.trim(), phone: form.phone.trim(), city, linkedin_url: form.linkedin_url.trim(),
        github_url: form.github_url.trim(), portfolio_url: form.portfolio_url.trim(),
        education, experience, projects, skills_grouped, languages, certifications,
      });
      setProfile(getApiData(cvResponse).profile);
      if (photo) {
        const body = new FormData();
        body.append('image', photo);
        const imageResponse = await api.post('/seeker/image', body);
        const withImage = getApiData(imageResponse);
        setProfile(withImage);
        updateCurrentUser({ ...user, name: updated.name, email: updated.email, email_verified: updated.email_verified, image_url: withImage.image_url });
      }
      if (changingEmail) {
        const accountResponse = await api.put('/me/account', { name: updated.name, email: form.email.trim() });
        const account = getApiData(accountResponse).user;
        updateCurrentUser({ ...user, ...account });
        try { localStorage.setItem(`careerhub:seeker-onboarding:${user.id}`, 'seen'); } catch { /* Profile still saved. */ }
        navigate('/verify-email', { replace: true, state: { next: '/seeker/dashboard' } });
        return;
      }
      try { localStorage.setItem(`careerhub:seeker-onboarding:${user.id}`, 'seen'); } catch { /* Profile still saved. */ }
      notify(t('seeker.manualCv.saved'));
      navigate('/seeker/dashboard', { replace: true });
    } catch (error) {
      const validation = getValidationErrors(error, {
        normalizeField: (field) => field === 'first_name' || field === 'last_name' ? 'fullName' : field,
        messageForField: (_, field) => field === 'phone' ? t('validation.tenDigitPhone') : t('seeker.manualCv.checkFields'),
      });
      if (validation) {
        setErrors(validation);
        const firstField = Object.keys(validation)[0] || '';
        if (firstField === 'fullName' || firstField === 'bio') setStep(1);
        else if (['email', 'phone', 'city'].includes(firstField)) setStep(2);
        else if (['headline', 'major', 'category_id'].includes(firstField) || /^(education|experience|projects|skills_grouped)/.test(firstField)) setStep(3);
        else if (['linkedin_url', 'github_url', 'portfolio_url'].includes(firstField) || /^(languages|certifications)/.test(firstField)) setStep(4);
      }
      if (validation?.image) setPhotoError(validation.image);
      setMessage(validation ? t('seeker.manualCv.checkFields') : t('seeker.manualCv.saveFailed'));
    } finally {
      setSaving(false);
    }
  }

  if (!form) return profileError
    ? <div className="surface-card space-y-4"><p role="alert">{t('seeker.profile.loadError')}</p><Button onClick={reloadProfile}>{t('seeker.retry')}</Button></div>
    : <div className="surface-card h-80 animate-pulse bg-[#E5E2D9]/60" aria-busy={profileLoading} aria-label={t('common.loading')} />;

  const field = (name, props = {}) => <FormField label={t(`seeker.manualCv.fields.${name}`)} value={form[name]}
    onChange={(event) => change(name, event.target.value)} error={errors[name]} {...props} />;
  const rowField = (section, index, name, props = {}) => <FormField label={t(`seeker.manualCv.fields.${name}`)}
    value={form[section][index][name]} onChange={(event) => changeRow(section, index, name, event.target.value)}
    error={errors[`${section}.${index}.${name}`]} {...props} />;

  return <div className="mx-auto max-w-4xl min-w-0 space-y-6">
    <header className="space-y-2">
      <h1 className="section-title">{t('seeker.manualCv.title')}</h1>
      <p className="max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('seeker.manualCv.stepOf', { step })} · {t(`seeker.manualCv.steps.${step}`)}</p>
    </header>
    <ol className="grid grid-cols-5 gap-2" aria-label={t('seeker.manualCv.progress')}>
      {[1, 2, 3, 4, 5].map((number) => <li key={number} aria-current={step === number ? 'step' : undefined}
        className={`flex h-10 min-w-0 items-center justify-center rounded-lg border text-xs font-semibold tabular-nums ${number === step ? 'border-[#2B362E] bg-[#2B362E] text-white' : 'border-[#E5E2D9] bg-white text-[#2B362E]'}`}>
        {number}
      </li>)}
    </ol>
    <form onSubmit={step === 5 ? save : (event) => { event.preventDefault(); nextStep(); }} className="min-w-0 space-y-6" noValidate>
      {step === 1 && <>
      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <div className="flex items-center gap-3"><IconBadge icon={UserRound} /><h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.steps.1')}</h2></div>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {field('fullName', { autoComplete: 'name', required: true, maxLength: 101 })}
          <p className="self-end text-sm leading-relaxed text-[#1C221E]/75">{t('seeker.manualCv.accountCreated')}</p>
        </div>
      </fieldset>
      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.summary')}</h2>
        {field('bio', { as: 'textarea', rows: 5, maxLength: 10000, inputClassName: 'h-auto min-h-28 py-2' })}
      </fieldset>
      </>}

      {step === 2 && <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.contact')}</h2>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {field('email', { type: 'email', autoComplete: 'email', required: true })}
          {field('phone', { type: 'tel', autoComplete: 'tel', maxLength: 10, inputMode: 'numeric' })}
          {field('country', { as: 'select', onChange: (event) => change('country', event.target.value), children: <><option value="">{t('seeker.manualCv.countryPlaceholder')}</option>{countries.map((country) => <option key={country} value={country}>{t(`seeker.manualCv.countries.${country}`)}</option>)}{form.country && !countries.includes(form.country) && <option value={form.country}>{form.country}</option>}</> })}
          {field('city', { as: 'select', disabled: !form.country, children: <><option value="">{t('seeker.manualCv.cityPlaceholder')}</option>{(citiesByCountry[form.country] || []).map((city) => <option key={city} value={city}>{t(`seeker.manualCv.cities.${city}`)}</option>)}{form.city && !(citiesByCountry[form.country] || []).includes(form.city) && <option value={form.city}>{form.city}</option>}</> })}
        </div>
      </fieldset>}

      {step === 3 && <>
      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <div className="flex items-center gap-3"><IconBadge icon={BriefcaseBusiness} /><h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.steps.3')}</h2></div>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {field('headline', { maxLength: 50 })}
          {field('major', { maxLength: 100 })}
          <div className="sm:col-span-2">
            <label htmlFor="manual-category" className="mb-2 block text-sm font-semibold text-[#2B362E]">{t('seeker.manualCv.fields.category_id')}</label>
            <select id="manual-category" className="control-input" value={form.category_id} onChange={(event) => change('category_id', event.target.value)} required aria-invalid={Boolean(errors.category_id)} aria-describedby={errors.category_id ? 'manual-category-error' : undefined}>
              <option value="">{t('seeker.manualCv.categoryPlaceholder')}</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            {errors.category_id && <p id="manual-category-error" role="alert" className="mt-1 text-xs text-[#B91C1C]">{errors.category_id}</p>}
            {categoryError && <div className="mt-2 flex flex-wrap items-center gap-2"><p role="status" className="text-xs text-[#1C221E]/75">{t('seeker.manualCv.categoriesUnavailable')}</p><Button variant="secondary" onClick={() => setCategoryAttempt((attempt) => attempt + 1)}>{t('seeker.retry')}</Button></div>}
          </div>
        </div>
      </fieldset>
      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><IconBadge icon={BriefcaseBusiness} /><h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.experience')}</h2></div><Button variant="secondary" disabled={form.experience.length >= 30} onClick={() => addRow('experience')}><Plus className="h-4 w-4" strokeWidth={1.75} />{t('seeker.manualCv.addExperience')}</Button></div>
        {form.experience.map((row, index) => <div key={index} className="min-w-0 space-y-4 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-4">
          <div className="flex justify-end"><Button variant="secondary" onClick={() => removeRow('experience', index)}><Trash2 className="h-4 w-4" strokeWidth={1.75} />{t('seeker.manualCv.removeExperience')}</Button></div>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">{rowField('experience', index, 'organization')}{rowField('experience', index, 'title')}{rowField('experience', index, 'start_date', { type: 'date' })}{rowField('experience', index, 'end_date', { type: 'date', min: row.start_date || undefined, disabled: row.current })}</div>
          <label className="flex items-center gap-2 text-sm text-[#2B362E]"><input type="checkbox" checked={Boolean(row.current)} onChange={(event) => changeRow('experience', index, 'current', event.target.checked)} className="h-4 w-4 accent-[#2B362E]" />{t('seeker.manualCv.currentlyWorking')}</label>
          {rowField('experience', index, 'responsibilities', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-24 py-2', placeholder: t('seeker.manualCv.bulletsHint') })}
        </div>)}
      </fieldset>

      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><IconBadge icon={GraduationCap} tone="bronze" /><h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.education')}</h2></div><Button variant="secondary" disabled={form.education.length >= 20} onClick={() => addRow('education')}><Plus className="h-4 w-4" strokeWidth={1.75} />{t('seeker.manualCv.addEducation')}</Button></div>
        {form.education.map((row, index) => <div key={index} className="min-w-0 space-y-4 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-4">
          <div className="flex justify-end"><Button variant="secondary" onClick={() => removeRow('education', index)}><Trash2 className="h-4 w-4" strokeWidth={1.75} />{t('seeker.manualCv.removeEducation')}</Button></div>
          {rowField('education', index, 'degree')}
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">{rowField('education', index, 'institution', { className: 'sm:col-span-2' })}{rowField('education', index, 'start_date', { type: 'date' })}{rowField('education', index, 'end_date', { type: 'date', min: row.start_date || undefined })}</div>
        </div>)}
      </fieldset>

      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.skills')}</h2>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">{field('technical', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-24 py-2', placeholder: t('seeker.manualCv.skillsHint') })}{field('soft', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-24 py-2', placeholder: t('seeker.manualCv.skillsHint') })}</div>
      </fieldset>

      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.projects')}</h2><Button variant="secondary" disabled={form.projects.length >= 30} onClick={() => addRow('projects')}><Plus className="h-4 w-4" strokeWidth={1.75} />{t('seeker.manualCv.addProject')}</Button></div>
        {form.projects.map((row, index) => <div key={index} className="space-y-4 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-4">
          <div className="flex justify-end"><Button variant="secondary" onClick={() => removeRow('projects', index)}><Trash2 className="h-4 w-4" strokeWidth={1.75} />{t('seeker.manualCv.removeProject')}</Button></div>
          {rowField('projects', index, 'title', { label: t('seeker.manualCv.fields.projectTitle') })}
          {rowField('projects', index, 'description', { as: 'textarea', rows: 3, inputClassName: 'h-auto min-h-24 py-2' })}
        </div>)}
      </fieldset>
      </>}

      {step === 4 && <>
      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.links')}</h2>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {field('linkedin_url', { type: 'url', placeholder: t('seeker.manualCv.linkedinHint') })}
          {field('github_url', { type: 'url', placeholder: t('seeker.manualCv.githubHint') })}
          {field('portfolio_url', { type: 'url', placeholder: t('seeker.manualCv.portfolioHint'), className: 'sm:col-span-2' })}
        </div>
        <p className="text-sm leading-relaxed text-[#1C221E]/75">{t('seeker.manualCv.passwordAlreadySet')} <Link to="/seeker/settings" className="font-semibold underline decoration-[#A37E5E] underline-offset-2">{t('seeker.manualCv.accountSettings')}</Link></p>
      </fieldset>
      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <div className="flex items-center gap-3"><IconBadge icon={Languages} /><h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.languagesCertificates')}</h2></div>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">{field('languages', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-24 py-2', placeholder: t('seeker.manualCv.languagesHint') })}{field('certifications', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-24 py-2', placeholder: t('seeker.manualCv.certificatesHint') })}</div>
      </fieldset>
      </>}

      {step === 5 && <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.steps.5')}</h2>
        <ProfileAvatar src={photoPreview || profile.image_url} name={form.fullName} className="h-20 w-20 text-xl" />
        <CroppedImageDropzone accept="image/jpeg,image/png,image/webp" label={t('seeker.profile.changePhoto')} hint={t('uploads.photoHint')}
          file={photo} onSelect={selectPhoto} error={photoError} invalidMessage={t('seeker.profile.photoInvalid')} disabled={saving} />
        <p className="text-sm leading-relaxed text-[#1C221E]/75">{t('seeker.manualCv.photoOptional')}</p>
      </fieldset>}
      {message && <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">{message}</p>}
    </form>
    <div className="flex flex-wrap justify-between gap-3">
      {step > 1 ? <Button type="button" variant="secondary" onClick={() => { setMessage(''); setStep(step - 1); }}>{t('seeker.manualCv.previous')}</Button> : <span />}
      {step < 5 ? <Button type="button" onClick={nextStep}>{t('seeker.manualCv.next')}</Button> : <Button type="button" loading={saving} onClick={save}>{t('common.save')}</Button>}
    </div>
  </div>;
}
