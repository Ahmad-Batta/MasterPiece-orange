import { useTranslation } from 'react-i18next';

export default function CourseReference({ code }) {
  const { t } = useTranslation();

  return <span className="text-xs text-[#1C221E]/60">
    {t('academic.internalReference')}: <bdi dir="ltr" className="break-all font-mono">{code}</bdi>
  </span>;
}
