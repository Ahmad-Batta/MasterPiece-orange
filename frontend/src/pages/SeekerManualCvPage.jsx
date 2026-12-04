import { useEffect, useState } from 'react';
import { ArrowLeft, BriefcaseBusiness, GraduationCap, Languages, Plus, Trash2, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import api from '../api/axios';
import Button from '../components/Button';
import FormField from '../components/FormField';
import IconBadge from '../components/IconBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import { getValidationErrors } from '../utils/validationErrors';

const emptyExperience = () => ({ title: '', organization: '', start_date: '', end_date: '', responsibilities: '' });
const emptyEducation = () => ({ degree: '', institution: '', start_date: '', end_date: '' });
const splitItems = (text) => text.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);

function formFromProfile(profile) {
  const [city = '', ...countryParts] = String(profile.city || profile.location || '').split(', ');
  const groups = Array.isArray(profile.skills_grouped) ? profile.skills_grouped : [];
  const technical = groups.filter((group) => group.category !== 'Soft Skills').flatMap((group) => group.items || []);
  const soft = groups.filter((group) => group.category === 'Soft Skills').flatMap((group) => group.items || []);
  return {
    fullName: profile.name || [profile.first_name, profile.last_name].filter(Boolean).join(' '),
    email: profile.email || '', phone: profile.phone || '', city, country: countryParts.join(', '),
    linkedin_url: profile.linkedin_url || '', portfolio_url: profile.portfolio_url || '', bio: profile.bio || '',
    experience: (profile.experience?.length ? profile.experience : [emptyExperience()]).map((item) => ({
      title: item.title || '', organization: item.organization || '', start_date: item.start_date || '',
      end_date: item.end_date || '', responsibilities: (item.bullets || []).join('\n'),
    })),
    education: (profile.education?.length ? profile.education : [emptyEducation()]).map((item) => ({
      degree: item.degree || '', institution: [item.institution, item.location].filter(Boolean).join(', '),
      start_date: item.start_date || '', end_date: item.end_date || '',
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
  const { user, updateCurrentUser } = useAuth();
  const { notify } = useToast();
  const { profile, profileLoading, profileError, reloadProfile, setProfile } = useOutletContext();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (profile && !form) setForm(formFromProfile(profile));
  }, [profile, form]);

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setMessage('');
  }

  function changeRow(section, index, field, value) {
    setForm((current) => ({
      ...current,
      [section]: current[section].map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row),
    }));
    setErrors((current) => ({ ...current, [`${section}.${index}.${field}`]: undefined }));
  }

  function addRow(section) {
    setForm((current) => ({ ...current, [section]: [...current[section], section === 'experience' ? emptyExperience() : emptyEducation()] }));
  }

  function removeRow(section, index) {
    setForm((current) => ({ ...current, [section]: current[section].filter((_, rowIndex) => rowIndex !== index) }));
  }

  async function save(event) {
    event.preventDefault();
    if (!form || saving) return;
    const nameParts = form.fullName.trim().split(/\s+/);
    const problems = {};
    if (nameParts.length < 2) problems.fullName = t('seeker.manualCv.nameError');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) problems.email = t('validation.email');
    const city = [form.city.trim(), form.country.trim()].filter(Boolean).join(', ');
    if (city.length > 100) problems.country = t('seeker.manualCv.locationError');
    form.experience.forEach((row, index) => {
      if (Object.values(row).some((value) => value.trim()) && !row.title.trim()) problems[`experience.${index}.title`] = t('validation.required');
    });
    if (Object.keys(problems).length) { setErrors(problems); setMessage(t('seeker.manualCv.checkFields')); return; }

    const technical = splitItems(form.technical);
    const soft = splitItems(form.soft);
    const skills_grouped = [];
    if (technical.length) skills_grouped.push({ category: 'Technical Skills', items: technical });
    if (soft.length) skills_grouped.push({ category: 'Soft Skills', items: soft });
    const experience = form.experience.filter((row) => Object.values(row).some((value) => value.trim())).map((row) => ({
      title: row.title.trim(), organization: row.organization.trim(), start_date: row.start_date.trim(),
      end_date: row.end_date.trim(), bullets: row.responsibilities.split('\n').map((line) => line.trim()).filter(Boolean),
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

    setSaving(true);
    setErrors({});
    setMessage('');
    try {
      const first_name = nameParts[0];
      const last_name = nameParts.slice(1).join(' ');
      const profileResponse = await api.put('/seeker/profile', {
        first_name, last_name, email: form.email.trim(), phone: form.phone.trim(), city,
        linkedin_url: form.linkedin_url.trim() || null, portfolio_url: form.portfolio_url.trim() || null,
        bio: form.bio.trim(), skills: [...new Set([...technical, ...soft])],
      });
      const updated = getApiData(profileResponse);
      setProfile(updated);
      updateCurrentUser({ ...user, name: updated.name, email: updated.email });

      const cvResponse = await api.post('/seeker/cv/generate', {
        bio: form.bio.trim(), phone: form.phone.trim(), city, linkedin_url: form.linkedin_url.trim(),
        education, experience, skills_grouped, languages, certifications,
      });
      setProfile(getApiData(cvResponse).profile);
      try { localStorage.setItem(`careerhub:seeker-onboarding:${user.id}`, 'seen'); } catch { /* CV still saved. */ }
      notify(t('seeker.manualCv.saved'));
      navigate('/seeker/cv-builder?mode=editor');
    } catch (error) {
      const validation = getValidationErrors(error, {
        normalizeField: (field) => field === 'first_name' || field === 'last_name' ? 'fullName' : field,
        messageForField: () => t('seeker.manualCv.checkFields'),
      });
      if (validation) setErrors(validation);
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
      <Link to="/seeker/onboarding" className="inline-flex h-10 items-center gap-2 rounded-lg text-sm font-medium text-[#2B362E] focus-visible:ring-2 focus-visible:ring-[#A37E5E]"><ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} />{t('seeker.manualCv.back')}</Link>
      <h1 className="section-title">{t('seeker.manualCv.title')}</h1>
      <p className="max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('seeker.manualCv.intro')}</p>
    </header>
    <form onSubmit={save} className="min-w-0 space-y-6" noValidate>
      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <div className="flex items-center gap-3"><IconBadge icon={UserRound} /><h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.contact')}</h2></div>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {field('fullName', { autoComplete: 'name', required: true, maxLength: 101 })}
          {field('email', { type: 'email', autoComplete: 'email', required: true })}
          {field('phone', { type: 'tel', autoComplete: 'tel', maxLength: 50 })}
          {field('city', { autoComplete: 'address-level2' })}
          {field('country', { autoComplete: 'country-name' })}
          {field('linkedin_url', { type: 'url', placeholder: t('seeker.manualCv.linkedinHint') })}
          {field('portfolio_url', { type: 'url', placeholder: t('seeker.manualCv.portfolioHint'), className: 'sm:col-span-2' })}
        </div>
      </fieldset>

      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.summary')}</h2>
        {field('bio', { as: 'textarea', rows: 5, maxLength: 10000, inputClassName: 'h-auto min-h-28 py-2' })}
      </fieldset>

      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><IconBadge icon={BriefcaseBusiness} /><h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.experience')}</h2></div><Button variant="secondary" disabled={form.experience.length >= 30} onClick={() => addRow('experience')}><Plus className="h-4 w-4" strokeWidth={1.75} />{t('seeker.manualCv.addExperience')}</Button></div>
        {form.experience.map((row, index) => <div key={index} className="min-w-0 space-y-4 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-4">
          <div className="flex justify-end"><Button variant="secondary" onClick={() => removeRow('experience', index)}><Trash2 className="h-4 w-4" strokeWidth={1.75} />{t('seeker.manualCv.removeExperience')}</Button></div>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">{rowField('experience', index, 'organization')}{rowField('experience', index, 'title')}{rowField('experience', index, 'start_date', { placeholder: t('seeker.manualCv.dateHint') })}{rowField('experience', index, 'end_date', { placeholder: t('seeker.manualCv.dateHint') })}</div>
          {rowField('experience', index, 'responsibilities', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-24 py-2', placeholder: t('seeker.manualCv.bulletsHint') })}
        </div>)}
      </fieldset>

      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><IconBadge icon={GraduationCap} tone="bronze" /><h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.education')}</h2></div><Button variant="secondary" disabled={form.education.length >= 20} onClick={() => addRow('education')}><Plus className="h-4 w-4" strokeWidth={1.75} />{t('seeker.manualCv.addEducation')}</Button></div>
        {form.education.map((row, index) => <div key={index} className="min-w-0 space-y-4 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-4">
          <div className="flex justify-end"><Button variant="secondary" onClick={() => removeRow('education', index)}><Trash2 className="h-4 w-4" strokeWidth={1.75} />{t('seeker.manualCv.removeEducation')}</Button></div>
          {rowField('education', index, 'degree')}
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">{rowField('education', index, 'institution', { className: 'sm:col-span-2' })}{rowField('education', index, 'start_date', { placeholder: t('seeker.manualCv.dateHint') })}{rowField('education', index, 'end_date', { placeholder: t('seeker.manualCv.dateHint') })}</div>
        </div>)}
      </fieldset>

      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.skills')}</h2>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">{field('technical', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-24 py-2', placeholder: t('seeker.manualCv.skillsHint') })}{field('soft', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-24 py-2', placeholder: t('seeker.manualCv.skillsHint') })}</div>
      </fieldset>

      <fieldset disabled={saving} className="surface-card min-w-0 space-y-4">
        <div className="flex items-center gap-3"><IconBadge icon={Languages} /><h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.manualCv.languagesCertificates')}</h2></div>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">{field('languages', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-24 py-2', placeholder: t('seeker.manualCv.languagesHint') })}{field('certifications', { as: 'textarea', rows: 4, inputClassName: 'h-auto min-h-24 py-2', placeholder: t('seeker.manualCv.certificatesHint') })}</div>
      </fieldset>
      {message && <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">{message}</p>}
      <div className="flex flex-wrap justify-end gap-3"><Button type="submit" loading={saving}>{t('seeker.manualCv.saveAndReview')}</Button></div>
    </form>
  </div>;
}
