import { displayNumber } from '../utils/displayFormat';
import { useState } from 'react';
import { BookOpen, BriefcaseBusiness, Layers, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function OpportunityCover({ src, course, training, onError, preview = false, flush = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  let Icon = Layers;
  if (course) Icon = BookOpen;
  else if (training || (preview && course === false)) Icon = BriefcaseBusiness;

  return <div className={`relative flex aspect-video w-full min-w-0 items-center justify-center gap-2 overflow-hidden bg-[#2B362E] text-white ${flush ? '' : 'rounded-lg'}`}>
    <div aria-hidden="true" dir="ltr" className="absolute inset-0 flex flex-col items-center justify-center gap-3">
      <div className={`absolute -start-1/4 -top-1/2 aspect-square w-2/3 border border-[#A37E5E]/60 bg-[#A37E5E]/20 p-4 ${course ? 'rotate-45 rounded-xl' : 'rounded-full'}`}>
        <div className="h-full w-full rounded-[inherit] border border-[#A37E5E]/50" />
      </div>
      <div className={`absolute -bottom-1/2 -end-1/4 aspect-square w-2/3 border border-white/20 bg-white/5 p-4 ${course ? 'rotate-45 rounded-xl' : 'rounded-full'}`}>
        <div className="h-full w-full rounded-[inherit] border border-white/20" />
      </div>
      <div className="relative grid h-14 w-14 place-items-center rounded-xl border border-[#A37E5E] bg-[#FAF9F5] text-[#2B362E]">
        <Icon className="h-7 w-7" strokeWidth={1.75} />
      </div>
      <span className="relative text-xl font-semibold">CareerHub</span>
    </div>
    {src && src !== failedSrc && <img key={src} src={src} alt="" loading={preview ? 'eager' : 'lazy'}
      className={`absolute inset-0 h-full w-full bg-[#2B362E] ${preview ? 'object-contain' : 'object-cover'}`}
      onError={() => {
        setFailedSrc(src);
        onError?.();
      }} />}
  </div>;
}

export function TechnologyChips({ names, onRemove, limit }) {
  const { t, i18n } = useTranslation();
  if (!names?.length) return null;
  let count = limit || names.length;
  if (limit && names.slice(0, limit).some((name) => name.length > 20)) {
    count = 1;
  }
  const visible = names.slice(0, count);
  const remaining = names.length - visible.length;

  return <ul aria-label={t('provider.technologies')} className="flex min-w-0 flex-wrap gap-2">
    {visible.map((name) => <li key={name} className="inline-flex min-w-0 max-w-full items-center rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs font-medium text-[#2B362E]">
      <bdi dir="auto" className="[overflow-wrap:anywhere]">{name}</bdi>
      {onRemove && <button type="button" className="ms-1 grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-white focus-visible:ring-2 focus-visible:ring-[#A37E5E]"
        aria-label={t('uploads.remove', { name })} onClick={() => onRemove(name)}>
        <X className="h-4 w-4" aria-hidden="true" />
      </button>}
    </li>)}
    {remaining > 0 && <li className="rounded-full bg-[#2B362E]/10 px-3 py-1 text-xs font-semibold text-[#2B362E]">
      <bdi dir="ltr">+{displayNumber(remaining, i18n.language)}</bdi>
    </li>}
  </ul>;
}

export default function OpportunityMedia({ item }) {
  const course = item.post_type ? item.post_type === 'course' : item.provider_type === 'course_provider';
  const training = item.post_type ? item.post_type === 'internship' : item.provider_type === 'internship_provider';
  if (!course && !training) return null;

  return <div className="min-w-0 space-y-3">
    <OpportunityCover src={item.cover_image_url} course={course} training={training} />
    <TechnologyChips names={item.technologies} />
  </div>;
}
