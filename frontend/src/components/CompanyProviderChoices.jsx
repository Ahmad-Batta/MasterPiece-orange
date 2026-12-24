import { BookOpen, BriefcaseBusiness, Check, Circle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const types = [
  { value: 'course_provider', label: 'provider.course', icon: BookOpen },
  { value: 'internship_provider', label: 'provider.internship', icon: BriefcaseBusiness },
];

export default function CompanyProviderChoices({ value, onChange, error, compact = false }) {
  const { t } = useTranslation();

  return (
    <div role="group" aria-label={t('provider.type')} aria-invalid={Boolean(error)}>
      <div className={compact ? 'grid grid-cols-2 gap-2' : 'grid gap-4 sm:grid-cols-2'}>
        {types.map(({ value: type, label, icon: Icon }) => {
          const selected = type === value;
          return (
            <button key={type} type="button" aria-pressed={selected} onClick={() => onChange(type)}
              className={`flex min-w-0 items-center gap-3 rounded-lg border text-start transition-colors duration-150 hover:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${compact ? 'min-h-10 justify-center px-2' : 'p-4'} ${selected ? 'border-[#2B362E] bg-[#FAF9F5] ring-1 ring-[#2B362E]' : 'border-[#E5E2D9] bg-white'}`}>
              <span className={`shrink-0 items-center justify-center rounded-2xl ${compact ? 'hidden sm:flex sm:h-6 sm:w-6' : 'flex h-12 w-12'} ${selected ? 'bg-[#2B362E] text-white' : 'bg-[#2B362E]/10 text-[#2B362E]'}`}>
                <Icon className={compact ? 'h-4 w-4' : 'h-6 w-6'} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#2B362E]">{t(label)}</span>
                {!compact && <span className="block text-sm leading-relaxed text-[#1C221E]/75">{t(`companyOnboarding.typeDescription.${type}`)}</span>}
              </span>
              {selected
                ? <Check className="ms-auto h-5 w-5 shrink-0 rounded-full bg-[#2B362E] p-1 text-white" strokeWidth={1.75} aria-hidden="true" />
                : <Circle className="ms-auto h-5 w-5 shrink-0 text-[#E5E2D9]" strokeWidth={1.75} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-[#B91C1C]">{error}</p>}
    </div>
  );
}
