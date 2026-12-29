import { OpportunityCover, TechnologyChips } from '../components/OpportunityMedia';
import { displayNumber, displayDigits } from '../utils/displayFormat';
import CourseReviews from '../components/CourseReviews';
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { displayCompanyHighlight, displayCompanyLocation, displayCourseValue } from '../utils/profileOptions';
import Button from '../components/Button';
import CourseCheckoutButton from '../components/CourseCheckoutButton';
import ProfileAvatar from '../components/ProfileAvatar';
import StatusPill from '../components/StatusPill';
import InterviewPrepPanel from '../components/InterviewPrepPanel';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { useAuth } from '../context/AuthContext';
import useAcademicMatches from '../utils/useAcademicMatches';
import AcademicMatchBadge from '../components/AcademicMatchBadge';
import OpportunityApplyButton from './OpportunityApplyButton';
import useSavedOpportunities from '../utils/useSavedOpportunities';
import BookmarkButton from '../components/BookmarkButton';
import {
  ArrowRight, BookOpen, BriefcaseBusiness, Building2, CalendarDays, CheckCircle2, CircleDashed, ClipboardList,
  Clock3, Coins, FileText, GraduationCap, Layers, MapPin, MonitorPlay, Route, Target,
} from 'lucide-react';
import courseNamesByCode from '../../../backend/database/data/hu_it_study_plans.json?course-names';
import CourseRating from '../components/CourseRating';
import IconBadge from '../components/IconBadge';
import { opportunitySpecialization } from '../utils/opportunitySpecialization';

const coursesByCode = new Map(courseNamesByCode);

function DetailSection({ icon, title, children }) {
  return <section className="surface-card min-w-0 space-y-4">
    <h2 className="flex items-center gap-3 text-xl font-semibold text-[#2B362E]">
      <IconBadge icon={icon} compact tone="bronze" />{title}
    </h2>
    {children}
  </section>;
}

function Fact({ icon: Icon, label, children }) {
  if (!children) return null;
  return <div className="min-w-0 space-y-1">
    <dt className="text-sm leading-6 text-[#1C221E]/70">
      <Icon className="me-2 inline-block h-6 w-4 align-top text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
      {label}
    </dt>
    <dd className="min-w-0 ps-6 text-sm font-semibold leading-6 text-[#2B362E]"><bdi>{children}</bdi></dd>
  </div>;
}

function RequirementGroup({ icon: Icon, label, items, completed = false }) {
  if (!items?.length) return null;
  const color = completed ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]' : 'border-[#E5E2D9] bg-[#FAF9F5] text-[#2B362E]';
  return <div className="space-y-2">
    <h3 className="flex items-center gap-2 font-semibold">
      <Icon className={completed ? 'h-5 w-5 text-[#15803D]' : 'h-5 w-5 text-[#A37E5E]'} strokeWidth={1.75} aria-hidden="true" />
      {label}
    </h3>
    <ul className="flex flex-wrap gap-2">
      {items.map((item, index) => <li key={index} className={`max-w-full rounded-lg border px-3 py-1 text-sm leading-relaxed ${color}`}>
        <bdi dir="auto">{item}</bdi>
      </li>)}
    </ul>
  </div>;
}

