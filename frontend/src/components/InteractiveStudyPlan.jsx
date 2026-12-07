import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
import Button from './Button';
import FormField from './FormField';

const types = ['faculty_mandatory', 'major_mandatory', 'major_elective'];
const typeStyles = {
  faculty_mandatory: 'border-[#2B362E] bg-[#2B362E]/10',
  major_mandatory: 'border-[#A37E5E] bg-[#A37E5E]/10',
  major_elective: 'border-[#E5E2D9] bg-[#FAF9F5]',
};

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
  const [hours, setHours] = useState(0);
  const [search, setSearch] = useState('');
  const [autoPrerequisites, setAutoPrerequisites] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [courseError, setCourseError] = useState(false);
  const [saving, setSaving] = useState(false);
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
      setCompleted(saved.completed_course_codes ?? []);
      setHours(saved.completed_credit_hours ?? 0);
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
  const automaticHours = selected.length > 0 && selected.every((code) => Number.isFinite(Number(byCode.get(code)?.credit_hours)))
    && selected.every((code) => byCode.get(code)?.credit_hours !== undefined && byCode.get(code)?.credit_hours !== null);
  const calculatedHours = automaticHours ? selected.reduce((sum, code) => sum + Number(byCode.get(code).credit_hours), 0) : hours;
  const groups = arrangeCourses(courses);
  const filtered = (items) => items.filter((course) => `${course.code} ${course.name_ar} ${course.name_en}`.toLowerCase().includes(search.trim().toLowerCase()));

  function changeMajor(value) {
    setMajorId(value);
    setCompleted([]);
    setHours(0);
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
    setSaving(true);
    try {
      const response = await api.put('/seeker/academic-profile', {
        major_id: Number(majorId),
        target_career_path_id: Number(pathId),
        completed_course_codes: selected,
        completed_credit_hours: Number(calculatedHours),
      });
      setHours(getApiData(response).completed_credit_hours ?? calculatedHours);
      notify(t('academic.saved'));
    } catch {
      notify(t('academic.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <section className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" aria-busy="true" aria-label={t('common.loading')} />;
  if (error) return <section className="surface-card space-y-4"><p role="alert">{t('academic.loadError')}</p><Button onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</Button></section>;

  return <section className="space-y-6" aria-labelledby="study-plan-title">
    <div><h2 id="study-plan-title" className="section-title">{t('academic.title')}</h2><p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('academic.intro')}</p></div>
    <div className="surface-card grid gap-4 sm:grid-cols-2">
      <FormField as="select" label={t('academic.major')} value={majorId} onChange={(event) => changeMajor(event.target.value)}>
        <option value="">{t('academic.selectMajor')}</option>
        {majors.map((item) => <option key={item.id} value={item.id}>{names(item)}</option>)}
      </FormField>
      <FormField as="select" label={t('academic.path')} value={pathId} onChange={(event) => setPathId(event.target.value)}>
        <option value="">{t('academic.selectPath')}</option>
        {paths.map((item) => <option key={item.id} value={item.id}>{names(item)}</option>)}
      </FormField>
      <FormField type="number" min="0" step="1" label={t('academic.hours')} value={calculatedHours} disabled={automaticHours && selected.length > 0}
        onChange={(event) => setHours(event.target.value)} />
      <div className="flex items-end"><Button onClick={save} loading={saving} disabled={!majorId || !pathId || !catalog || !Number.isInteger(Number(calculatedHours)) || Number(calculatedHours) < 0}>{t('common.save')}</Button></div>
      <p className="text-sm text-[#1C221E]/70 sm:col-span-2">{t(automaticHours && selected.length ? 'academic.hoursAutomatic' : 'academic.hoursManual')}</p>
    </div>
    {major && (courseError ? <div className="surface-card space-y-4"><p role="alert">{t('academic.courseError')}</p><Button onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</Button></div>
      : catalog ? <>
        <div className="surface-card space-y-4">
          <div className="flex flex-wrap gap-3 text-sm">{types.map((type) => <span key={type} className={`rounded-full border px-3 py-1 ${typeStyles[type]}`}>{t(`academic.types.${type}`)}</span>)}<span className="rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-[#15803D]">✓ {t('academic.completed')}</span></div>
          <p className="text-xs leading-relaxed text-[#1C221E]/70">{t('academic.guidance')}</p>
          <p className="text-sm tabular-nums">{t('academic.completedCount', { count: selected.length })}</p>
          <FormField label={t('common.search')} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('academic.searchPlaceholder')} />
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={autoPrerequisites} onChange={(event) => setAutoPrerequisites(event.target.checked)} className="h-4 w-4 accent-[#2B362E]" />{t('academic.autoPrerequisites')}</label>
        </div>
        {Object.keys(groups).filter((key) => key !== 'milestone').sort((a, b) => Number(a) - Number(b)).map((key) => {
          const items = filtered(groups[key]);
          return items.length ? <div key={key} className="surface-card space-y-4"><h3 className="text-lg font-semibold text-[#2B362E]">{t('academic.level', { level: key })}</h3><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map((course) => <CourseCard key={course.code} course={course} checked={completed.includes(course.code)} onToggle={toggleCourse} name={names(course)} t={t} />)}</div></div> : null;
        })}
        {filtered(groups.milestone || []).length > 0 && <div className="surface-card space-y-4"><h3 className="text-lg font-semibold text-[#2B362E]">{t('academic.milestone')}</h3><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered(groups.milestone).map((course) => <CourseCard key={course.code} course={course} checked={completed.includes(course.code)} onToggle={toggleCourse} name={names(course)} t={t} />)}</div></div>}
        {search && !Object.values(groups).some((items) => filtered(items).length) && <p className="surface-card text-sm">{t('academic.noSearchResults')}</p>}
        <p className="text-xs leading-relaxed text-[#1C221E]/70" dir="auto">{t('academic.source', { source: catalog.source || '—', edition: catalog.study_plan_edition || t('academic.editionUnknown') })}</p>
      </> : <div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" aria-busy="true" aria-label={t('common.loading')} />)}
  </section>;
}

function CourseCard({ course, checked, onToggle, name, t }) {
  return <label className={`flex min-w-0 cursor-pointer gap-3 rounded-xl border p-6 transition-colors duration-150 hover:border-[#A37E5E] focus-within:ring-2 focus-within:ring-[#A37E5E] ${checked ? 'border-[#BBF7D0] bg-[#F0FDF4]' : typeStyles[course.type]}`}>
    <input type="checkbox" checked={checked} onChange={() => onToggle(course.code)} className="mt-1 h-4 w-4 shrink-0 accent-[#15803D]" />
    <span className="min-w-0 space-y-1"><span className="flex items-start gap-2 font-semibold text-[#2B362E]" dir="auto">{checked && <Check className="h-4 w-4 shrink-0 text-[#15803D]" strokeWidth={1.75} aria-hidden="true" />}{name}</span><span className="block text-xs text-[#1C221E]/70" dir="auto">{course.code}</span>{course.prerequisites?.length > 0 && <span className="block text-xs text-[#1C221E]/75">{t('academic.prerequisites', { codes: course.prerequisites.join(', ') })}</span>}{course.min_credit_hours >= 80 && <span className="block text-xs tabular-nums text-[#1C221E]/75">{t('academic.minHours', { hours: course.min_credit_hours })}</span>}</span>
  </label>;
}
