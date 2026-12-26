import CourseReviews from '../components/CourseReviews';
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { BriefcaseBusiness, Clock3, Coins, MapPin, MonitorPlay } from 'lucide-react';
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
    rows.push({ label: key, value: translated, number: key === 'courseHours' });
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
      return item ? (i18n.language === 'ar' ? item.name_ar : item.name_en)
        : t(`opportunities.catalogFallback.${code}`, { defaultValue: t('opportunities.notSpecified') });
    }).join('، ');
  }

  const price = opportunity?.course_fee_amount == null ? t('opportunities.notSpecified') : Number(opportunity.course_fee_amount) === 0 ? t('provider.free') : t('provider.fee', { amount: opportunity.course_fee_amount, currency: opportunity.course_fee_currency });
  const duration = opportunity?.internship_duration_weeks == null ? t('opportunities.notSpecified') : t('provider.weeks', { count: opportunity.internship_duration_weeks });
  const companyId = opportunity?.company?.id ?? opportunity?.company_id;
  const companyMode = opportunity?.company?.mode ? t(`companyOnboarding.options.mode.${opportunity.company.mode}`, { defaultValue: '' }) : '';
  const companyHighlights = (opportunity?.company?.highlights || []).map((value) => displayCompanyHighlight(value, t));
  const courseRows = courseDetailRows(opportunity?.course_details, t);
  const courseHours = courseRows?.find((row) => row.label === 'courseHours')?.value;
  const courseDelivery = courseRows?.find((row) => row.label === 'courseDelivery')?.value;
  const opportunityLocation = displayCompanyLocation(opportunity?.location, t);
  const inDashboard = location.pathname.startsWith('/seeker/');
  const providerPath = inDashboard ? `/seeker/companies/${companyId}?from=${id}&return=${encodeURIComponent(backPath)}` : `/companies/${companyId}`;

  return <div id={inDashboard ? undefined : 'main-content'} className={`${inDashboard ? '' : 'mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8'} space-y-6`}>
    <Link to={backPath} className="button-secondary">{t('opportunities.back')}</Link>
    {loading ? <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" role="status" aria-label={t('common.loading')}><div className="surface-card state-skeleton h-64" /><div className="surface-card state-skeleton h-48" /></div>
      : error ? <div className="surface-card space-y-4"><p role="alert">{t('opportunities.loadError')}</p><Button onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</Button></div>
        : !opportunity ? <div className="surface-card text-center"><BriefcaseBusiness className="mx-auto h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><p className="mt-4">{t('opportunities.notFound')}</p></div>
          : <article className="space-y-4">
            <header className="surface-card space-y-2">
              <div className="flex flex-wrap gap-2">{opportunity.is_featured && <StatusPill tone="warning">{t('provider.featured')}</StatusPill>}<StatusPill>{t(opportunity.provider_type === 'course_provider' ? 'provider.course' : 'provider.internship')}</StatusPill>{opportunity.is_university_requirement && <StatusPill tone="warning">{t('opportunities.universityRequirement')}</StatusPill>}</div>
              <div className="flex items-start justify-between gap-4"><h1 className="section-title" dir="auto">{opportunity.title}</h1>
                {role === 'seeker' && <BookmarkButton id={opportunity.id} saved={bookmarks.savedIds.includes(opportunity.id)} disabled={!bookmarks.ready} pending={bookmarks.pending.includes(opportunity.id)} onToggle={bookmarks.toggle} />}
              </div>
              <div className="flex items-center gap-4">
                <ProfileAvatar src={opportunity.company?.image_url} name={opportunity.company?.name || opportunity.company_name || opportunity.title} className="h-10 w-10 rounded-lg border border-[#E5E2D9] text-xs" />
                {companyId
                  ? <Link to={providerPath} state={{ from: location.pathname, listingFrom: backPath }} className="font-medium text-[#2B362E] underline underline-offset-4 transition-colors duration-150 hover:text-[#1F2822] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" dir="auto">{opportunity.company?.name || opportunity.company_name}</Link>
                  : <p className="font-medium" dir="auto">{opportunity.company?.name}</p>}
                {opportunity.company?.verification_status === 'verified' && <StatusPill tone="success">{t('jobs.verified')}</StatusPill>}
              </div>
            </header>
            <dl className="surface-card flex flex-wrap gap-4 text-sm">
              <div className="min-w-40 flex-1"><dt className="flex items-center gap-2 text-[#1C221E]/70"><MapPin className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('opportunities.location')}</dt><dd className="mt-1 font-semibold" dir="auto">{opportunityLocation || t('opportunities.notSpecified')}</dd></div>
              <div className="min-w-40 flex-1"><dt className="flex items-center gap-2 text-[#1C221E]/70"><Clock3 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('opportunities.duration')}</dt><dd className="mt-1 font-semibold tabular-nums" dir="auto">{duration}</dd></div>
              {courseHours && <div className="min-w-40 flex-1"><dt className="flex items-center gap-2 text-[#1C221E]/70"><Clock3 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('opportunities.courseHours')}</dt><dd className="mt-1 font-semibold tabular-nums" dir="auto"><bdi dir="ltr">{courseHours}</bdi> {t('opportunities.hoursUnit')}</dd></div>}
              {courseDelivery && <div className="min-w-40 flex-1"><dt className="flex items-center gap-2 text-[#1C221E]/70"><MonitorPlay className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('opportunities.courseDelivery')}</dt><dd className="mt-1 font-semibold" dir="auto">{courseDelivery}</dd></div>}
              <div className="min-w-40 flex-1"><dt className="flex items-center gap-2 text-[#1C221E]/70"><Coins className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('opportunities.price')}</dt><dd className="mt-1 font-semibold tabular-nums">{opportunity.course_fee_amount == null || Number(opportunity.course_fee_amount) === 0 ? price : <bdi dir="ltr">{price}</bdi>}</dd></div>
            </dl>
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <div className="space-y-4">
            <section className="surface-card"><h2 className="text-xl font-semibold text-[#2B362E]">{t('opportunities.description')}</h2><p className="mt-3 max-w-prose whitespace-pre-line text-sm leading-relaxed" dir="auto">{opportunity.description || t('opportunities.notSpecified')}</p></section>
            {(opportunity.company?.overview || opportunity.company?.specialization || opportunity.company?.domains?.length > 0 || companyMode || companyHighlights.length > 0) && <section className="surface-card space-y-4">
              <h2 className="text-xl font-semibold">{t('opportunities.aboutCompany')}</h2>
              {opportunity.company?.overview && <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed" dir="auto">{opportunity.company.overview}</p>}
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                {opportunity.company?.specialization && <div><dt className="font-semibold">{t('companyInfo.specialization')}</dt><dd className="mt-1" dir="auto">{displayCourseValue(opportunity.company.specialization, 'domains', t)}</dd></div>}
                {opportunity.company?.domains?.length > 0 && <div><dt className="font-semibold">{t('companyInfo.domains')}</dt><dd className="mt-1" dir="auto">{opportunity.company.domains.map((domain) => displayCourseValue(domain, 'domains', t)).join(' · ')}</dd></div>}
                {companyMode && <div><dt className="font-semibold">{t('companyInfo.mode')}</dt><dd className="mt-1">{companyMode}</dd></div>}
                {companyHighlights.length > 0 && <div><dt className="font-semibold">{t('companyInfo.highlights')}</dt><dd className="mt-1" dir="auto">{companyHighlights.join(' · ')}</dd></div>}
              </dl>
            </section>}
            <section className="surface-card space-y-4" dir="auto"><h2 className="text-xl font-semibold">{t('opportunities.requirements')}</h2>
              <p className="text-sm"><strong>{t('academicMatch.targetMajors')}:</strong> <span dir="auto">{translatedNames(opportunity.target_major_codes, majors, 'code') || t('opportunities.notSpecified')}</span></p>
              <p className="text-sm"><strong>{t('academicMatch.path')}:</strong> <span dir="auto">{translatedNames(opportunity.target_career_path_slugs, paths, 'slug') || t('opportunities.notSpecified')}</span></p>
              {opportunity.required_academic_course_codes?.length > 0 && <p className="text-sm"><strong>{t('academicMatch.requiredCourses')}:</strong> <bdi dir="ltr">{opportunity.required_academic_course_codes.join(', ')}</bdi></p>}
              {opportunity.required_skills?.length > 0 && <p><strong>{t('opportunities.skills')}:</strong> {opportunity.required_skills.join('، ')}</p>}
            </section>
            {role === 'seeker' && academicMatch && <section className="surface-card space-y-3">
              <h2 className="text-xl font-semibold text-[#2B362E]">{t('academicMatch.detailsTitle')}</h2>
              <AcademicMatchBadge match={academicMatch} isCourse={opportunity.provider_type === 'course_provider'} />
              {academicMatch.available ? <>
                <div role="progressbar" aria-label={t('academicMatch.label')} aria-valuenow={academicMatch.score} aria-valuemin="0" aria-valuemax="100" className="progress-track"><div className="progress-fill" style={{ width: `${academicMatch.score}%` }} /></div>
                <ul className="space-y-1 text-sm"><li>{t('academicMatch.path')}: <bdi dir="ltr">{academicMatch.path_points}/50</bdi></li><li>{t('academicMatch.courses')}: <bdi dir="ltr">{academicMatch.course_points}/40</bdi></li><li>{t('academicMatch.major')}: <bdi dir="ltr">{academicMatch.major_points}/10</bdi></li></ul>
                {academicMatch.major_points === 0 && <p className="text-sm text-[#1C221E]/70">{t('academicMatch.majorMismatchHint')}</p>}
                {academicMatch.completed_required_course_codes.length > 0 && <p className="text-sm">{t('academicMatch.completed')}: <bdi dir="ltr">{academicMatch.completed_required_course_codes.join(', ')}</bdi></p>}
                {academicMatch.missing_required_course_codes.length > 0 && <p className="text-sm">{t('academicMatch.missing')}: <bdi dir="ltr">{academicMatch.missing_required_course_codes.join(', ')}</bdi></p>}
              </> : <p className="text-sm text-[#1C221E]/70">{t('academicMatch.unavailableHint')}</p>}
              <p className="text-xs text-[#1C221E]/70">{t(opportunity.provider_type === 'course_provider' ? 'academicMatch.courseDisclaimer' : 'academicMatch.disclaimer')}</p>
            </section>}
            <section className="surface-card space-y-4"><h2 className="text-xl font-semibold">{t('opportunities.outcomes')}</h2>
              {courseRows ? courseRows.length ? <dl className="grid gap-4 sm:grid-cols-2">
                {courseRows.map((row, index) => <div key={`${row.label}-${index}`} className="rounded-lg bg-[#FAF9F5] p-4">
                  <dt className="text-sm text-[#1C221E]/70">{t(`opportunities.${row.label}`)}</dt>
                  <dd className="mt-2 text-sm font-semibold leading-relaxed text-[#2B362E]" dir="auto">{row.number ? <bdi dir="ltr" className="tabular-nums">{row.value}</bdi> : row.value}{row.time && <> <bdi dir="ltr" className="tabular-nums">{row.time}</bdi></>}</dd>
                </div>)}
              </dl> : <p className="text-sm">{t('opportunities.notSpecified')}</p>
                : <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed" dir="auto">{opportunity.internship_details || opportunity.course_details || t('opportunities.notSpecified')}</p>}
            </section>
              </div>
              <aside className="surface-card space-y-4 lg:sticky lg:top-24">
                <h2 className="text-lg font-semibold text-[#2B362E]">{t(opportunity.provider_type === 'course_provider' ? 'provider.course' : 'provider.internship')}</h2>
                <div className="flex flex-col gap-3">
              {opportunity.provider_type === 'course_provider' && Number(opportunity.course_fee_amount) > 0
                ? <CourseCheckoutButton onPaid={refreshEnrollment} courseId={opportunity.id} amount={opportunity.course_fee_amount} currency={opportunity.course_fee_currency} fullWidth />
                : <OpportunityApplyButton onApplied={refreshEnrollment} opportunityId={opportunity.id} isUniversityRequirement={opportunity.is_university_requirement} completedCredits={completedCredits} fullWidth />}
              {opportunity.provider_type === 'internship_provider' && <Button className="w-full" variant="secondary" onClick={() => setInterviewOpen(true)}>{t('interviewPrep.open')}</Button>}
                </div>
              </aside>
            </div>
            {opportunity.provider_type === 'course_provider' && <CourseReviews key={opportunity.id} courseId={opportunity.id} student={role === 'seeker'} enrollmentVersion={enrollmentVersion} />}
          </article>}
    <AnimatePresence>{interviewOpen && opportunity && <InterviewPrepPanel key={opportunity.id} opportunityId={opportunity.id} role={role} onClose={() => setInterviewOpen(false)} />}</AnimatePresence>
  </div>;
}
