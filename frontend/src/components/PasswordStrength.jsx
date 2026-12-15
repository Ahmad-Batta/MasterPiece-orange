import { Check, Circle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { passwordChecks } from '../utils/passwordValidation';

export default function PasswordStrength({ value }) {
  const { t } = useTranslation();
  const checks = passwordChecks(value);
  const met = checks.filter((check) => check.met).length;
  let progressColor = 'bg-[#B91C1C]/70';
  if (met >= 3) progressColor = 'bg-[#A37E5E]';
  if (met === checks.length) progressColor = 'bg-[#15803D]';

  return <div className="min-w-0 space-y-2" aria-live="polite">
    <p className="text-xs leading-relaxed text-[#1C221E]/70">{t('validation.passwordStrengthCount', { count: met, total: checks.length })}</p>
    <div className="flex gap-1" role="progressbar" aria-label={t('validation.passwordStrengthCount', { count: met, total: checks.length })} aria-valuemin={0} aria-valuemax={checks.length} aria-valuenow={met}>
      {checks.map((check, index) => <span key={check.key} className={`h-1.5 flex-1 rounded-full ${index < met ? progressColor : 'bg-[#E5E2D9]'}`} />)}
    </div>
    <ul className="flex min-w-0 flex-wrap gap-x-4 gap-y-1">
      {checks.map((check) => <li key={check.key} className={`inline-flex min-w-0 items-center gap-1 text-xs leading-relaxed ${check.met ? 'text-[#15803D]' : 'text-[#1C221E]/70'}`}>
        {check.met ? <Check className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" /> : <Circle className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
        <span>{t(`validation.passwordChecks.${check.key}`)}</span>
      </li>)}
    </ul>
  </div>;
}
