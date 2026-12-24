import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { ArrowLeft, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import Button from '../components/Button';
import CompanyApplicationStatusModal from '../components/CompanyApplicationStatusModal';
import ProfileAvatar from '../components/ProfileAvatar';
import StatusPill from '../components/StatusPill';
import { getApiData } from '../utils/apiResponse';

function textDirection(value) {
  return /[\u0600-\u06FF]/.test(String(value || '')) ? 'auto' : 'ltr';
}

function displayDate(value, language) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar-JO' : 'en-US', { dateStyle: 'medium' }).format(date);
}

export default function CompanyApplicantDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [statusOpen, setStatusOpen] = useState(false);
  const backTo = location.state?.from === '/company/dashboard' ? '/company/dashboard' : '/company/applicants';

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    api.get(`/company/applications/${id}`, { signal: controller.signal })
      .then((response) => { if (!controller.signal.aborted) setApplication(getApiData(response)); })
      .catch((failure) => { if (failure.code !== 'ERR_CANCELED') setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, retry]);

  const profile = application?.candidate_profile;
  const fieldAlignment = { textAlign: i18n.language === 'ar' ? 'right' : 'left' };
  const language = i18n.resolvedLanguage === 'ar' ? 'ar' : 'en';
  const major = profile?.academic_major?.[`name_${language}`]
    || (profile?.major ? t(`opportunities.catalogFallback.${profile.major}`, { defaultValue: profile.major }) : null);
  const path = profile?.career_path?.[`name_${language}`];
  const fields = [
    ['email', profile?.email],
    ['major', major],
    ['careerPath', path],
    ['city', profile?.city],
    ['phone', profile?.phone],
    ['universityId', profile?.university_id],
  ];
  const links = [
    ['LinkedIn', profile?.linkedin_url],
    ['GitHub', profile?.github_url],
    [t('applicantDetails.portfolio'), profile?.portfolio_url],
  ].filter(([, url]) => /^https?:\/\//i.test(url || ''));

  return <section className="min-w-0 space-y-6 text-start">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-xs font-medium text-[#A37E5E]">{t('applicantDetails.eyebrow')}</p><h1 className="section-title">{t('applicantDetails.title')}</h1></div>
      <Button variant="secondary" onClick={() => navigate(backTo)}><ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />{t(backTo === '/company/dashboard' ? 'applicantDetails.backOverview' : 'applicantDetails.back')}</Button>
    </div>

    {loading && <div className="surface-card h-48 animate-pulse" role="status" aria-label={t('common.loading')} />}
    {!loading && error && <div className="surface-card space-y-4" role="alert"><p>{t('applicantDetails.loadError')}</p><Button onClick={() => setRetry((value) => value + 1)}>{t('companyApplicants.retry')}</Button></div>}
    {!loading && !error && application && <>
      <header className="surface-card flex flex-wrap items-center justify-between gap-4 py-4">
        <div className="flex min-w-0 items-center gap-3"><ProfileAvatar src={profile?.image_url} name={profile?.name} className="h-14 w-14 shrink-0" /><div className="min-w-0 space-y-1"><h2 className="break-words text-xl font-semibold text-[#2B362E]" style={fieldAlignment}><bdi dir={textDirection(profile?.name)}>{profile?.name}</bdi></h2>{profile?.headline && <p className="text-sm text-[#1C221E]/70" style={fieldAlignment}><bdi dir={textDirection(profile.headline)}>{profile.headline}</bdi></p>}<StatusPill tone={application.status === 'Rejected' ? 'error' : ['Shortlisted', 'Offered'].includes(application.status) ? 'success' : application.status === 'Interview Scheduled' ? 'warning' : 'neutral'}>{t(`companyApplicants.status.${application.status}`, { defaultValue: t('companyApplicants.statusOther') })}</StatusPill></div></div>
        <Button variant="secondary" onClick={() => setStatusOpen(true)}>{t('companyApplicants.decision')}</Button>
      </header>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-start"><section className="surface-card py-5" aria-labelledby="application-title">
        <h3 id="application-title" className="text-lg font-semibold text-[#2B362E]">{t('applicantDetails.application')}</h3>
        <dl className="mt-4 grid grid-cols-1 gap-4">
          <div style={fieldAlignment}><dt className="text-xs text-[#1C221E]/70">{t('applicantDetails.opportunity')}</dt><dd className="mt-1 break-words text-sm font-medium text-[#2B362E]"><bdi dir={textDirection(application.job?.title)}>{application.job?.title || t('applicantDetails.notProvided')}</bdi></dd></div>
          <div style={fieldAlignment}><dt className="text-xs text-[#1C221E]/70">{t('applicantDetails.submittedAt')}</dt><dd className="mt-1 text-sm font-medium text-[#2B362E]"><bdi dir="ltr">{displayDate(application.applied_at, i18n.language) || t('applicantDetails.notProvided')}</bdi></dd></div>
        </dl>
      </section>

      <section className="surface-card py-5" aria-labelledby="profile-title">
        <div className="flex items-center gap-3"><UserRound className="h-5 w-5 text-[#2B362E]" aria-hidden="true" /><h3 id="profile-title" className="text-lg font-semibold text-[#2B362E]">{t('applicantDetails.profile')}</h3></div>
        <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map(([key, value]) => <div key={key} className="min-w-0" style={fieldAlignment}><dt className="text-xs text-[#1C221E]/70">{t(`applicantDetails.${key}`)}</dt><dd className="mt-1 break-all text-sm text-[#2B362E]"><bdi dir={['email', 'phone', 'universityId'].includes(key) ? 'ltr' : textDirection(value)}>{value || t('applicantDetails.notProvided')}</bdi></dd></div>)}
        </dl>
        <div className="mt-6 border-t border-[#E5E2D9] pt-5"><h4 className="text-sm font-semibold text-[#2B362E]">{t('applicantDetails.skills')}</h4>{profile?.skills?.length ? <ul className="mt-3 flex flex-wrap gap-2">{profile.skills.map((skill) => <li key={skill} className="rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-sm" dir={textDirection(skill)}>{skill}</li>)}</ul> : <p className="mt-2 text-sm text-[#1C221E]/70">{t('applicantDetails.notProvided')}</p>}</div>
        <div className="mt-6 border-t border-[#E5E2D9] pt-5"><h4 className="text-sm font-semibold text-[#2B362E]">{t('applicantDetails.bio')}</h4><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#1C221E]/80" dir={textDirection(profile?.bio)}>{profile?.bio || t('applicantDetails.notProvided')}</p></div>
        {links.length > 0 && <div className="mt-6 flex flex-wrap gap-4 border-t border-[#E5E2D9] pt-5">{links.map(([label, url]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="break-all text-sm font-medium text-[#2B362E] underline underline-offset-2 hover:text-[#A37E5E]" dir="ltr">{label}: {url}</a>)}</div>}
      </section></div>

    </>}
    <AnimatePresence>{statusOpen && application && <CompanyApplicationStatusModal application={application} onClose={() => setStatusOpen(false)} onSaved={() => { setStatusOpen(false); setRetry((value) => value + 1); }} />}</AnimatePresence>
  </section>;
}
