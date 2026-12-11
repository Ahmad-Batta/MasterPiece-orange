import { useEffect, useState } from 'react';
import { Building2, ShieldCheck } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import FileDropzone from '../components/FileDropzone';
import CroppedImageDropzone from '../components/CroppedImageDropzone';
import IconBadge from '../components/IconBadge';
import ProfileAvatar from '../components/ProfileAvatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import FormField from '../components/FormField';

const uploads = {
  logo: { endpoint: '/company/logo', field: 'image', accept: '.jpg,.jpeg,.png,.webp', maxMb: 2 },
  document: { endpoint: '/company/verification-document', field: 'document', accept: '.pdf,.jpg,.jpeg,.png', maxMb: 5 },
};

function CompanyFileUpload({ kind, onSaved }) {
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
    <div className="space-y-4">
      {kind === 'logo'
        ? <CroppedImageDropzone accept={accept} label={t(`${key}.choose`)} hint={<>{t('uploads.imageFormatsLabel')} <bdi dir="ltr">JPG · PNG · WEBP</bdi> · {t('uploads.maxImageSizeLabel')} <bdi dir="ltr">2MB</bdi></>} file={file} onSelect={select} error={error} invalidMessage={t(`${key}.invalid`)} disabled={busy} />
        : <FileDropzone accept={accept} label={t(`${key}.choose`)} hint={t(`${key}.hint`)} file={file} onSelect={select} error={error} disabled={busy} />}
      <Button onClick={upload} loading={busy} disabled={!file}>{t(`${key}.submit`)}</Button>
    </div>
  );
}

