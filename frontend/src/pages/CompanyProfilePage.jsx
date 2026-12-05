import { useState } from 'react';
import { Building2, ShieldCheck } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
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
  const { updateProfileImage } = useAuth();
  const { profile, setProfile, profileLoading, profileError, reloadProfile } = useOutletContext();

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
      )}
    </section>
  );
}
