import { displayNumber } from '../utils/displayFormat';
import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function CourseRating({ course }) {
  const { t, i18n } = useTranslation();
  if (course.reviews_count == null) return null;
  if (!course.reviews_count) return <span className="text-sm text-[#1C221E]/75">{t('reviews.empty')}</span>;

  if (course.average_rating == null) return null;
  const count = course.reviews_count;
  return <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums">
    <span className="inline-flex items-center gap-1 font-semibold text-[#2B362E]">
      <Star className="h-4 w-4 fill-current text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
      {t('reviews.outOf', { rating: displayNumber(course.average_rating, i18n.language), max: displayNumber(5, i18n.language) })}
    </span>
    <span className="text-[#1C221E]/75">({t('reviews.cardCount', { count, number: displayNumber(count, i18n.language) })})</span>
  </span>;
}