export default function CompanyProfilePage() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const { updateProfileImage } = useAuth();
  const { profile, setProfile, profileLoading, profileError, reloadProfile } = useOutletContext();
  const [providerType, setProviderType] = useState('');
  const [providerError, setProviderError] = useState('');
  const [savingProvider, setSavingProvider] = useState(false);

  const techDomains = [
    'Web development', 'Mobile development', 'AI and data',
    'Cybersecurity', 'Software engineering and QA', 'UI/UX and product design',
  ];
  function domainLabel(value) {
    if (value === 'Technology') return t('companyWorkspace.technology');
    if (!techDomains.includes(value)) return t('companyWorkspace.updateSpecialization');
    return t(`companyOnboarding.courseOptions.domains.${value}`);
  }

  function savedDetail(value, group) {
    if (!value) return '';
    return t(`companyOnboarding.courseOptions.${group}.${value}`, { defaultValue: t('companyWorkspace.unspecified') });
  }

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

  return (
    <section className="space-y-8">
      <header className="flex items-center gap-4">
        <IconBadge icon={Building2} large />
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
        <form className="surface-card space-y-4" onSubmit={saveProvider}>
          <h2 className="text-lg font-semibold text-[#2B362E]">{t('provider.profileTitle')}</h2>
          <p className="text-sm leading-relaxed text-[#1C221E]/75">{t('provider.profileHint')}</p>
          <FormField as="select" label={t('provider.type')} value={providerType} onChange={(event) => setProviderType(event.target.value)} error={providerError} disabled={savingProvider} required>
            <option value="">{t('provider.selectType')}</option>
            <option value="internship_provider">{t('provider.internship')}</option>
            <option value="course_provider">{t('provider.course')}</option>
          </FormField>
          <Button type="submit" loading={savingProvider} disabled={!providerType || providerType === profile.provider_type}>{t('common.save')}</Button>
        </form>
        <div className="surface-card space-y-2 text-sm text-[#1C221E]/75">
          <p>{t('companyWorkspace.profileScore')}: <bdi dir="ltr" className="tabular-nums">{profile.profile_score ?? 0}%</bdi></p>
          <p>{t('companyWorkspace.verificationStatus', { status: t(`companyWorkspace.status.${profile.verification_status}`, { defaultValue: t('companyWorkspace.status.unverified') }) })}</p>
          {profile.provider_type === 'course_provider' && <p>{t('companyWorkspace.courseShare')} <bdi dir="ltr">20%</bdi> · {t(profile.courses_commission_agreed_at ? 'companyWorkspace.courseShareAgreed' : 'companyWorkspace.courseSharePending')}</p>}
        </div>
        <section className="surface-card min-w-0">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 border-b border-[#E5E2D9] pb-6">
            <div className="min-w-0"><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOnboarding.title')}</h2><p className="mt-1 text-sm text-[#1C221E]/70">{t('companyOnboarding.profileSummary')}</p></div>
            <Link to="/company/onboarding" className="button-primary">{t('companyOnboarding.editProfile')}</Link>
          </div>
          <dl className="grid min-w-0 gap-4 pt-6 text-sm sm:grid-cols-2">
            {[
              ['phone_number', profile.master_profile?.phone_number],
              ['specialization', profile.industry ? domainLabel(profile.industry) : ''],
              ['domains', profile.master_profile?.tools?.map(domainLabel).join(' · ')],
              ['governorate', profile.master_profile?.headquarters_country ? t(`companyOnboarding.governorates.${profile.master_profile.headquarters_country}`, { defaultValue: t('companyWorkspace.unspecified') }) : ''],
              ['area', profile.master_profile?.headquarters_city],
              ['website', profile.website],
              ['linkedin_url', profile.master_profile?.linkedin_url],
              ['mode', profile.master_profile?.work_mode ? t(`companyOnboarding.options.mode.${profile.master_profile.work_mode}`, { defaultValue: t('companyWorkspace.unspecified') }) : ''],
              [profile.provider_type === 'course_provider' ? 'level' : 'duration', profile.provider_type === 'course_provider' ? savedDetail(profile.master_profile?.benefits?.[0], 'levels') : profile.master_profile?.benefits?.[0]],
              [profile.provider_type === 'course_provider' ? 'highlight' : 'compensation', profile.provider_type === 'course_provider' ? savedDetail(profile.master_profile?.benefits?.[1], 'outcomes') : profile.master_profile?.benefits?.[1] ? t(`companyOnboarding.options.compensation.${profile.master_profile.benefits[1]}`, { defaultValue: t('companyWorkspace.unspecified') }) : ''],
              ['contact_name', profile.master_profile?.username],
              ['about', profile.about],
            ].filter(([, value]) => value).map(([key, value]) => (
              <div key={key} className={`min-w-0 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-4 ${key === 'about' ? 'sm:col-span-2' : ''}`}>
                <dt className="font-medium text-[#1C221E]/70">{t(`companyOnboarding.fields.${key}`)}</dt>
                <dd className="mt-2 whitespace-pre-wrap break-words text-[#1C221E]" dir={['phone_number', 'website', 'linkedin_url', 'duration'].includes(key) ? 'ltr' : 'auto'}>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section className="surface-card min-w-0 space-y-4">
            <div className="flex items-center gap-4">
              <ProfileAvatar src={profile.image_url} name={profile.company_name} className="h-14 w-14" />
              <div className="min-w-0">
                <h2 className="break-words text-lg font-semibold text-[#2B362E]" dir="auto">{profile.company_name}</h2>
                <p className="break-words text-sm text-[#1C221E]/75" dir="auto">
                  {[profile.provider_type === 'course_provider' ? t('provider.course') : profile.provider_type === 'internship_provider' ? t('provider.internship') : t('provider.selectType'), profile.location].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            <h3 className="font-semibold text-[#2B362E]">{t('companyProfileUploads.logo.title')}</h3>
            <CompanyFileUpload kind="logo" onSaved={(saved) => {
              setProfile((current) => ({ ...current, logo_url: saved.logo_url, image_url: saved.image_url }));
              updateProfileImage(saved.image_url);
            }} />
          </section>
          <section className="surface-card min-w-0 space-y-4">
            <div className="flex items-center gap-4">
              <IconBadge icon={ShieldCheck} large tone="bronze" />
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-[#2B362E]">{t('companyProfileUploads.document.title')}</h2>
                <p className="text-sm text-[#1C221E]/75" role="status">
                  {t('companyWorkspace.verificationStatus', { status: t(`companyWorkspace.status.${profile.verification_status}`) })}
                </p>
              </div>
            </div>
            <p className="text-sm text-[#1C221E]/75" role="status">
              {t(profile.has_verification_document ? 'companyProfileUploads.document.attached' : 'companyProfileUploads.document.missing')}
            </p>
            <CompanyFileUpload kind="document" onSaved={(saved) => {
              setProfile((current) => ({
                ...current,
                has_verification_document: saved.has_verification_document,
                verification_status: saved.verification_status,
              }));
            }} />
          </section>
        </div>
        </div>
      )}
    </section>
  );
}
