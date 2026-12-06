import { Check, Circle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { passwordChecks } from '../utils/passwordValidation';

export default function PasswordStrength({ value }) {
  const { t } = useTranslation();
  const checks = passwordChecks(value);
  const met = checks.filter((check) => check.met).length;

  return <div className="min-w-0 space-y-2" aria-live="polite">
    <p className="text-[10px] leading-relaxed text-[#1C221E]/70">{t('validation.passwordStrengthCount', { count: met, total: checks.length })}</p>
    <ul className="grid min-w-0 grid-cols-5 gap-1">
      {checks.map((check) => <li key={check.key} aria-label={t(`validation.passwordChecks.${check.key}`)} title={t(`validation.passwordChecks.${check.key}`)} className={`flex min-w-0 items-center justify-center gap-0.5 rounded-full border px-1 py-1 text-[10px] leading-none ${check.met ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]' : 'border-[#E5E2D9] bg-[#FAF9F5] text-[#1C221E]/70'}`}>
        {check.met ? <Check className="h-2.5 w-2.5 shrink-0" strokeWidth={1.75} aria-hidden="true" /> : <Circle className="h-2.5 w-2.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
        <span className="min-w-0 truncate">{t(`validation.passwordChecksShort.${check.key}`)}</span>
      </li>)}
    </ul>
  </div>;
}
