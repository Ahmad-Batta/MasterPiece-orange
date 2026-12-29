import { displayLocale } from '../utils/displayFormat';
import { useTranslation } from 'react-i18next';
import StatusPill from './StatusPill';

export default function AcademicMatchBadge({ match, isCourse = false, compact = false }) {
  const { t, i18n } = useTranslation();
  if (!match) return null;
  if (!match.available || match.score == null) return <StatusPill>{t('academicMatch.unavailable')}</StatusPill>;
  const score = new Intl.NumberFormat(displayLocale(i18n.language), { maximumFractionDigits: 2 }).format(match.score);
  return <div className="inline-flex min-w-0 flex-col gap-1 rounded-lg bg-[#F5EFEA] px-3 py-1 text-xs font-medium text-[#2B362E]">
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      {t(isCourse ? 'academicMatch.courseLabel' : 'academicMatch.label')}
      <bdi dir="ltr" className="text-sm font-bold tabular-nums">{score}%</bdi>
    </div>
    {compact && <div className="h-1 overflow-hidden rounded-full bg-[#E5E2D9]" aria-hidden="true">
      <div className="h-full rounded-full bg-[#2B362E]" style={{ width: `${match.score}%` }} />
    </div>}
  </div>;
}
