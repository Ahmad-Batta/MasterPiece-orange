import { Clock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StatusPill from './StatusPill';

const states = {
  verified: { icon: ShieldCheck, tone: 'success' },
  pending: { icon: Clock, tone: 'warning' },
  unverified: { icon: ShieldAlert, tone: 'neutral' },
};

export default function CompanyVerificationStatus({ profile, showDocument = false }) {
  const { t } = useTranslation();
  const status = states[profile.verification_status] ? profile.verification_status : 'unverified';
  const { icon: Icon, tone } = states[status];

  return (
    <div className="flex flex-wrap items-center gap-2" role="status">
      <StatusPill tone={tone}>
        <span className="inline-flex items-center gap-1">
          <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          {t('companyWorkspace.verificationStatus', { status: t(`companyWorkspace.status.${status}`) })}
        </span>
      </StatusPill>
      {showDocument && (
        <span className="text-sm text-[#1C221E]/75">
          {t(profile.has_verification_document ? 'companyProfileUploads.document.attached' : 'companyProfileUploads.document.missing')}
        </span>
      )}
    </div>
  );
}
