import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
import Button from './Button';
import FormField from './FormField';
import PaginationBar from './PaginationBar';
import { getCompletedCredits, getCourseCredits, normalizeCompletedCourseCodes } from '../utils/courseCredits';

function arrangeCourses(courses) {
  const byCode = new Map(courses.map((course) => [course.code, course]));
  const levels = new Map();
  function levelOf(code, visiting = new Set()) {
    if (levels.has(code)) return levels.get(code);
    if (visiting.has(code)) return 1;
    const course = byCode.get(code);
    if (!course) return 0;
    const next = new Set(visiting);
    next.add(code);
    const prerequisites = (course.prerequisites || []).filter((item) => byCode.has(item));
    const level = prerequisites.length ? 1 + Math.max(...prerequisites.map((item) => levelOf(item, next))) : 1;
    levels.set(code, level);
    return level;
  }
  const groups = {};
  courses.forEach((course) => {
    const level = levelOf(course.code);
    const key = course.min_credit_hours >= 80 ? 'milestone' : level;
    if (!groups[key]) groups[key] = [];
    groups[key].push(course);
  });
  return groups;
}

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
  const groups = useMemo(() => arrangeCourses(courses), [courses]);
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

  function renderCourseGroup(key, items, title) {
    if (!items.length) return null;
    const pageCount = Math.max(1, Math.ceil(items.length / 9));
    const page = Math.min(groupPages[key] || 1, pageCount);
    const visible = items.slice((page - 1) * 9, page * 9);
    return <div key={key} className="surface-card space-y-4">
      <h3 className="text-lg font-semibold text-[#2B362E]">{title}</h3>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{visible.map((course) => <CourseCard key={course.code} course={course} checked={completed.includes(course.code)} locked={!completed.includes(course.code) && ((course.prerequisites || []).some((code) => !completed.includes(code)) || Number(course.min_credit_hours || 0) > Number(calculatedHours))} editing={editing} onToggle={toggleCourse} language={i18n.language} byCode={byCode} t={t} />)}</div>
      <PaginationBar page={page} lastPage={pageCount} onChange={(next) => changeGroupPage(key, next)} label={t('academic.coursePages')} />
    </div>;
  }

  if (loading) return <section className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" aria-busy="true" aria-label={t('common.loading')} />;
  if (error) return <section className="surface-card space-y-4"><p role="alert">{t('academic.loadError')}</p><Button onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</Button></section>;

  return <section className="space-y-6" aria-labelledby="study-plan-title">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 id="study-plan-title" className="section-title">{t('academic.title')}</h2><p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('academic.intro')}</p></div>{!editing && <Button variant="secondary" onClick={() => setEditing(true)}>{t('academic.editCourses')}</Button>}</div>
    <div className="surface-card grid gap-4 sm:grid-cols-2">
      <FormField as="select" label={t('academic.major')} value={majorId} onChange={(event) => changeMajor(event.target.value)} disabled={!editing}>
        <option value="">{t('academic.selectMajor')}</option>
        {majors.map((item) => <option key={item.id} value={item.id}>{names(item)}</option>)}
      </FormField>
      <FormField as="select" label={t('academic.path')} value={pathId} onChange={(event) => setPathId(event.target.value)} disabled={!editing}>
        <option value="">{t('academic.selectPath')}</option>
        {paths.map((item) => <option key={item.id} value={item.id}>{names(item)}</option>)}
      </FormField>
      <FormField type="number" label={t('academic.hours')} value={calculatedHours} disabled error={hoursError} />
      {editing && <div className="flex items-end"><Button onClick={save} loading={saving} disabled={!majorId || !pathId || !catalog}>{t('common.save')}</Button></div>}
      <p className="text-sm text-[#1C221E]/70 sm:col-span-2">{t('academic.hoursAutomatic')}</p>
    </div>
    {major && (courseError ? <div className="surface-card space-y-4"><p role="alert">{t('academic.courseError')}</p><Button onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</Button></div>
      : catalog ? <>
        <div className="surface-card space-y-4">
          <div className="flex flex-wrap gap-3 text-sm"><span className="rounded-full border border-[#2B362E] bg-[#2B362E]/15 px-3 py-1">{t('academic.completed')}</span><span className="rounded-full border border-[#2B362E]/40 bg-[#FAF9F5] px-3 py-1">{t('academic.unlocked')}</span><span className="rounded-full border border-[#E5E2D9] bg-[#E5E2D9]/70 px-3 py-1">{t('academic.locked')}</span></div>
          <p className="text-xs leading-relaxed text-[#1C221E]/70">{t('academic.guidance')}</p>
          <p className="text-sm tabular-nums">{t('academic.completedCount', { count: selected.length })}</p>
          <FormField label={t('common.search')} value={search} onChange={(event) => { setSearch(event.target.value); setGroupPages({}); }} placeholder={t('academic.searchPlaceholder')} />
          {editing && <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={autoPrerequisites} onChange={(event) => setAutoPrerequisites(event.target.checked)} className="h-4 w-4 accent-[#2B362E]" />{t('academic.autoPrerequisites')}</label>}
        </div>
        {Object.keys(groups).filter((key) => key !== 'milestone').sort((a, b) => Number(a) - Number(b)).map((key) => renderCourseGroup(key, filtered(groups[key]), t('academic.level', { level: key })))}
        {renderCourseGroup('milestone', filtered(groups.milestone || []), t('academic.milestone'))}
        {search && !Object.values(groups).some((items) => filtered(items).length) && <p className="surface-card text-sm">{t('academic.noSearchResults')}</p>}
        <p className="text-xs leading-relaxed text-[#1C221E]/70" dir="auto">{t('academic.source', { source: catalog.source || '—', edition: catalog.study_plan_edition || t('academic.editionUnknown') })}</p>
      </> : <div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" aria-busy="true" aria-label={t('common.loading')} />)}
  </section>;
}

function CourseCard({ course, checked, locked, editing, onToggle, language, byCode, t }) {
  const Container = editing ? 'label' : 'div';
  const state = checked ? 'completed' : locked ? 'locked' : 'unlocked';
  const background = checked
    ? 'border-[#2B362E] bg-[#2B362E]/15'
    : locked ? 'border-[#E5E2D9] bg-[#E5E2D9]/70' : 'border-[#2B362E]/40 bg-[#FAF9F5]';

  const prerequisiteNames = (course.prerequisites || []).map((code) => byCode.get(code)).filter(Boolean);
  return <Container className={`flex min-w-0 gap-2 rounded-xl border p-6 text-start text-xs leading-relaxed ${background} ${editing ? 'cursor-pointer transition-colors duration-150 hover:border-[#A37E5E] focus-within:ring-2 focus-within:ring-[#A37E5E]' : ''}`}>
    {editing && <input type="checkbox" checked={checked} onChange={() => onToggle(course.code)} className="mt-1 h-4 w-4 shrink-0 accent-[#2B362E]" />}
    <span className="min-w-0 space-y-1"><span className="flex items-start gap-2 font-semibold leading-relaxed text-[#2B362E]">{checked && <Check className="h-4 w-4 shrink-0 text-[#2B362E]" strokeWidth={1.75} aria-hidden="true" />}<span dir={language === 'ar' ? 'rtl' : 'ltr'} className="min-w-0 text-start">{language === 'ar' ? course.name_ar : course.name_en}</span></span><span className="block text-xs text-[#1C221E]/80" dir={language === 'ar' ? 'ltr' : 'rtl'}>{language === 'ar' ? course.name_en : course.name_ar}</span><span className="block font-medium text-[#1C221E]/80">{t(`academic.${state}`)} · {t(`academic.types.${course.type}`)}</span><span className="block tabular-nums text-[#1C221E]/80">{t('academic.creditHours', { count: getCourseCredits(course) })}</span>{prerequisiteNames.length > 0 && <span className="block text-[#1C221E]/80">{t('academic.prerequisitesLabel')}: {prerequisiteNames.map((prerequisite, index) => <span key={prerequisite.code}>{index > 0 && '، '}<bdi dir={language === 'ar' ? 'rtl' : 'ltr'}>{language === 'ar' ? prerequisite.name_ar : prerequisite.name_en}</bdi></span>)}</span>}{course.min_credit_hours >= 80 && <span className="block tabular-nums text-[#1C221E]/80">{t('academic.minHours', { hours: course.min_credit_hours })}</span>}</span>
  </Container>;
}
