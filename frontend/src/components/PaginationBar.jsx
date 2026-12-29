import { displayLocale } from '../utils/displayFormat';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const control = 'inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-lg border text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2';
const available = 'cursor-pointer border-[#E5E2D9] bg-white text-[#2B362E] hover:bg-[#FAF9F5] disabled:cursor-not-allowed disabled:opacity-50';

function pageNumbers(page, lastPage) {
  const candidates = [1, 2, page - 1, page, page + 1, lastPage - 1, lastPage];
  const ordered = [...new Set(candidates.filter((number) => number >= 1 && number <= lastPage))].sort((a, b) => a - b);
  return ordered.flatMap((number, index) => {
    const previous = ordered[index - 1];
    if (number - previous === 2) return [previous + 1, number];
    return number - previous > 2 ? [`gap-${previous}`, number] : [number];
  });
}

export default function PaginationBar({ page, lastPage, onChange, disabled = false, label, showSinglePage = false }) {
  const { t, i18n } = useTranslation();
  const total = Number(lastPage);
  if (!Number.isInteger(total) || total < 1 || (total === 1 && !showSinglePage)) return null;
  const current = Math.min(total, Math.max(1, Number(page) || 1));
  const format = new Intl.NumberFormat(displayLocale(i18n.language), { useGrouping: false });
  const text = (key) => t(`common.pagination.${key}`);

  return (
    <nav className="min-w-0 space-y-2 border-t border-[#E5E2D9] pt-4" aria-label={label || text('label')}>
      <p className="text-center text-xs tabular-nums text-[#1C221E]/75" aria-live="polite">
        {t('common.pagination.summary', { current: format.format(current), total: format.format(total) })}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-1">
        <button className={`${control} ${available} px-2`} type="button" onClick={() => onChange(current - 1)} disabled={disabled || current === 1} aria-label={text('previous')}>
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
          <span>{text('previous')}</span>
        </button>
        {pageNumbers(current, total).map((number) => {
          if (typeof number === 'string') return <span key={number} className="px-1 text-[#1C221E]/70" aria-hidden="true">…</span>;
          const isCurrent = number === current;
          return (
            <button key={number} type="button"
              className={`${control} px-2 ${isCurrent ? 'border-[#2B362E] bg-[#2B362E] text-white' : available}`}
              aria-label={t('common.pagination.goTo', { page: format.format(number) })}
              aria-current={isCurrent ? 'page' : undefined} disabled={disabled}
              onClick={() => { if (!isCurrent) onChange(number); }}>
              {format.format(number)}
            </button>
          );
        })}
        <button className={`${control} ${available} px-2`} type="button" onClick={() => onChange(current + 1)} disabled={disabled || current === total} aria-label={text('next')}>
          <span>{text('next')}</span>
          <ChevronRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
