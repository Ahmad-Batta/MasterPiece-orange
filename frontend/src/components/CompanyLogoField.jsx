import { displayNumber } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import CroppedImageDropzone from './CroppedImageDropzone';
import ProfileAvatar from './ProfileAvatar';

export default function CompanyLogoField({ src, name, file, onSelect, error, disabled, onboarding = false, accept }) {
  const { t, i18n } = useTranslation();
  const [preview, setPreview] = useState('');

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-center gap-3">
        <ProfileAvatar src={file ? preview : src} name={name} className="h-12 w-12 rounded-xl" />
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[#2B362E]">{t('companyProfileUploads.logo.title')}</h2>
          {onboarding && <p className="text-sm text-[#1C221E]/70">{t('companyOnboarding.logoHint')}</p>}
        </div>
      </div>
      <CroppedImageDropzone compact accept={accept} file={file} onSelect={onSelect} error={error} disabled={disabled}
        invalidMessage={t('companyProfileUploads.logo.invalid')}
        actionAbove={onboarding ? t('companyOnboarding.logoSelect') : undefined}
        label={t(onboarding ? 'companyOnboarding.logoDropPrompt' : 'companyProfileUploads.logo.choose')}
        hint={<>{t('uploads.imageFormatsLabel')} <bdi dir="ltr">JPG · PNG · WEBP</bdi> · {t('uploads.maxImageSizeLabel')} <bdi dir="ltr">{displayNumber(2, i18n.language)}MB</bdi></>}
      />
    </div>
  );
}
