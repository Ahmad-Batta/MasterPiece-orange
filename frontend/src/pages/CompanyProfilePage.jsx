import { displayNumber } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { Award, Building2, Clock, Contact, FileText, Globe, GraduationCap, Layers, Link2, MapPin, MapPinned, Monitor, PencilLine, Phone, ShieldCheck, Upload, UserRound } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import FileDropzone from '../components/FileDropzone';
import CompanyLogoField from '../components/CompanyLogoField';
import CompanyProviderChoices from '../components/CompanyProviderChoices';
import CompanyVerificationStatus from '../components/CompanyVerificationStatus';
import IconBadge from '../components/IconBadge';
import ProfileAvatar from '../components/ProfileAvatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import { courseDomains, displayCompanyLocation, displayIndustry } from '../utils/profileOptions';

const uploads = {
  logo: { endpoint: '/company/logo', field: 'image', accept: '.jpg,.jpeg,.png,.webp', maxMb: 2 },
  document: { endpoint: '/company/verification-document', field: 'document', accept: '.pdf,.jpg,.jpeg,.png', maxMb: 5 },
};

function CompanyFileUpload({ kind, profile, onSaved }) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { endpoint, field, accept, maxMb } = uploads[kind];
  const key = `companyProfileUploads.${kind}`;

  function select(next) {
    setError('');
    const extension = next?.name.match(/\.[^.]+$/)?.[0].toLowerCase();
    if (next && (!accept.split(',').includes(extension) || !next.size || next.size > maxMb * 1024 * 1024)) {
      setFile(null);
      setError(t(`${key}.invalid`));
      return;
    }
    setFile(next);
  }

  async function upload() {
    if (!file || busy) return;
    const data = new FormData();
    data.append(field, file);
    setBusy(true);
    setError('');
    try {
      const saved = getApiData(await api.post(endpoint, data));
      if (kind === 'logo' && (!saved.image_url || !saved.logo_url)) {
        setError(t('companyProfileUploads.uploadError'));
        return;
      }
      onSaved(saved);
      setFile(null);
      notify(t(`${key}.success`));
    } catch (reason) {
      setError(t(reason.response?.status === 422 ? `${key}.invalid` : 'companyProfileUploads.uploadError'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      {kind === 'logo' ? (
        <CompanyLogoField accept={accept} src={profile.image_url || profile.logo_url} name={profile.company_name}
          file={file} onSelect={select} error={error} disabled={busy} />
      ) : (
        <FileDropzone compact accept={accept} label={t(`${key}.choose`)} hint={<bdi>{t(`${key}.hint`)}</bdi>}
          file={file} onSelect={select} error={error} disabled={busy} />
      )}
      <Button onClick={upload} loading={busy} disabled={!file} className="mt-auto w-full self-end sm:w-auto">
        {!busy && <Upload className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
        {t(`${key}.submit`)}
      </Button>
    </div>
  );
}

function ProfileFields({ fields }) {
  const { t } = useTranslation();
  const visible = fields.filter(([, , value]) => value);
  if (!visible.length) {
    return <p className="mt-4 text-sm text-[#1C221E]/70">{t('companyWorkspace.unspecified')}</p>;
  }

  return (
    <dl className="mt-4 grid min-w-0 gap-x-6 gap-y-4 text-start text-sm sm:grid-cols-2">
      {visible.map(([Icon, key, value]) => (
        <div key={key} className={['about', 'domains'].includes(key) ? 'sm:col-span-2' : ''}>
          <dt className="flex items-center gap-2 text-sm font-medium text-[#1C221E]/70">
            <Icon className="h-4 w-4 shrink-0 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
            {t(`companyOnboarding.fields.${key}`)}
          </dt>
          <dd className="mt-1 whitespace-pre-wrap ps-6 font-medium leading-7 text-[#2B362E] [overflow-wrap:anywhere]">
            <bdi dir={['phone_number', 'website', 'linkedin_url'].includes(key) ? 'ltr' : 'auto'}>{value}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CompanyInformation({ profile, course }) {
  const { t } = useTranslation();

  function domainLabel(value) {
    if (!value) return '';
    if (value !== 'Technology' && !courseDomains.includes(value)) return t('companyWorkspace.updateSpecialization');
    return displayIndustry(value, t);
  }

  function savedDetail(value, group) {
    if (!value) return '';
    return t(`companyOnboarding.courseOptions.${group}.${value}`, { defaultValue: t('companyWorkspace.unspecified') });
  }

  const master = profile.master_profile || {};
  const [levelOrDuration, outcomeOrCompensation] = master.benefits || [];

  let mode = '';
  if (master.work_mode) {
    mode = t(`companyOnboarding.options.mode.${master.work_mode}`, { defaultValue: t('companyWorkspace.unspecified') });
  }

  let outcome = '';
  if (course) {
    outcome = savedDetail(outcomeOrCompensation, 'outcomes');
  } else if (outcomeOrCompensation) {
    outcome = t(`companyOnboarding.options.compensation.${outcomeOrCompensation}`, { defaultValue: t('companyWorkspace.unspecified') });
  }

  const overview = [
    [FileText, 'about', profile.about],
    [GraduationCap, 'specialization', domainLabel(profile.industry)],
    [Monitor, 'mode', mode],
    [Layers, 'domains', master.tools?.map(domainLabel).join(' · ')],
    [Clock, course ? 'level' : 'duration', course ? savedDetail(levelOrDuration, 'levels') : levelOrDuration],
    [Award, course ? 'highlight' : 'compensation', outcome],
  ];
  const contact = [
    [MapPin, 'governorate', displayCompanyLocation(master.headquarters_country, t)],
    [MapPinned, 'area', displayCompanyLocation(master.headquarters_city, t)],
    [UserRound, 'contact_name', master.username],
    [Phone, 'phone_number', master.phone_number],
    [Globe, 'website', profile.website],
    [Link2, 'linkedin_url', master.linkedin_url],
  ];

  return (
    <section className="surface-card min-w-0 xl:col-span-2">
      <div className="flex items-center gap-3">
        <IconBadge compact icon={FileText} />
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOnboarding.title')}</h2>
          <p className="text-sm text-[#1C221E]/70">{t('companyOnboarding.profileSummary')}</p>
        </div>
      </div>
      <ProfileFields fields={overview} />
      <h3 className="mt-6 flex items-center gap-3 border-t border-[#E5E2D9] pt-6 text-lg font-semibold text-[#2B362E]">
        <IconBadge compact icon={Contact} tone="bronze" />
        {t('admin.companyProfile.contactTitle')}
      </h3>
      <ProfileFields fields={contact} />
    </section>
  );
}

export default function CompanyProfilePage() {
  const { t, i18n } = useTranslation();
  const { notify } = useToast();
  const { updateProfileImage } = useAuth();
  const { profile, setProfile, profileLoading, profileError, reloadProfile } = useOutletContext();
  const [providerType, setProviderType] = useState('');
  const [providerError, setProviderError] = useState('');
  const [savingProvider, setSavingProvider] = useState(false);

  useEffect(() => { setProviderType(profile?.provider_type || ''); }, [profile?.provider_type]);

  async function saveProvider(event) {
    event.preventDefault();
    if (!providerType || savingProvider) return;
    setSavingProvider(true);
    setProviderError('');
    try {
      const response = await api.put('/company/profile', { provider_type: providerType });
      setProfile(getApiData(response));
      notify(t('provider.profileSaved'));
    } catch (reason) {
      setProviderError(t(reason.response?.status === 422 ? 'provider.closeActiveFirst' : 'provider.profileError'));
    } finally { setSavingProvider(false); }
  }

  const score = profile?.profile_score ?? 0;
  const course = profile?.provider_type === 'course_provider';
  const providerLabel = course ? 'provider.course' : 'provider.internship';

  return (
    <section className="min-w-0 space-y-8">
      <header className="flex items-center gap-4">
        <IconBadge icon={Building2} />
        <div className="min-w-0">
          <h1 className="section-title">{t('companyWorkspace.profileTitle')}</h1>
          <p className="mt-1 text-sm text-[#1C221E]/70">{t('companyWorkspace.profileIntro')}</p>
        </div>
      </header>
      {profileLoading ? (
        <div className="grid gap-6 lg:grid-cols-2" role="status" aria-label={t('common.loading')}>
          {[0, 1].map((key) => <div key={key} className="surface-card h-64 animate-pulse bg-[#E5E2D9]/60" />)}
        </div>
      ) : profileError || !profile ? (
        <div className="surface-card" role="alert">
          <p>{t('companyProfileUploads.loadError')}</p>
          <Button className="mt-4" onClick={() => reloadProfile()}>{t('seeker.retry')}</Button>
        </div>
      ) : (
        <div className="space-y-6">
          <header className="surface-card flex min-w-0 flex-wrap items-center gap-4">
            <ProfileAvatar src={profile.image_url || profile.logo_url} name={profile.company_name} className="h-16 w-16 rounded-xl border border-[#E5E2D9] text-xl sm:h-20 sm:w-20" />
            <div className="min-w-0 basis-1/2 grow sm:basis-56">
              <h2 className="text-xl font-semibold text-[#2B362E] [overflow-wrap:anywhere] sm:text-2xl"><bdi dir="auto">{profile.company_name || t('companyWorkspace.unspecified')}</bdi></h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#1C221E]/75">
                <span>{t(profile.provider_type ? providerLabel : 'provider.selectType')}</span>
                {profile.location && <span className="flex min-w-0 items-center gap-1">
                  <MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="min-w-0 [overflow-wrap:anywhere]"><bdi dir="auto">{displayCompanyLocation(profile.location, t)}</bdi></span>
                </span>}
              </div>
            </div>
            <div className="flex w-full flex-wrap items-center justify-between gap-4 sm:w-auto">
              <CompanyVerificationStatus profile={profile} />
              <Link to="/company/onboarding" className="button-primary w-full sm:w-auto">
                <PencilLine className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                {t('companyOnboarding.editProfile')}
              </Link>
            </div>
            <div className="w-full border-t border-[#E5E2D9] pt-4">
              <div className="mb-2 flex items-center justify-between gap-2 text-sm font-medium text-[#2B362E]">
                <span>{t('companyWorkspace.profileScore')}</span>
                <bdi dir="ltr" className="font-semibold tabular-nums">{displayNumber(score, i18n.language)}%</bdi>
              </div>
              <div role="progressbar" aria-label={t('companyWorkspace.profileScore')} aria-valuenow={score}
                aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-[#E5E2D9]">
                <div className="h-full rounded-full bg-[#2B362E]" style={{ width: `${score}%` }} />
              </div>
            </div>
          </header>

          <div className="grid min-w-0 items-start gap-6 xl:grid-cols-3">
            <CompanyInformation profile={profile} course={course} />

            <form className="surface-card min-w-0 space-y-4" onSubmit={saveProvider}>
              <h2 className="flex items-center gap-3 text-lg font-semibold text-[#2B362E]">
                <IconBadge compact icon={Layers} />
                {t('provider.profileTitle')}
              </h2>
              <p className="text-sm leading-relaxed text-[#1C221E]/75">{t('provider.profileHint')}</p>
              <fieldset className="min-w-0" disabled={savingProvider}>
                <legend className="mb-2 text-sm font-semibold text-[#2B362E]">{t('provider.type')}</legend>
                <CompanyProviderChoices compact value={providerType} error={providerError} onChange={(value) => {
                  setProviderType(value);
                  setProviderError('');
                }} />
              </fieldset>
              <Button type="submit" className="w-full" loading={savingProvider} disabled={!providerType || providerType === profile.provider_type}>
                {t('common.save')}
              </Button>
              {course && <p className="border-t border-[#E5E2D9] pt-4 text-sm text-[#1C221E]/75">
                {t('companyWorkspace.courseShare')} <bdi dir="ltr">{displayNumber(20, i18n.language)}%</bdi> · {t(profile.courses_commission_agreed_at ? 'companyWorkspace.courseShareAgreed' : 'companyWorkspace.courseSharePending')}
              </p>}
            </form>
          </div>

          <div className="grid min-w-0 gap-6 md:grid-cols-2">
            <section className="surface-card flex min-w-0 flex-col">
              <CompanyFileUpload kind="logo" profile={profile} onSaved={(saved) => {
                setProfile((current) => ({ ...current, logo_url: saved.logo_url, image_url: saved.image_url, profile_score: saved.profile_score ?? current.profile_score }));
                updateProfileImage(saved.image_url);
              }} />
            </section>
            <section className="surface-card flex min-w-0 flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <IconBadge compact icon={ShieldCheck} tone="bronze" />
                <div className="min-w-0 flex-1">
                  <h2 className="mb-2 text-lg font-semibold text-[#2B362E]">{t('companyProfileUploads.document.title')}</h2>
                  <CompanyVerificationStatus profile={profile} showDocument />
                </div>
              </div>
              <CompanyFileUpload kind="document" onSaved={(saved) => {
                setProfile((current) => ({
                  ...current,
                  has_verification_document: saved.has_verification_document,
                  verification_status: saved.verification_status,
                  profile_score: saved.profile_score ?? current.profile_score,
                }));
              }} />
            </section>
          </div>
        </div>
      )}
    </section>
  );
}
