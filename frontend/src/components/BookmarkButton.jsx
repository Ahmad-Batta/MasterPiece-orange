import { Bookmark, LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function BookmarkButton({ id, saved, disabled, pending, onToggle }) {
  const { t } = useTranslation();
  const label = t(saved ? 'saved.remove' : 'saved.save');
  return <button type="button" title={label} aria-label={label} aria-pressed={saved}
    disabled={disabled || pending} onClick={(event) => {
      event.preventDefault();
      event.stopPropagation();
      onToggle(id);
    }}
    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E2D9] transition-colors hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:cursor-not-allowed disabled:opacity-50 ${saved ? 'text-[#A37E5E]' : 'text-[#2B362E]'}`}>
    {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> :
      <Bookmark className="h-4 w-4" strokeWidth={1.75} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />}
  </button>;
}
