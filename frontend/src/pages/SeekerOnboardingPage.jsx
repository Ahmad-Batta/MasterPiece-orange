import { displayNumber } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useOutletContext } from 'react-router-dom';
import api from '../api/axios';
import Button from '../components/Button';
import CourseReference from '../components/CourseReference';
import CroppedImageDropzone from '../components/CroppedImageDropzone';
import FormField from '../components/FormField';
import PaginationBar from '../components/PaginationBar';
import ProfileAvatar from '../components/ProfileAvatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { getCompletedCredits, getCourseCredits, normalizeCompletedCourseCodes } from '../utils/courseCredits';

const governorates = ['Amman', 'Zarqa', 'Irbid', 'Aqaba', 'Mafraq', 'Jarash', 'Ajloun', 'Balqa', 'Madaba', 'Karak', 'Tafilah', "Ma'an"];

function validOptionalUrl(value) {
  if (!value.trim()) return true;
  if (value.length > 255) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function SeekerOnboardingPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { setProfile } = useOutletContext();
  const { user, updateCurrentUser } = useAuth();
  const { notify } = useToast();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ fullName: '', universityId: '', governorate: '', phone: '', bio: '', githubUrl: '', linkedinUrl: '', majorId: '', pathId: '', completed: [] });
  const [majors, setMajors] = useState([]);
  const [paths, setPaths] = useState([]);
  const [courses, setCourses] = useState([]);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [savedPhotoUrl, setSavedPhotoUrl] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [loading, setLoading] = useState(true);
  const [courseLoading, setCourseLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [courseError, setCourseError] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [courseAttempt, setCourseAttempt] = useState(0);
  const [coursePage, setCoursePage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(false);
    Promise.all([
      api.get('/seeker/profile', { signal: controller.signal }),
      api.get('/seeker/academic-profile', { signal: controller.signal }),
      api.get('/majors', { signal: controller.signal }),
      api.get('/career-paths', { signal: controller.signal }),
    ]).then(([profileResponse, academicResponse, majorsResponse, pathsResponse]) => {
      if (controller.signal.aborted) return;
      const profile = getApiData(profileResponse);
      const academic = getApiData(academicResponse);
      const city = String(profile.city || profile.location || '').split(',')[0].trim();
      setSavedPhotoUrl(profile.image_url || '');
      setMajors(getApiItems(getApiData(majorsResponse)));
      setPaths(getApiItems(getApiData(pathsResponse)));
      setForm({
        fullName: profile.name || '',
        universityId: String(profile.university_id || ''),
        governorate: governorates.includes(city) ? city : '',
        phone: String(profile.phone || ''),
        bio: profile.bio || '',
        githubUrl: profile.github_url || '',
        linkedinUrl: profile.linkedin_url || '',
        majorId: String(academic.major_id || ''),
        pathId: String(academic.target_career_path_id || ''),
        completed: normalizeCompletedCourseCodes(Array.isArray(academic.completed_course_codes) ? academic.completed_course_codes : []),
      });
    }).catch(() => { if (!controller.signal.aborted) setLoadError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const major = majors.find((item) => String(item.id) === form.majorId);
  const completedHours = getCompletedCredits(courses, form.completed);
  const coursePageCount = Math.max(1, Math.ceil(courses.length / 9));
  const visibleCourses = courses.slice((coursePage - 1) * 9, coursePage * 9);
  const hoursError = completedHours < 9 ? t('academic.hoursBelow') : completedHours > 132 ? t('academic.hoursAbove') : '';
  useEffect(() => {
    if (!major) { setCourses([]); return undefined; }
    const controller = new AbortController();
    setCourseLoading(true);
    setCourseError(false);
    setCourses([]);
    api.get(`/majors/${encodeURIComponent(major.code)}/courses`, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const data = getApiData(response);
        setCourses(getApiItems(data));
      }).catch(() => { if (!controller.signal.aborted) setCourseError(true); })
      .finally(() => { if (!controller.signal.aborted) setCourseLoading(false); });
    return () => controller.abort();
  }, [major?.code, courseAttempt]);

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  }

  function changeMajor(value) {
    setForm((current) => ({ ...current, majorId: value, completed: [] }));
    setErrors((current) => ({ ...current, majorId: '' }));
    setCoursePage(1);
  }

  function toggleCourse(code) {
    setErrors((current) => ({ ...current, hours: '' }));
    setForm((current) => ({
      ...current,
      completed: current.completed.includes(code)
        ? current.completed.filter((item) => item !== code)
        : [...current.completed, code],
    }));
  }

  function validate(currentStep) {
    const next = {};
    if (currentStep === 1) {
      const nameParts = form.fullName.trim().split(/\s+/);
      if (nameParts.length < 2 || nameParts[0].length > 50 || nameParts.slice(1).join(' ').length > 50) next.fullName = t('seekerOnboarding.validation.fullName');
      if (!/^\d{7}$/.test(form.universityId)) next.universityId = t('seekerOnboarding.validation.universityId');
      if (!governorates.includes(form.governorate)) next.governorate = t('seekerOnboarding.validation.governorate');
      if (!/^\d{10}$/.test(form.phone)) next.phone = t('seekerOnboarding.validation.phone');
      if (!validOptionalUrl(form.githubUrl)) next.githubUrl = t('seekerOnboarding.validation.optionalUrl');
      if (!validOptionalUrl(form.linkedinUrl)) next.linkedinUrl = t('seekerOnboarding.validation.optionalUrl');
    }
    if (currentStep === 2 && !majors.some((item) => String(item.id) === form.majorId)) next.majorId = t('seekerOnboarding.validation.major');
    if (currentStep === 3 && !paths.some((item) => String(item.id) === form.pathId)) next.pathId = t('seekerOnboarding.validation.path');
    if (currentStep === 4 && (courseLoading || courseError)) next.courses = t('seekerOnboarding.validation.courses');
    if (currentStep === 4 && !courseLoading && !courseError && hoursError) next.hours = hoursError;
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function nextStep() {
    if (!validate(step)) return;
    setStep(step + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function finish(event) {
    event.preventDefault();
    if (saving) return;
    for (let number = 1; number <= 4; number += 1) {
      if (!validate(number)) { setStep(number); return; }
    }
    const nameParts = form.fullName.trim().split(/\s+/);
    setSaving(true);
    let uploadingPhoto = false;
    try {
      await api.put('/seeker/profile', {
        first_name: nameParts[0],
        last_name: nameParts.slice(1).join(' '),
        city: form.governorate,
        phone: form.phone,
        major: major.name_en,
        university_id: form.universityId,
        bio: form.bio.trim() || null,
        github_url: form.githubUrl.trim() || null,
        linkedin_url: form.linkedinUrl.trim() || null,
      });
      await api.put('/seeker/academic-profile', {
        major_id: Number(form.majorId),
        target_career_path_id: Number(form.pathId),
        completed_credit_hours: completedHours,
        completed_course_codes: form.completed.filter((code) => courses.some((course) => course.code === code)),
      });
      if (photo) {
        uploadingPhoto = true;
        const body = new FormData();
        body.append('image', photo);
        const imageResponse = await api.post('/seeker/image', body);
        const savedImage = getApiData(imageResponse);
        setSavedPhotoUrl(savedImage.image_url || '');
        setPhoto(null);
      }
      const refreshedProfile = await api.get('/seeker/profile');
      setProfile(getApiData(refreshedProfile));
      const userResponse = await api.get('/me');
      updateCurrentUser(getApiData(userResponse).user);
      try { localStorage.setItem(`careerhub:seeker-onboarding:${user.id}`, 'seen'); } catch { /* Saving succeeded without local storage. */ }
      notify(t('seekerOnboarding.saved'));
      navigate('/seeker/dashboard', { replace: true });
    } catch (error) {
      const fields = error.response?.data?.errors || {};
      if (uploadingPhoto) {
        setStep(1);
        setPhotoError(t('seeker.profile.photoError'));
      } else if (fields.first_name || fields.last_name || fields.city || fields.phone || fields.bio || fields.github_url || fields.linkedin_url) {
        setStep(1);
        setErrors({
          fullName: fields.first_name || fields.last_name ? t('seekerOnboarding.validation.fullName') : '',
          governorate: fields.city ? t('seekerOnboarding.validation.governorate') : '',
          phone: fields.phone ? t('seekerOnboarding.validation.phone') : '',
          bio: fields.bio ? t('seekerOnboarding.validation.bio') : '',
          githubUrl: fields.github_url ? t('seekerOnboarding.validation.optionalUrl') : '',
          linkedinUrl: fields.linkedin_url ? t('seekerOnboarding.validation.optionalUrl') : '',
        });
      } else if (fields.university_id) { setStep(1); setErrors({ universityId: t('seekerOnboarding.validation.universityId') }); }
      else if (fields.major_id) { setStep(2); setErrors({ majorId: t('seekerOnboarding.validation.major') }); }
      else if (fields.target_career_path_id) { setStep(3); setErrors({ pathId: t('seekerOnboarding.validation.path') }); }
      else if (fields.completed_credit_hours) { setStep(4); setErrors({ hours: t('seekerOnboarding.validation.hours') }); }
      else if (Object.keys(fields).some((field) => field.startsWith('completed_course_codes'))) { setStep(4); setErrors({ courses: t('seekerOnboarding.validation.courses') }); }
      notify(t('seekerOnboarding.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" role="status" aria-label={t('common.loading')} />;
  if (loadError) return <div className="surface-card space-y-4"><p role="alert">{t('seekerOnboarding.loadError')}</p><Button onClick={() => setAttempt((value) => value + 1)}>{t('seeker.retry')}</Button></div>;

  const name = (item) => i18n.language === 'ar' ? item.name_ar : item.name_en;
  return <div className="mx-auto max-w-4xl min-w-0 space-y-6">
    <header className="space-y-2 border-b border-[#E5E2D9] pb-4"><h1 className="section-title">{t('seekerOnboarding.title')}</h1><p className="max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('seekerOnboarding.intro')}</p><p className="text-sm font-medium tabular-nums">{t('seekerOnboarding.stepOf', { step })} · {t(`seekerOnboarding.steps.${step}`)}</p></header>
    <ol className="grid grid-cols-4 gap-2 sm:gap-4" aria-label={t('seekerOnboarding.progress')}>{[1, 2, 3, 4].map((number) => <li key={number} aria-current={step === number ? 'step' : undefined} className={`flex min-h-16 min-w-0 flex-col items-center justify-center rounded-lg border px-2 py-2 text-center text-xs font-semibold tabular-nums sm:flex-row sm:gap-2 ${number < step ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]' : number === step ? 'border-[#2B362E] bg-[#2B362E] text-white' : 'border-[#E5E2D9] bg-white text-[#1C221E]/70'}`}><span>{displayNumber(number, i18n.language)}</span><span className="w-full min-w-0 break-words leading-tight sm:w-auto">{t(`seekerOnboarding.steps.${number}`)}</span></li>)}</ol>
    <form onSubmit={step === 4 ? finish : (event) => { event.preventDefault(); nextStep(); }} noValidate className="space-y-6">
      <fieldset disabled={saving} className="surface-card space-y-6"><legend className="sr-only">{t(`seekerOnboarding.steps.${step}`)}</legend><h2 className="text-lg font-semibold text-[#2B362E]">{t(`seekerOnboarding.steps.${step}`)}</h2>
        {step === 1 && <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t('seekerOnboarding.fullName')} autoComplete="name" value={form.fullName} onChange={(event) => change('fullName', event.target.value)} error={errors.fullName} required className="sm:col-span-2" />
          <FormField label={t('seekerOnboarding.universityId')} type="text" inputMode="numeric" maxLength={7} value={form.universityId} onChange={(event) => change('universityId', event.target.value)} error={errors.universityId} required />
          <FormField as="select" label={t('seekerOnboarding.governorate')} value={form.governorate} onChange={(event) => change('governorate', event.target.value)} error={errors.governorate} required>
            <option value="">{t('seekerOnboarding.selectGovernorate')}</option>
            {governorates.map((item) => <option key={item} value={item}>{t(`seekerOnboarding.governorates.${item}`)}</option>)}
          </FormField>
          <FormField label={t('seekerOnboarding.phone')} type="tel" inputMode="numeric" autoComplete="tel" maxLength={10} value={form.phone} onChange={(event) => change('phone', event.target.value)} error={errors.phone} required />
          <FormField label={t('seekerOnboarding.githubUrl')} type="url" maxLength={255} value={form.githubUrl} onChange={(event) => change('githubUrl', event.target.value)} error={errors.githubUrl} />
          <FormField label={t('seekerOnboarding.linkedinUrl')} type="url" maxLength={255} value={form.linkedinUrl} onChange={(event) => change('linkedinUrl', event.target.value)} error={errors.linkedinUrl} />
          <FormField label={t('seekerOnboarding.bio')} as="textarea" rows={4} value={form.bio} onChange={(event) => change('bio', event.target.value)} error={errors.bio} className="sm:col-span-2" inputClassName="h-auto min-h-24 py-2" />
          <div className="flex min-w-0 flex-col gap-4 border-t border-[#E5E2D9] pt-4 sm:col-span-2 sm:flex-row sm:items-start">
            <ProfileAvatar src={photoPreview || savedPhotoUrl} name={form.fullName} className="h-20 w-20 shrink-0 text-xl" />
            <div className="min-w-0 flex-1 space-y-2"><CroppedImageDropzone label={t('seeker.profile.changePhoto')} hint={t('uploads.photoHint')} accept="image/jpeg,image/png,image/webp" file={photo} onSelect={(file) => { setPhoto(file); setPhotoError(''); }} error={photoError} invalidMessage={t('seeker.profile.photoInvalid')} disabled={saving} /><p className="text-xs leading-relaxed text-[#1C221E]/75">{t('seeker.profile.photoPublic')}</p></div>
          </div>
        </div>}
        {step === 2 && <FormField as="select" label={t('academic.major')} value={form.majorId} onChange={(event) => changeMajor(event.target.value)} error={errors.majorId} required><option value="">{t('academic.selectMajor')}</option>{majors.map((item) => <option key={item.id} value={item.id}>{name(item)}</option>)}</FormField>}
        {step === 3 && <FormField as="select" label={t('academic.path')} value={form.pathId} onChange={(event) => change('pathId', event.target.value)} error={errors.pathId} required><option value="">{t('academic.selectPath')}</option>{paths.map((item) => <option key={item.id} value={item.id}>{name(item)}</option>)}</FormField>}
        {step === 4 && <div className="space-y-4">
          <p className="text-sm leading-relaxed text-[#1C221E]/75">{t('seekerOnboarding.coursesHint')}</p>
          <FormField label={t('academic.hours')} type="text" value={displayNumber(completedHours, i18n.language)} disabled error={errors.hours || (courseLoading ? '' : hoursError)} dir="ltr" inputClassName="tabular-nums" />
          <p className="text-sm text-[#1C221E]/70">{t('academic.hoursAutomatic')}</p>
          {courseLoading ? <div className="h-40 animate-pulse rounded-lg bg-[#E5E2D9]/60" role="status" aria-label={t('common.loading')} /> : courseError ? <div className="space-y-3"><p role="alert" className="text-sm text-[#B91C1C]">{t('academic.courseError')}</p><Button variant="secondary" onClick={() => setCourseAttempt((value) => value + 1)}>{t('seeker.retry')}</Button></div> : <>
            <p className="text-sm font-medium tabular-nums text-[#2B362E]">{t('academic.completedCount', { count: form.completed.filter((code) => courses.some((course) => course.code === code)).length })}</p>
            <div className="space-y-2">{visibleCourses.map((course) => {
              const selected = form.completed.includes(course.code);
              return <label key={course.code} className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-lg border p-4 text-start transition-colors duration-150 hover:border-[#A37E5E] focus-within:ring-2 focus-within:ring-[#A37E5E] ${selected ? 'border-[#BBF7D0] bg-[#F0FDF4]' : 'border-[#E5E2D9] bg-white'}`}>
                <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#15803D]" checked={selected} onChange={() => toggleCourse(course.code)} />
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#2B362E]"><bdi dir={i18n.language === 'ar' ? 'rtl' : 'ltr'}>{name(course)}</bdi></span><span className="block text-xs text-[#1C221E]/70"><bdi dir={i18n.language === 'ar' ? 'ltr' : 'rtl'}>{i18n.language === 'ar' ? course.name_en : course.name_ar}</bdi></span><span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#1C221E]/75"><span>{t(`academic.types.${course.type}`)}</span><span className="tabular-nums">{t('academic.creditHours', { count: getCourseCredits(course) })}</span><CourseReference code={course.code} /></span></span>
              </label>;
            })}</div>
            <PaginationBar page={coursePage} lastPage={coursePageCount} onChange={setCoursePage} label={t('academic.coursePages')} />
          </>}
          {errors.courses && <p role="alert" className="text-sm text-[#B91C1C]">{errors.courses}</p>}
        </div>}
      </fieldset>
      <div className="flex flex-wrap justify-between gap-3">{step > 1 ? <Button variant="secondary" onClick={() => setStep(step - 1)}>{t('seekerOnboarding.previous')}</Button> : <span />}{step < 4 ? <Button type="submit">{t('seekerOnboarding.next')}</Button> : <Button type="submit" loading={saving} disabled={courseLoading || courseError}>{t('seekerOnboarding.finish')}</Button>}</div>
    </form>
  </div>;
}
