import { useTranslation } from 'react-i18next';
import StatusPill from './StatusPill';

export default function AcademicMatchBadge({ match, isCourse = false }) {
  const { t, i18n } = useTranslation();
  if (!match) return null;
  if (!match.available) return <StatusPill>{t('academicMatch.unavailable')}</StatusPill>;
  const score = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 }).format(match.score);
  return <StatusPill tone="warning">{t(isCourse ? 'academicMatch.courseLabel' : 'academicMatch.label')}: <bdi dir="ltr" className="tabular-nums">{score}%</bdi></StatusPill>;
}
