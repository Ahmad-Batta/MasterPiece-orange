import CourseRating from './CourseRating';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, Clock3, Coins, MapPin, MonitorPlay } from 'lucide-react';
import ProfileAvatar from './ProfileAvatar';
import StatusPill from './StatusPill';
import { displayCompanyLocation } from '../utils/profileOptions';
import { opportunitySpecialization } from '../utils/opportunitySpecialization';
import AcademicMatchBadge from './AcademicMatchBadge';

function courseField(details, label) {
  if (!details?.startsWith('Course / دورة:')) return '';
  const line = details.split('\n').find((entry) => entry.startsWith(`${label}: `));
  return line ? line.slice(label.length + 2).split(' / ')[0].trim() : '';
}

export default function OpportunityCardInfo({ item, compact = false, showAction = true, academicMatch }) {
  const { t } = useTranslation();
  const isCourse = item.provider_type === 'course_provider';
  const company = item.company;
  const location = displayCompanyLocation(item.location, t)?.trim();
  const specialization = opportunitySpecialization(item, t);
  const hours = isCourse ? courseField(item.course_details, 'Hours / الساعات') : '';
  const delivery = isCourse ? courseField(item.course_details, 'Delivery / التقديم') : '';
  const duration = isCourse ? hours : item.internship_duration_weeks;
  const rawFee = item.course_fee_amount;
  const fee = isCourse && rawFee != null && String(rawFee).trim() !== '' ? Number(rawFee) : null;
  const currency = item.course_fee_currency?.trim();
  const showFee = fee != null && Number.isFinite(fee) && (fee === 0 || currency);
  const number = duration !== '' && duration != null ? Number(duration) : null;
  const showDuration = number != null && Number.isFinite(number) && number > 0;
  const modality = delivery ? t(`provider.deliveryModes.${delivery}`, { defaultValue: '' }) : '';

  if (compact) return <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 text-sm">
    <div className="flex min-w-0 items-start gap-3">
      <ProfileAvatar src={company?.image_url} name={company?.name || item.title} className="h-10 w-10 rounded-lg text-xs" />
      <div className="min-w-0 flex-1">
        {company?.name && <p className="break-words text-xs font-medium text-[#1C221E]/70" dir="auto">{company.name}</p>}
        <h3 className="mt-1 break-words text-base font-semibold leading-snug text-[#2B362E]" dir="auto">{item.title}</h3>
      </div>
      {company?.verification_status === 'verified' && <StatusPill tone="success">{t('jobs.verified')}</StatusPill>}
    </div>
    {(item.is_featured || item.provider_type || item.is_university_requirement) && <div className="flex flex-wrap gap-2">
      {item.is_featured && <StatusPill tone="warning">{t('opportunities.featured')}</StatusPill>}
      {item.provider_type && <StatusPill>{t(isCourse ? 'provider.course' : 'provider.internship')}</StatusPill>}
      {item.is_university_requirement && <StatusPill tone="warning">{t('opportunities.universityBadge')}</StatusPill>}
      <AcademicMatchBadge match={academicMatch} isCourse={isCourse} />
    </div>}
    {isCourse && <CourseRating course={item} />}
    {specialization && <p className="min-w-0 break-words text-xs text-[#1C221E]/75">{t('companyInfo.specialization')}: <span dir="auto">{specialization}</span></p>}
    {(location || modality || showDuration) && <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#1C221E]/75">
      {location && <span className="inline-flex min-w-0 items-center gap-1.5"><MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" /><span>{t('opportunities.location')}: <span dir="auto">{location}</span></span></span>}
      {showDuration && <span className="inline-flex min-w-0 items-center gap-1.5"><Clock3 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" /><span>{t('opportunities.duration')}: <bdi dir="ltr">{new Intl.NumberFormat('en-US').format(number)}</bdi> {t(isCourse ? 'opportunities.hoursUnit' : 'provider.weeksUnit')}</span></span>}
      {modality && <span className="inline-flex min-w-0 items-center gap-1.5"><MonitorPlay className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" /><span>{t('opportunities.courseDelivery')}: {modality}</span></span>}
    </div>}
    {(showFee || showAction) && <div className="mt-auto space-y-3">
      {showFee && <span className="inline-flex items-center gap-1.5 font-semibold text-[#2B362E]"><Coins className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{t('opportunities.price')}: {fee === 0 ? t('provider.free') : <bdi dir="ltr">{new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(fee)} {currency}</bdi>}</span>}
      {showAction && <span className="inline-flex w-full items-center gap-1 border-t border-[#E5E2D9] pt-3 font-medium text-[#2B362E] group-hover:text-[#A37E5E]">{t('opportunities.viewDetails')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></span>}
    </div>}
  </div>;

  return <div className="space-y-5 text-sm">
    <header className="space-y-3">
      <h3 className="text-base font-semibold leading-relaxed text-[#2B362E] sm:text-lg" dir={/[A-Za-z]/.test(item.title) ? 'ltr' : 'auto'}>{item.title}</h3>
      {(item.is_featured || item.provider_type || item.is_university_requirement) && <div className="flex flex-wrap gap-2">
        {item.is_featured && <span className="whitespace-nowrap rounded-full border border-[#E6D7C8] bg-[#F5EFEA] px-3 py-1 text-xs font-semibold text-[#8E6B4D]">{t('opportunities.featured')}</span>}
        {item.provider_type && <span className="whitespace-nowrap rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs text-[#2B362E]">{t(isCourse ? 'provider.course' : 'provider.internship')}</span>}
        {item.is_university_requirement && <span className="whitespace-nowrap rounded-full border border-[#E6D7C8] bg-[#F5EFEA] px-3 py-1 text-xs text-[#8E6B4D]">{t('opportunities.universityBadge')}</span>}
        <AcademicMatchBadge match={academicMatch} isCourse={isCourse} />
      </div>}
      {isCourse && <CourseRating course={item} />}
    </header>
    {company?.name && <div className="flex min-w-0 flex-wrap items-center gap-3 border-t border-[#E5E2D9] pt-4 text-[#1C221E]/80">
      <ProfileAvatar src={company.image_url} name={company.name} className="h-10 w-10 shrink-0 rounded-lg text-xs" />
      <span className="min-w-0 flex-1 break-words font-medium" dir={/[A-Za-z]/.test(company.name) ? 'ltr' : 'auto'}>{company.name}</span>
      {company.verification_status === 'verified' && <span className="shrink-0 whitespace-nowrap rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-1 text-xs text-[#15803D]">{t('jobs.verified')}</span>}
    </div>}
    {(specialization || location || modality || showDuration || showFee) && <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#E5E2D9] pt-4">
      {specialization && <div className="col-span-2 min-w-0"><dt className="text-xs text-[#1C221E]/70">{t('companyInfo.specialization')}</dt><dd className="mt-1 break-words font-medium text-[#2B362E]" dir={/[A-Za-z]/.test(specialization) ? 'ltr' : 'auto'}>{specialization}</dd></div>}
      {location && <div className="col-span-2 min-w-0"><dt className="text-xs text-[#1C221E]/70">{t('opportunities.location')}</dt><dd className="mt-1 break-words font-medium text-[#2B362E]" dir={/[A-Za-z]/.test(location) ? 'ltr' : 'auto'}>{location}</dd></div>}
      {modality && <div className="min-w-0"><dt className="text-xs text-[#1C221E]/70">{t('opportunities.courseDelivery')}</dt><dd className="mt-1 font-medium text-[#2B362E]" dir={/[A-Za-z]/.test(modality) ? 'ltr' : 'auto'}>{modality}</dd></div>}
      {showDuration && <div className="min-w-0"><dt className="text-xs text-[#1C221E]/70">{t('opportunities.duration')}</dt><dd className="mt-1 whitespace-nowrap font-medium tabular-nums text-[#2B362E]"><bdi dir="ltr">{new Intl.NumberFormat('en-US').format(number)}</bdi> {t(isCourse ? 'opportunities.hoursUnit' : 'provider.weeksUnit')}</dd></div>}
      {showFee && <div className="min-w-0"><dt className="text-xs text-[#1C221E]/70">{t('opportunities.price')}</dt><dd className="mt-1 whitespace-nowrap font-medium tabular-nums text-[#2B362E]">{fee === 0 ? t('provider.free') : <bdi dir="ltr">{new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(fee)} {currency}</bdi>}</dd></div>}
    </dl>}
  </div>;
}
