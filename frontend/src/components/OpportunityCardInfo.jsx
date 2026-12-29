import { Link } from 'react-router-dom';
import { OpportunityCover, TechnologyChips } from './OpportunityMedia';
import CourseRating from './CourseRating';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, BriefcaseBusiness, Clock3, GraduationCap, MapPin, MonitorPlay, Star } from 'lucide-react';
import { displayNumber } from '../utils/displayFormat';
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

export default function OpportunityCardInfo({ item, academicMatch, bookmark, to, state, children }) {
  const { t, i18n } = useTranslation();
  const isCourse = item.provider_type === 'course_provider';
  const isTraining = item.provider_type === 'internship_provider';
  const company = item.company;
  const location = displayCompanyLocation(item.location, t)?.trim();
  const specialization = opportunitySpecialization(item, t);
  const hours = isCourse ? courseField(item.course_details, 'Hours / الساعات') : '';
  const delivery = isCourse ? courseField(item.course_details, 'Delivery / التقديم') : '';
  const duration = isCourse ? hours : item.internship_duration_weeks;
  const rawFee = item.course_fee_amount;
  const fee = isCourse && rawFee != null && String(rawFee).trim() !== '' ? Number(rawFee) : null;
  const currency = item.course_fee_currency?.trim();
  const showFee = fee != null && Number.isFinite(fee) && (fee === 0 || (fee > 0 && currency));
  const durationValue = duration !== '' && duration != null ? Number(duration) : null;
  const showDuration = Number.isFinite(durationValue) && durationValue > 0;
  const modality = delivery ? t(`provider.deliveryModes.${delivery}`, { defaultValue: '' }) : '';

  const schedule = isTraining && item.job_type
    ? t(`provider.workSchedules.${item.job_type}`, { defaultValue: '' }) : '';
  const providerName = company?.name || item.company_name;
  let price = t('opportunities.notSpecified');
  if (showFee) {
    price = fee === 0 ? t('provider.free') : <bdi dir="ltr">{displayNumber(fee, i18n.language, 2)} {currency}</bdi>;
  }

  return <article className="relative flex min-w-0 flex-col rounded-xl border border-[#E5E2D9] bg-white text-start text-sm shadow-sm transition-colors duration-150 hover:border-[#A37E5E]">
    <div className="relative overflow-hidden rounded-t-xl">
      <OpportunityCover src={item.cover_image_url} course={isCourse} training={isTraining} flush />
      {item.is_featured && <span className="absolute start-4 top-4 inline-flex items-center gap-1 rounded-full bg-[#F5EFEA] px-3 py-1 text-xs font-semibold text-[#8E6B4D]">
        <Star className="h-4 w-4 fill-current" strokeWidth={1.75} aria-hidden="true" />
        {t('opportunities.featured')}
      </span>}
      {bookmark && <div className="absolute end-4 top-4 z-10 rounded-lg bg-white">{bookmark}</div>}
      {(isCourse || isTraining) && <div className="absolute bottom-4 start-4"><StatusPill>{t(isCourse ? 'opportunities.course' : 'provider.internship')}</StatusPill></div>}
    </div>

    <div className="flex min-w-0 flex-1 flex-col gap-3 p-6 [overflow-wrap:anywhere]">
      <div className="space-y-2">
        {providerName && <div className="flex items-center gap-2">
          <ProfileAvatar src={company?.image_url} name={providerName} className="h-10 w-10 rounded-lg border border-[#E5E2D9] text-xs" />
          <span className="min-w-0 flex-1 font-medium text-[#1C221E]/75"><bdi dir="auto">{providerName}</bdi></span>
          {company?.verification_status === 'verified' && <StatusPill tone="success">{t('jobs.verified')}</StatusPill>}
        </div>}
        <h3 className="text-lg font-semibold leading-relaxed text-[#2B362E]"><bdi dir="auto">{item.title}</bdi></h3>
        {isCourse && item.reviews_count != null && <div className="flex"><CourseRating course={item} /></div>}
        {(academicMatch || item.is_university_requirement) && <div className="flex flex-wrap gap-2">
          <AcademicMatchBadge match={academicMatch} isCourse={isCourse} compact />
          {item.is_university_requirement && <StatusPill tone="warning">{t('opportunities.universityBadge')}</StatusPill>}
        </div>}
        <TechnologyChips names={item.technologies} limit={3} />
        {item.description && <p className="line-clamp-2 leading-relaxed text-[#1C221E]/75"><bdi dir="auto">{item.description}</bdi></p>}
      </div>

      <dl className="space-y-2 empty:hidden">
        <Fact icon={GraduationCap} label={t('companyInfo.specialization')} value={specialization} />
        <Fact icon={MapPin} label={t('opportunities.location')} value={location} />
        {showDuration && <Fact icon={Clock3} label={t('opportunities.duration')}
          value={<><bdi dir="ltr">{displayNumber(durationValue, i18n.language)}</bdi> {t(isCourse ? 'opportunities.hoursUnit' : 'provider.weeksUnit')}</>} />}
        <Fact icon={MonitorPlay} label={t('opportunities.courseDelivery')} value={modality} />
        <Fact icon={BriefcaseBusiness} label={t('provider.workSchedule')} value={schedule} />
      </dl>

      <footer className="mt-auto space-y-3 border-t border-[#E5E2D9] pt-4">
        {isCourse && <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-[#1C221E]/70">{t('opportunities.price')}:</span>
          <strong className="text-lg tabular-nums text-[#2B362E]">{price}</strong>
        </div>}
        <div className="flex flex-wrap items-end gap-2">
          <Link to={to} state={state}
            aria-label={t('opportunities.viewDetails') + ' · ' + item.title}
            className={`${children ? 'button-secondary' : 'button-primary'} flex-1 after:absolute after:inset-0 after:rounded-xl`}>
            {t('opportunities.viewDetails')}
            <ArrowUpRight className="h-4 w-4 rtl:-rotate-90" strokeWidth={1.75} aria-hidden="true" />
          </Link>
          {children && <div className="relative z-10 flex-1 [&_button]:w-full">{children}</div>}
        </div>
      </footer>
    </div>
  </article>;
}

function Fact({ icon: Icon, label, value }) {
  if (!value) return null;
  return <div className="flex items-baseline gap-1 text-sm leading-[1.75]">
    <dt className="shrink-0 text-[#1C221E]/70">
      <Icon className="me-2 inline-block h-[1lh] w-4 align-top text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />{label}:
    </dt>
    <dd className="min-w-0 flex-1 font-semibold text-[#2B362E]"><bdi dir="auto">{value}</bdi></dd>
  </div>;
}
