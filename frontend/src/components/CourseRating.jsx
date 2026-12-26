import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function CourseRating({ course }) {
  const { t, i18n } = useTranslation();
  if (course.reviews_count == null) return null;
  if (!course.reviews_count) return <span className="text-sm text-[#1C221E]/75">{t('reviews.empty')}</span>;

  const numbers = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 });
  return <span className="inline-flex flex-wrap items-center gap-2 text-sm tabular-nums">
    <Star className="h-4 w-4 fill-current text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
    <strong dir="ltr">{numbers.format(course.average_rating)} / 5</strong>
    <span>{t('reviews.total', { number: numbers.format(course.reviews_count) })}</span>
  </span>;
}