function AcademicDetails({ match, isCourse, courseNames }) {
  const { t, i18n } = useTranslation();
  const contributions = [
    { label: 'path', points: match.path_points, maximum: 50, icon: Route },
    { label: 'courses', points: match.course_points, maximum: 40, icon: BookOpen },
    { label: 'major', points: match.major_points, maximum: 10, icon: GraduationCap },
  ];

  return <DetailSection icon={Target} title={t('academicMatch.detailsTitle')}>
    <AcademicMatchBadge match={match} isCourse={isCourse} />
    {match.available ? <>
      <div role="progressbar" aria-label={t('academicMatch.label')} aria-valuenow={match.score} aria-valuemin="0" aria-valuemax="100" className="progress-track">
        <div className="progress-fill" style={{ width: `${match.score}%` }} />
      </div>
      <dl className="divide-y divide-[#E5E2D9] rounded-lg bg-[#FAF9F5] px-4 text-sm">
        {contributions.map(({ label, points, maximum, icon: Icon }) => <div key={label} className="flex items-center justify-between gap-4 py-3">
          <dt className="flex items-center gap-2">
            <Icon className="h-4 w-4 shrink-0 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
            {t(`academicMatch.${label}`)}
          </dt>
          <dd className="shrink-0 font-semibold tabular-nums">
            <bdi dir="ltr">{displayNumber(points, i18n.language)} / {displayNumber(maximum, i18n.language)}</bdi>
          </dd>
        </div>)}
      </dl>
      {match.major_points === 0 && <p className="text-sm leading-relaxed">{t('academicMatch.majorMismatchHint')}</p>}
      <RequirementGroup icon={CheckCircle2} completed label={t('academicMatch.completed')} items={courseNames(match.completed_required_course_codes)} />
      <RequirementGroup icon={CircleDashed} label={t('academicMatch.missing')} items={courseNames(match.missing_required_course_codes)} />
    </> : <p className="text-sm leading-relaxed">{t('academicMatch.unavailableHint')}</p>}
    <p className="border-t border-[#E5E2D9] pt-4 text-sm leading-relaxed text-[#1C221E]/75">
      {t(isCourse ? 'academicMatch.courseDisclaimer' : 'academicMatch.disclaimer')}
    </p>
  </DetailSection>;
}

function courseDetailRows(details, t) {
  if (!details?.startsWith('Course / دورة:')) return null;

  const labels = {
    'Domain / المجال': ['courseDomain', 'domains'],
    'Hours / الساعات': ['courseHours', null],
    'Delivery / التقديم': ['courseDelivery', 'deliveryModes'],
    'Level / المستوى': ['courseLevel', 'levels'],
    'Outcomes / المخرجات': ['courseOutcomes', 'outcomes'],
  };
  const rows = [];
  for (const line of details.split('\n')) {
    const separator = line.indexOf(': ');
    if (separator < 0) continue;
    const label = line.slice(0, separator);
    const value = line.slice(separator + 2);
    if (label === 'Schedule / المواعيد') {
      const schedule = value.match(/^([A-Za-z]+) \/ .*? (\d{2}:\d{2})-(\d{2}:\d{2})$/);
      if (schedule) rows.push({ label: 'courseSchedule', value: t(`provider.weekdays.${schedule[1]}`), time: `${schedule[2]}–${schedule[3]}` });
      continue;
    }
    if (!labels[label]) continue;
    const [key, group] = labels[label];
    const original = value.split(' / ')[0];
    let translated = original;
    if (group === 'deliveryModes') {
      translated = t(`provider.deliveryModes.${original}`, { defaultValue: original });
    } else if (group) {
      translated = displayCourseValue(original, group, t);
    }
    rows.push({ label: key, value: translated });
  }
  return rows;
}

