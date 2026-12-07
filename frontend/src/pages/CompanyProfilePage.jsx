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
import { industries } from '../utils/profileOptions';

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
        ? <CroppedImageDropzone accept={accept} label={t(`${key}.choose`)} hint={t(`${key}.hint`)} file={file} onSelect={select} error={error} invalidMessage={t(`${key}.invalid`)} disabled={busy} />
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
  const industryOption = industries.find(([value]) => value === profile?.industry);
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
        <section className="surface-card min-w-0 space-y-4">
          <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
            <div className="min-w-0"><h2 className="text-lg font-semibold text-[#2B362E]">{t('companyOnboarding.title')}</h2><p className="mt-1 text-sm text-[#1C221E]/70">{t('companyOnboarding.profileSummary')}</p></div>
            <Link to="/company/onboarding" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#2B362E] px-4 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A37E5E]">{t('companyOnboarding.editProfile')}</Link>
          </div>
          <dl className="grid min-w-0 gap-4 text-sm sm:grid-cols-2">
            {[
              ['username', profile.master_profile?.username],
              ['phone_number', [profile.master_profile?.phone_country_code, profile.master_profile?.phone_number].filter(Boolean).join(' ')],
              ['industry', industryOption ? t(`companyOnboarding.industries.${industryOption[1]}`) : profile.industry],
              ['headquarters_city', [profile.master_profile?.headquarters_city, profile.master_profile?.headquarters_country ? t(`seeker.manualCv.countries.${profile.master_profile.headquarters_country}`, { defaultValue: profile.master_profile.headquarters_country }) : ''].filter(Boolean).join(', ')],
              ['website', profile.website],
              ['linkedin_url', profile.master_profile?.linkedin_url],
              ['founded_date', profile.master_profile?.founded_date || profile.master_profile?.founded_year],
              ['company_size', profile.master_profile?.company_size ? t(`companyOnboarding.options.company_size.${profile.master_profile.company_size}`) : ''],
              ['business_model', profile.master_profile?.business_model ? t(`companyOnboarding.options.business_model.${profile.master_profile.business_model}`) : ''],
              ['workflow', profile.master_profile?.workflow ? t(`companyOnboarding.options.workflow.${profile.master_profile.workflow}`) : ''],
              ['work_mode', profile.master_profile?.work_mode ? t(`companyOnboarding.options.work_mode.${profile.master_profile.work_mode}`) : ''],
              ['tools', profile.master_profile?.tools?.join(' · ')],
              ['benefits', profile.master_profile?.benefits?.join(' · ')],
              ['about', profile.about],
            ].filter(([, value]) => value).map(([key, value]) => <div key={key} className="min-w-0"><dt className="font-semibold text-[#2B362E]">{t(`companyOnboarding.fields.${key}`)}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-[#1C221E]/75" dir="auto">{value}</dd></div>)}
          </dl>
        </section>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section className="surface-card min-w-0 space-y-4">
            <div className="flex items-center gap-4">
              <ProfileAvatar src={profile.image_url} name={profile.company_name} className="h-14 w-14" />
              <div className="min-w-0">
                <h2 className="break-words text-lg font-semibold text-[#2B362E]" dir="auto">{profile.company_name}</h2>
                <p className="break-words text-sm text-[#1C221E]/75" dir="auto">
                  {[profile.industry, profile.location].filter(Boolean).join(' · ')}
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
