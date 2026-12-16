import { useEffect, useMemo, useState } from 'react';
import { Check, Circle, LockKeyhole, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
import Button from './Button';
import CourseReference from './CourseReference';
import FormField from './FormField';
import PaginationBar from './PaginationBar';
import { getCompletedCredits, getCourseCredits, normalizeCompletedCourseCodes } from '../utils/courseCredits';
import { organizeStudyPlanYears, requiredElectiveCreditsByYear } from '../utils/studyPlanYears';

export default function InteractiveStudyPlan() {
  const { t, i18n } = useTranslation();
  const { notify } = useToast();
  const [majors, setMajors] = useState([]);
  const [paths, setPaths] = useState([]);
  const [courses, setCourses] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const [majorId, setMajorId] = useState('');
  const [pathId, setPathId] = useState('');
  const [completed, setCompleted] = useState([]);
  const [search, setSearch] = useState('');
  const [groupPages, setGroupPages] = useState({});
  const [autoPrerequisites, setAutoPrerequisites] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [courseError, setCourseError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    Promise.all([
      api.get('/majors', { signal: controller.signal }),
      api.get('/career-paths', { signal: controller.signal }),
      api.get('/seeker/academic-profile', { signal: controller.signal }),
    ]).then(([majorResponse, pathResponse, profileResponse]) => {
      if (controller.signal.aborted) return;
      const saved = getApiData(profileResponse);
      setMajors(getApiItems(getApiData(majorResponse)));
      setPaths(getApiItems(getApiData(pathResponse)));
      setMajorId(String(saved.major_id ?? ''));
      setPathId(String(saved.target_career_path_id ?? ''));
      setCompleted(normalizeCompletedCourseCodes(saved.completed_course_codes ?? []));
    }).catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  const major = majors.find((item) => String(item.id) === majorId);
  useEffect(() => {
    if (!major) { setCourses([]); setCatalog(null); return undefined; }
    const controller = new AbortController();
    setCourseError(false);
    setCatalog(null);
    api.get(`/majors/${encodeURIComponent(major.code)}/courses`, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const data = getApiData(response);
        setCourses(getApiItems(data));
        setCatalog(data);
      }).catch(() => { if (!controller.signal.aborted) setCourseError(true); });
    return () => controller.abort();
  }, [major?.code, attempt]);

  const names = (item) => i18n.language === 'ar' ? item.name_ar : item.name_en;
  const byCode = new Map(courses.map((course) => [course.code, course]));
  const selected = completed.filter((code) => byCode.has(code));
  const calculatedHours = getCompletedCredits(courses, selected);
  const hoursError = editing && catalog && calculatedHours < 9 ? t('academic.hoursBelow')
    : editing && catalog && calculatedHours > 132 ? t('academic.hoursAbove') : '';
  const plan = useMemo(() => organizeStudyPlanYears(courses, major?.code), [courses, major?.code]);
  const filtered = (items) => items.filter((course) => `${course.code} ${course.name_ar} ${course.name_en}`.toLowerCase().includes(search.trim().toLowerCase()));

  function changeMajor(value) {
    setMajorId(value);
    setCompleted([]);
    setGroupPages({});
  }

  function changeGroupPage(group, page) {
    setGroupPages((current) => ({ ...current, [group]: page }));
  }

  function toggleCourse(code) {
    if (completed.includes(code)) {
      setCompleted(completed.filter((item) => item !== code));
      return;
    }
    const next = new Set(completed);
    function add(item, visited = new Set()) {
      if (visited.has(item) || !byCode.has(item)) return;
      visited.add(item);
      if (autoPrerequisites) (byCode.get(item).prerequisites || []).forEach((prerequisite) => add(prerequisite, visited));
      next.add(item);
    }
    add(code);
    setCompleted([...next]);
  }

  async function save() {
    if (!majorId || !pathId || saving) return;
    if (hoursError) return;
    setSaving(true);
    try {
      await api.put('/seeker/academic-profile', {
        major_id: Number(majorId),
        target_career_path_id: Number(pathId),
        completed_course_codes: selected,
        completed_credit_hours: Number(calculatedHours),
      });
      setEditing(false);
      notify(t('academic.saved'));
    } catch {
      notify(t('academic.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  }

  function renderAcademicYear(index) {
    const allCourses = plan.years[index];
    const items = filtered(allCourses);
    const pageCount = Math.max(1, Math.ceil(items.length / 4));
    const page = Math.min(groupPages[index] || 1, pageCount);
    const visible = items.slice((page - 1) * 4, page * 4);
    const completedCount = allCourses.filter((course) => completed.includes(course.code)).length;
    const electiveOptions = allCourses.filter((course) => course.type === 'major_elective').length;
    return <div key={index} className="surface-card space-y-4">
      <div className="border-b border-[#E5E2D9] pb-4"><h3 className="text-lg font-semibold text-[#2B362E]">{t(`academic.years.${index + 1}`)}</h3><p className="mt-1 text-xs tabular-nums text-[#1C221E]/70">{t('academic.yearCount', { total: allCourses.length, completed: completedCount })}</p><p className="mt-1 text-xs tabular-nums text-[#1C221E]/70">{t('academic.yearCredits', { hours: plan.requiredHours[index], options: electiveOptions, electiveHours: requiredElectiveCreditsByYear[index] })}</p></div>
      <div className="grid gap-3 xl:grid-cols-2">{visible.map((course) => <CourseCard key={course.code} course={course} checked={completed.includes(course.code)} locked={!completed.includes(course.code) && ((course.prerequisites || []).some((code) => !completed.includes(code)) || Number(course.min_credit_hours || 0) > Number(calculatedHours))} editing={editing} onToggle={toggleCourse} language={i18n.language} byCode={byCode} t={t} />)}</div>
      {pageCount > 1 && <PaginationBar page={page} lastPage={pageCount} onChange={(next) => changeGroupPage(index, next)} label={t('academic.coursePages')} />}
    </div>;
  }

  if (loading) {
    return <section className="space-y-6" aria-labelledby="study-plan-title">
      <header className="border-b border-[#E5E2D9] pb-4">
        <h2 id="study-plan-title" className="section-title">{t('academic.title')}</h2>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('academic.intro')}</p>
      </header>
      <div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" aria-busy="true" aria-label={t('common.loading')} />
    </section>;
  }
  if (error) return <section className="surface-card space-y-4"><p role="alert">{t('academic.loadError')}</p><Button onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</Button></section>;

  return <section className="space-y-6" aria-labelledby="study-plan-title">
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E2D9] pb-4"><div><h2 id="study-plan-title" className="section-title">{t('academic.title')}</h2><p className="mt-2 max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('academic.intro')}</p></div>{!editing && <Button variant="secondary" onClick={() => setEditing(true)}>{t('academic.editCourses')}</Button>}</div>
    <div className="surface-card grid gap-4 sm:grid-cols-2">
      <FormField as="select" label={t('academic.major')} value={majorId} onChange={(event) => changeMajor(event.target.value)} disabled={!editing}>
        <option value="">{t('academic.selectMajor')}</option>
        {majors.map((item) => <option key={item.id} value={item.id}>{names(item)}</option>)}
      </FormField>
      <FormField as="select" label={t('academic.path')} value={pathId} onChange={(event) => setPathId(event.target.value)} disabled={!editing}>
        <option value="">{t('academic.selectPath')}</option>
        {paths.map((item) => <option key={item.id} value={item.id}>{names(item)}</option>)}
      </FormField>
      <FormField type="number" label={t('academic.hours')} value={calculatedHours} disabled error={hoursError} inputClassName="tabular-nums" dir="ltr" />
      {editing && <div className="flex items-end"><Button onClick={save} loading={saving} disabled={!majorId || !pathId || !catalog}>{t('common.save')}</Button></div>}
      <p className="text-sm text-[#1C221E]/70 sm:col-span-2">{t('academic.hoursAutomatic')}</p>
    </div>
    {major && (courseError ? <div className="surface-card space-y-4"><p role="alert">{t('academic.courseError')}</p><Button onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</Button></div>
      : catalog ? <>
        <div className="surface-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E2D9] pb-4"><div className="flex flex-wrap gap-6"><p className="text-base font-semibold tabular-nums text-[#2B362E]">{t('academic.completedCount', { count: selected.length })}</p><p className="text-base font-semibold tabular-nums text-[#2B362E]">{t('academic.creditHours', { count: calculatedHours })}</p></div><div className="flex flex-wrap gap-2 text-xs"><span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-[#15803D]"><Check className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />{t('academic.completed')}</span><span className="inline-flex items-center gap-1 rounded-full border border-[#E6D7C8] bg-[#F5EFEA] px-3 py-1 text-[#8E6B4D]"><Circle className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />{t('academic.unlocked')}</span><span className="inline-flex items-center gap-1 rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-[#1C221E]/70"><LockKeyhole className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />{t('academic.locked')}</span></div></div>
          <div className="border-s-2 border-[#A37E5E] ps-3 text-xs leading-relaxed text-[#1C221E]/70"><p>{t('academic.suggestedPlan')}</p><p className="mt-1">{t('academic.guidance')}</p></div>
          <div><label htmlFor="study-plan-search" className="mb-2 block text-sm font-medium text-[#2B362E]">{t('common.search')}</label><div className="relative"><Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#1C221E]/60" aria-hidden="true" /><input id="study-plan-search" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setGroupPages({}); }} placeholder={t('academic.searchPlaceholder')} dir={i18n.language === 'ar' ? 'rtl' : 'ltr'} className="h-10 w-full rounded-lg border border-[#E5E2D9] bg-white ps-10 pe-4 text-start text-sm text-[#1C221E] placeholder:text-[#1C221E]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" /></div></div>
          {editing && <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={autoPrerequisites} onChange={(event) => setAutoPrerequisites(event.target.checked)} className="h-4 w-4 accent-[#2B362E]" />{t('academic.autoPrerequisites')}</label>}
        </div>
        {[0, 1, 2, 3].map(renderAcademicYear)}
        {search && !plan.years.some((items) => filtered(items).length) && <p className="surface-card text-sm">{t('academic.noSearchResults')}</p>}
      </> : <div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" aria-busy="true" aria-label={t('common.loading')} />)}
  </section>;
}

function CourseCard({ course, checked, locked, editing, onToggle, language, byCode, t }) {
  const Container = editing ? 'label' : 'div';
  const state = checked ? 'completed' : locked ? 'locked' : 'unlocked';
  const tone = checked ? 'border-[#BBF7D0] bg-[#F0FDF4]' : locked ? 'border-[#E5E2D9] bg-[#FAF9F5]' : 'border-[#E6D7C8] bg-[#F5EFEA]';
  const statusTone = checked ? 'text-[#15803D]' : locked ? 'text-[#1C221E]/65' : 'text-[#8E6B4D]';
  const StatusIcon = checked ? Check : locked ? LockKeyhole : Circle;
  const prerequisiteNames = (course.prerequisites || []).map((code) => byCode.get(code)).filter(Boolean);
  // Both title lines share one physical edge even though their text directions differ.
  const titleAlignment = language === 'ar' ? 'text-right' : 'text-left';
  return <Container className={`block min-w-0 rounded-lg border p-4 transition-colors duration-150 ${tone} ${editing ? 'cursor-pointer hover:border-[#A37E5E] focus-within:ring-2 focus-within:ring-[#A37E5E]' : ''}`}>
    <div className="flex min-w-0 items-start gap-3">
      {editing && <input type="checkbox" checked={checked} onChange={() => onToggle(course.code)} className="mt-1 h-5 w-5 shrink-0 accent-[#15803D]" />}
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className={`flex min-w-0 flex-1 flex-col items-stretch gap-1 ${titleAlignment}`}>
            <span className="block break-words text-base font-semibold leading-snug text-[#2B362E]" dir={language === 'ar' ? 'rtl' : 'ltr'}>{language === 'ar' ? course.name_ar : course.name_en}</span>
            <span className="block break-words text-xs leading-relaxed text-[#1C221E]/65" dir={language === 'ar' ? 'ltr' : 'rtl'}>{language === 'ar' ? course.name_en : course.name_ar}</span>
          </div>
          <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold ${statusTone}`}><StatusIcon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t(`academic.${state}`)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#1C221E]/80"><span>{t(`academic.types.${course.type}`)}</span><span className="tabular-nums">{t('academic.creditHours', { count: getCourseCredits(course) })}</span></div>
        <div className="space-y-1 border-t border-[#2B362E]/10 pt-3 text-xs leading-relaxed text-[#1C221E]/75">
          {prerequisiteNames.length > 0 && <p>{t('academic.prerequisitesLabel')}: {prerequisiteNames.map((prerequisite, index) => <span key={prerequisite.code}>{index > 0 && '، '}<bdi dir={language === 'ar' ? 'rtl' : 'ltr'}>{language === 'ar' ? prerequisite.name_ar : prerequisite.name_en}</bdi></span>)}</p>}
          {course.min_credit_hours >= 80 && <p className="tabular-nums">{t('academic.minHours', { hours: course.min_credit_hours })}</p>}
          <CourseReference code={course.code} />
        </div>
      </div>
    </div>
  </Container>;
}