export default function OpportunityDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const { role } = useAuth();
  const [completedCredits, setCompletedCredits] = useState(null);
  const [opportunity, setOpportunity] = useState(location.state?.opportunity?.id === Number(id) ? location.state.opportunity : null);
  const [majors, setMajors] = useState([]);
  const [paths, setPaths] = useState([]);
  const [loading, setLoading] = useState(!opportunity);
  const [error, setError] = useState(false);
  const [enrollmentVersion, setEnrollmentVersion] = useState(0);
  const refreshEnrollment = useCallback(() => setEnrollmentVersion((value) => value + 1), []);
  const [attempt, setAttempt] = useState(0);
  const [interviewOpen, setInterviewOpen] = useState(false);
  const academicMatches = useAcademicMatches(opportunity ? [opportunity] : [], role === 'seeker');
  const academicMatch = academicMatches[opportunity?.id];
  const bookmarks = useSavedOpportunities(opportunity ? [opportunity] : [], role === 'seeker');
  const savedReturn = new URLSearchParams(location.search).get('return');
  let backPath = '/opportunities';
  if (location.pathname.startsWith('/seeker/')) {
    backPath = opportunity?.provider_type === 'course_provider' ? '/seeker/course-offerings' : '/seeker/trainings';
  }
  if (savedReturn && (/^\/seeker\/(dashboard|trainings|course-offerings|explore|saved-opportunities)(\?|$)/.test(savedReturn) || /^\/opportunities(\?|$)/.test(savedReturn))) {
    backPath = savedReturn;
  } else if (location.state?.from?.startsWith('/opportunities') || location.state?.from?.startsWith('/seeker/')) {
    backPath = location.state.from;
  }

  useEffect(() => {
    if (role !== 'seeker') return undefined;
    const controller = new AbortController();
    api.get('/seeker/academic-profile', { signal: controller.signal })
      .then((response) => { if (!controller.signal.aborted) setCompletedCredits(Number(getApiData(response).completed_credit_hours || 0)); })
      .catch(() => {});
    return () => controller.abort();
  }, [role]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([api.get('/majors', { signal: controller.signal }), api.get('/career-paths', { signal: controller.signal })])
      .then(([majorResponse, pathResponse]) => {
        if (controller.signal.aborted) return;
        setMajors(getApiItems(getApiData(majorResponse)));
        setPaths(getApiItems(getApiData(pathResponse)));
      }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (opportunity?.id === Number(id)) return;
    const controller = new AbortController();
    setOpportunity(null);
    setLoading(true);
    setError(false);

    async function loadOpportunity() {
      try {
        const response = await api.get(`/opportunities/${encodeURIComponent(id)}`, { signal: controller.signal });
        if (!controller.signal.aborted) setOpportunity(getApiData(response));
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadOpportunity();
    return () => controller.abort();
  }, [id, attempt]);

  function translatedNames(codes, catalog, key) {
    return (codes || []).map((code) => {
      const item = catalog.find((entry) => entry[key] === code);
      if (item) return i18n.language === 'ar' ? item.name_ar : item.name_en;
      return t(`opportunities.catalogFallback.${code}`, { defaultValue: t('opportunities.notSpecified') });
    });
  }

  function courseNames(codes) {
    return (codes || []).map((code) => {
      const course = coursesByCode.get(code);
      if (!course) return <bdi dir="ltr">{code}</bdi>;
      const name = i18n.language === 'ar' ? course.name_ar : course.name_en;
      return displayDigits(name, i18n.language);
    });
  }

  const isCourse = opportunity?.provider_type === 'course_provider';
  const isTraining = opportunity?.provider_type === 'internship_provider';
  const company = opportunity?.company;
  const companyId = company?.id ?? opportunity?.company_id;
  const providerName = company?.name || opportunity?.company_name;
  const companyMode = company?.mode ? t(`companyOnboarding.options.mode.${company.mode}`, { defaultValue: '' }) : '';
  const companyHighlights = (company?.highlights || []).map((value) => displayCompanyHighlight(value, t));
  const hasProviderFacts = company?.specialization || company?.domains?.length > 0 || companyMode || companyHighlights.length > 0;
  const inDashboard = location.pathname.startsWith('/seeker/');
  const providerPath = inDashboard ? `/seeker/companies/${companyId}?from=${id}&return=${encodeURIComponent(backPath)}` : `/companies/${companyId}`;

  const courseRows = courseDetailRows(opportunity?.course_details, t);
  const courseHours = courseRows?.find((row) => row.label === 'courseHours')?.value;
  const courseDelivery = courseRows?.find((row) => row.label === 'courseDelivery')?.value;
  const courseExtras = courseRows?.filter((row) => !['courseHours', 'courseDelivery', 'courseDomain'].includes(row.label));
  const locationName = displayCompanyLocation(opportunity?.location, t);
  const courseDomain = courseRows?.find((row) => row.label === 'courseDomain')?.value;
  const specialization = opportunity && opportunitySpecialization(opportunity, t);
  const schedule = isTraining && opportunity.job_type
    ? t(`provider.workSchedules.${opportunity.job_type}`, { defaultValue: '' }) : '';
  const weeks = opportunity?.internship_duration_weeks;
  const fee = opportunity?.course_fee_amount;
  const currency = opportunity?.course_fee_currency;
  const salaries = [opportunity?.salary_min, opportunity?.salary_max].filter((value) => value != null);
  let price = t('opportunities.notSpecified');
  if (fee != null && String(fee).trim() !== '') {
    if (Number(fee) === 0) {
      price = t('provider.free');
    } else if (Number(fee) > 0 && currency) {
      price = <bdi dir="ltr">{displayNumber(fee, i18n.language, 2)} {currency}</bdi>;
    }
  }
  const showMatch = role === 'seeker' && academicMatch;
  const description = opportunity?.description || t('opportunities.notSpecified');
  const extraDetails = opportunity?.internship_details || opportunity?.course_details;

  return <div id={inDashboard ? undefined : 'main-content'} className={inDashboard ? '' : 'mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8'}>
    <Link to={backPath} className="mb-4 inline-flex h-10 items-center gap-2 rounded-lg text-sm font-medium text-[#2B362E] transition-colors duration-150 hover:text-[#A37E5E] focus-visible:ring-2 focus-visible:ring-[#A37E5E]">
      <ArrowRight className="h-4 w-4 ltr:rotate-180" strokeWidth={1.75} aria-hidden="true" />
      {t('opportunities.back')}
    </Link>
    {loading ? <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" role="status" aria-label={t('common.loading')}><div className="surface-card state-skeleton h-64" /><div className="surface-card state-skeleton h-48" /></div>
      : error ? <div className="surface-card space-y-4"><p role="alert">{t('opportunities.loadError')}</p><Button onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</Button></div>
        : !opportunity ? <div className="surface-card text-center"><BriefcaseBusiness className="mx-auto h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p className="mt-4">{t('opportunities.notFound')}</p></div>
          : <article className="space-y-6 [overflow-wrap:anywhere]">
            <header className="surface-card space-y-4 sm:space-y-6">
              <div className="grid items-center gap-4 sm:gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <div className="relative min-w-0 md:col-start-2 md:row-start-1">
                  <OpportunityCover src={opportunity.cover_image_url} course={isCourse} training={isTraining} />
                  {role === 'seeker' && <div className="absolute end-4 top-4 rounded-lg bg-white">
                    <BookmarkButton id={opportunity.id} saved={bookmarks.savedIds.includes(opportunity.id)}
                      disabled={!bookmarks.ready} pending={bookmarks.pending.includes(opportunity.id)} onToggle={bookmarks.toggle} />
                  </div>}
                </div>
                <div className="min-w-0 space-y-3 sm:space-y-4 md:col-start-1 md:row-start-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill>{t(isCourse ? 'provider.course' : 'provider.internship')}</StatusPill>
                    {opportunity.is_featured && <StatusPill tone="warning">{t('provider.featured')}</StatusPill>}
                    {opportunity.is_university_requirement && <StatusPill tone="warning">{t('opportunities.universityRequirement')}</StatusPill>}
                    {isCourse && <CourseRating course={opportunity} />}
                    {showMatch && <AcademicMatchBadge match={academicMatch} isCourse={isCourse} compact />}
                  </div>
                  <h1 className="text-3xl font-semibold leading-tight tracking-tight text-[#2B362E] sm:text-4xl sm:leading-tight">
                    <bdi dir="auto">{opportunity.title}</bdi>
                  </h1>
                  <div className="flex flex-wrap items-center gap-2">
                    <ProfileAvatar src={company?.image_url} name={providerName || opportunity.title} className="h-10 w-10 rounded-lg border border-[#E5E2D9] text-xs" />
                    {companyId
                      ? <Link to={providerPath} state={{ from: location.pathname, listingFrom: backPath }}
                          className="min-w-0 font-semibold text-[#2B362E] underline decoration-[#A37E5E] underline-offset-4 transition-colors duration-150 hover:text-[#A37E5E] focus-visible:ring-2 focus-visible:ring-[#A37E5E]">
                          <bdi dir="auto">{providerName}</bdi>
                        </Link>
                      : <bdi dir="auto">{providerName}</bdi>}
                    {company?.verification_status === 'verified' && <StatusPill tone="success">{t('jobs.verified')}</StatusPill>}
                  </div>
                  {opportunity.technologies?.length > 0 && <div className="space-y-2">
                    <h2 className="text-sm font-semibold">{t('provider.technologies')}</h2>
                    <TechnologyChips names={opportunity.technologies} />
                  </div>}
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-4 border-t border-[#E5E2D9] pt-6 md:grid-cols-4">
                <Fact icon={MapPin} label={t('opportunities.location')}>{locationName || t('opportunities.notSpecified')}</Fact>
                {isTraining && <Fact icon={Clock3} label={t('opportunities.duration')}>
                  {Number(weeks) > 0 ? <><bdi dir="ltr">{displayNumber(weeks, i18n.language)}</bdi> {t('provider.weeksUnit')}</> : t('opportunities.notSpecified')}
                </Fact>}
                {Number(courseHours) > 0 && <Fact icon={Clock3} label={t('opportunities.courseHours')}>
                  <bdi dir="ltr">{displayDigits(courseHours, i18n.language)}</bdi> {t('opportunities.hoursUnit')}
                </Fact>}
                <Fact icon={MonitorPlay} label={t('opportunities.courseDelivery')}>{courseDelivery}</Fact>
                <Fact icon={BriefcaseBusiness} label={t('provider.workSchedule')}>{schedule}</Fact>
                <Fact icon={GraduationCap} label={t(courseDomain ? 'opportunities.courseDomain' : 'companyInfo.specialization')}>{specialization}</Fact>
                {isTraining && salaries.length > 0 && <Fact icon={Coins} label={t('admin.jobDetails.salary')}>
                  <bdi dir="ltr">{salaries.map((amount) => displayNumber(amount, i18n.language)).join(' – ')} {opportunity.currency}</bdi>
                </Fact>}
              </dl>
            </header>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <aside className="min-w-0 space-y-6 xl:col-start-2 xl:row-start-1 xl:sticky xl:top-24">
                <section className="surface-card space-y-4 border-t-4 border-t-[#2B362E] [&_button]:whitespace-normal [&_button]:h-auto [&_button]:min-h-10 [&_button]:py-2">
                  <h2 className="flex items-center gap-3 text-lg font-semibold text-[#2B362E]">
                    <IconBadge icon={isCourse ? BookOpen : BriefcaseBusiness} compact />
                    {t(isCourse ? 'opportunities.courseEnrollment' : 'opportunities.trainingApplication')}
                  </h2>
                  {isCourse && <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#E5E2D9] pt-4">
                    <span className="text-sm text-[#1C221E]/70">{t('opportunities.price')}</span>
                    <strong className="text-xl tabular-nums text-[#2B362E]">
                      {price}
                    </strong>
                  </div>}
                  <div className="flex flex-col gap-3">
                    {isCourse && Number(fee) > 0
                      ? <CourseCheckoutButton onPaid={refreshEnrollment} courseId={opportunity.id} amount={fee} currency={currency} fullWidth />
                      : <OpportunityApplyButton onApplied={refreshEnrollment} opportunityId={opportunity.id} fullWidth
                          isCourse={isCourse} isUniversityRequirement={opportunity.is_university_requirement} completedCredits={completedCredits} />}
                    {isTraining && <Button className="w-full" variant="secondary" onClick={() => setInterviewOpen(true)}>{t('interviewPrep.open')}</Button>}
                  </div>
                </section>
                {(company?.overview || hasProviderFacts) && <DetailSection icon={Building2} title={t('opportunities.aboutCompany')}>
                  {company.overview && <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed"><bdi>{company.overview}</bdi></p>}
                  {hasProviderFacts && <dl className="space-y-4 border-t border-[#E5E2D9] pt-4">
                    <Fact icon={GraduationCap} label={t('companyInfo.specialization')}>{displayCourseValue(company.specialization, 'domains', t)}</Fact>
                    <Fact icon={Layers} label={t('companyInfo.domains')}>{company.domains?.map((domain) => displayCourseValue(domain, 'domains', t)).join(' · ')}</Fact>
                    <Fact icon={MonitorPlay} label={t('companyInfo.mode')}>{companyMode}</Fact>
                    <Fact icon={CheckCircle2} label={t('companyInfo.highlights')}>{companyHighlights.join(' · ')}</Fact>
                  </dl>}
                </DetailSection>}
              </aside>

              <div className="min-w-0 space-y-6 xl:col-start-1 xl:row-start-1">
                <DetailSection icon={FileText} title={t('opportunities.description')}>
                  <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed sm:text-base sm:leading-relaxed">
                    <bdi dir="auto">{description}</bdi>
                  </p>
                </DetailSection>

                <DetailSection icon={ClipboardList} title={t('opportunities.requirements')}>
                  <RequirementGroup icon={GraduationCap} label={t('academicMatch.targetMajors')}
                    items={translatedNames(opportunity.target_major_codes, majors, 'code')} />
                  <RequirementGroup icon={Route} label={t('academicMatch.path')}
                    items={translatedNames(opportunity.target_career_path_slugs, paths, 'slug')} />
                  <RequirementGroup icon={BookOpen} label={t('academicMatch.requiredCourses')}
                    items={courseNames(opportunity.required_academic_course_codes)} />
                  <RequirementGroup icon={Layers} label={t('opportunities.skills')} items={opportunity.required_skills} />
                  {!opportunity.target_major_codes?.length && !opportunity.target_career_path_slugs?.length &&
                    !opportunity.required_academic_course_codes?.length && !opportunity.required_skills?.length &&
                    <p className="text-sm">{t('opportunities.notSpecified')}</p>}
                </DetailSection>

                {showMatch && <AcademicDetails match={academicMatch} isCourse={isCourse} courseNames={courseNames} />}

                {(!courseRows || courseExtras.length > 0) && <DetailSection icon={isCourse ? BookOpen : BriefcaseBusiness} title={t('opportunities.outcomes')}>
                  {courseRows ? <dl className="grid gap-4 sm:grid-cols-2">
                    {courseExtras.map((row, index) => <Fact key={index} icon={row.time ? CalendarDays : CheckCircle2} label={t(`opportunities.${row.label}`)}>
                      {row.value}{row.time && <> <bdi dir="ltr">{displayDigits(row.time, i18n.language)}</bdi></>}
                    </Fact>)}
                  </dl> : <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed sm:text-base sm:leading-relaxed">
                    <bdi dir="auto">{extraDetails || t('opportunities.notSpecified')}</bdi>
                  </p>}
                </DetailSection>}
              </div>
            </div>
            {isCourse && <CourseReviews key={opportunity.id} courseId={opportunity.id} student={role === 'seeker'} enrollmentVersion={enrollmentVersion} />}
          </article>}
    <AnimatePresence>{interviewOpen && opportunity && <InterviewPrepPanel key={opportunity.id} opportunityId={opportunity.id} role={role} onClose={() => setInterviewOpen(false)} />}</AnimatePresence>
  </div>;
}
