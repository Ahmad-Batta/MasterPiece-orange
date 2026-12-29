import { displayLocale, displayNumber, displayDate, displayDigits } from '../utils/displayFormat';
import { localizedSpecialization } from '../utils/opportunitySpecialization';
import OpportunityMedia from '../components/OpportunityMedia';
import OpportunityFields from '../components/OpportunityFields';
import CourseRating from '../components/CourseRating';
import FeaturedCreditPack, { FeaturedPackLabel } from '../components/FeaturedCreditPack';
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BriefcaseBusiness, ChevronDown, MoreHorizontal, Plus, X } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import FormField from '../components/FormField';
import IconBadge from '../components/IconBadge';
import ModalShell from '../components/ModalShell';
import PaginationBar from '../components/PaginationBar';
import StatusPill from '../components/StatusPill';
import { useConfirm } from '../components/ConfirmProvider';
import { useToast } from '../context/ToastContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { opportunityUpload, technologyError } from '../utils/opportunityForm';
import { getValidationErrors } from '../utils/validationErrors';
import { openBilling } from '../utils/seekerProfile';
import { courseLevels, courseOutcomes, displayCompanyLocation, displayCourseValue } from '../utils/profileOptions';

const deliveryModes = ['Online', 'In person', 'Hybrid'];
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function readCourseDetails(details) {
  const fields = { course_domain: '', course_schedule: [], course_hours: '', delivery_mode: '', course_level: '', course_outcomes: '' };
  if (!details?.startsWith('Course / دورة:')) return { ...fields, oldDetails: details || '' };
  const names = { 'Domain / المجال': 'course_domain', 'Hours / الساعات': 'course_hours', 'Delivery / التقديم': 'delivery_mode', 'Level / المستوى': 'course_level', 'Outcomes / المخرجات': 'course_outcomes' };
  for (const line of details.split('\n')) {
    const [label, value] = line.split(': ');
    if (label === 'Schedule / المواعيد') {
      const time = value?.match(/^([A-Za-z]+) \/ .* (\d{2}:\d{2})-(\d{2}:\d{2})$/);
      if (time && weekdays.includes(time[1])) fields.course_schedule.push({ day: time[1], start: time[2], end: time[3] });
    }
    if (names[label]) fields[names[label]] = (value || '').split(' / ')[0];
  }
  return { ...fields, oldDetails: '' };
}

const blank = {
  cover_image: null, technologies: [], technology: '',
  title: '', content: '', status: 'closed', location: '', category_id: '', job_type: '',
  salary_min: '', salary_max: '', experience_level: '', required_skills: '',
  target_major_codes: [], target_career_path_slugs: [], required_academic_course_codes: [], internship_details: '',
  internship_duration_weeks: '', course_domain: '', course_schedule: [], course_hours: '', delivery_mode: '', course_level: '', course_outcomes: '', course_fee_amount: '', course_fee_currency: 'JOD',
};

function OpportunityThumbnail({ src }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;

  return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)}
    className="aspect-video w-16 shrink-0 rounded-lg border border-[#E5E2D9] object-cover md:w-12 lg:w-16" />;
}

function OpportunityStatus({ item, draft }) {
  const { t } = useTranslation();
  return <div className="flex flex-wrap items-center gap-2">
    <StatusPill tone={draft ? 'warning' : item.status === 'active' ? 'success' : 'neutral'}>{draft ? t('provider.draft') : t(`companyWorkspace.status.${item.status}`, { defaultValue: t('provider.statusUnknown') })}</StatusPill>
    {item.is_featured && <span className="whitespace-nowrap rounded-full bg-[#2B362E] px-2 py-1 text-xs font-semibold text-white">{t('provider.featured')}</span>}
  </div>;
}

export default function CompanyJobsPage() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const { notify } = useToast();
  const confirm = useConfirm();
  const [profile, setProfile] = useState(null);
  const [items, setItems] = useState([]);
  const [majors, setMajors] = useState([]);
  const [paths, setPaths] = useState([]);
  const [academicCourses, setAcademicCourses] = useState([]);
  const [courseSearch, setCourseSearch] = useState('');
  const [coursePage, setCoursePage] = useState(1);
  const [courseCatalogError, setCourseCatalogError] = useState(false);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ last_page: 1 });
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(false);
  const [jobsError, setJobsError] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [openActionId, setOpenActionId] = useState(null);
  const actionButtonRef = useRef(null);
  const actionMenuRef = useRef(null);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [writing, setWriting] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [expandedIds, setExpandedIds] = useState([]);
  const [featuredCredits, setFeaturedCredits] = useState(null);
  const [creditsLoadError, setCreditsLoadError] = useState(false);
  const [promotionMessage, setPromotionMessage] = useState('');
  const [promotionError, setPromotionError] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const featureId = searchParams.get('feature_id');
  const featureSession = searchParams.get('session_id');
  const featureCancelled = searchParams.get('feature_cancelled');
  const loading = catalogLoading || jobsLoading;
  const loadError = catalogError || jobsError;
  const verified = profile?.verification_status === 'verified';
  const typed = Boolean(profile?.provider_type);
  const isTypedPost = typed && (!editing || Boolean(editing.provider_type));
  const isCoursePost = isTypedPost && profile.provider_type === 'course_provider';
  const canChooseStatus = verified || isCoursePost;
  const publishStatus = canChooseStatus ? form.status : 'closed';
  const courseCatalogReady = majors.length > 0 && academicCourses.length === majors.length;
  const availableCourses = [];
  const availableCourseCodes = new Set();
  for (const group of academicCourses) {
    if (!form.target_major_codes.includes(group.major.code)) continue;
    for (const course of group.courses) {
      if (availableCourseCodes.has(course.code)) continue;
      availableCourseCodes.add(course.code);
      availableCourses.push(course);
    }
  }
  const matchingCourses = availableCourses.filter((course) => `${course.code} ${course.name_ar} ${course.name_en}`.toLowerCase().includes(courseSearch.trim().toLowerCase()));
  const courseLastPage = Math.max(1, Math.ceil(matchingCourses.length / 6));
  const pageCourses = matchingCourses.slice((coursePage - 1) * 6, coursePage * 6);

  useLayoutEffect(() => {
    if (openActionId === null || !actionButtonRef.current || !actionMenuRef.current) return;

    const buttonBox = actionButtonRef.current.getBoundingClientRect();
    const menu = actionMenuRef.current;
    const menuBox = menu.getBoundingClientRect();
    const below = buttonBox.bottom + 8;
    const above = buttonBox.top - menuBox.height - 8;
    const top = below + menuBox.height <= window.innerHeight - 8 ? below : Math.max(8, above);
    const preferredLeft = document.documentElement.dir === 'rtl'
      ? buttonBox.right + 8
      : buttonBox.left - menuBox.width - 8;
    const left = Math.max(8, Math.min(preferredLeft, window.innerWidth - menuBox.width - 8));

    menu.style.top = `${Math.min(top, window.innerHeight - menuBox.height - 8)}px`;
    menu.style.left = `${left}px`;
    menu.style.visibility = 'visible';
  }, [openActionId, i18n.language]);

  useEffect(() => {
    if (openActionId === null) return undefined;

    function closeOnOutsideClick(event) {
      if (actionButtonRef.current?.contains(event.target) || actionMenuRef.current?.contains(event.target)) return;
      if (event.target.closest('tbody button[aria-haspopup]')) return;
      setOpenActionId(null);
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') setOpenActionId(null);
    }
    function closeOnScroll(event) {
      if (!actionMenuRef.current?.contains(event.target)) setOpenActionId(null);
    }
    function closeOnResize() {
      setOpenActionId(null);
    }

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    window.addEventListener('scroll', closeOnScroll, true);
    window.addEventListener('resize', closeOnResize);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('scroll', closeOnScroll, true);
      window.removeEventListener('resize', closeOnResize);
    };
  }, [openActionId]);

  useEffect(() => {
    setOpenActionId(null);
  }, [location.pathname, location.search, page, retry]);

  useEffect(() => {
    const controller = new AbortController();
    setCatalogLoading(true);
    setCatalogError(false);
    setFeaturedCredits(null);
    setCreditsLoadError(false);
    Promise.all([
      api.get('/company/profile', { signal: controller.signal }),
      api.get('/majors', { signal: controller.signal }),
      api.get('/career-paths', { signal: controller.signal }),
      api.get('/categories', { signal: controller.signal }),
      api.get('/company/featured-credits', { signal: controller.signal }).catch(() => null),
    ]).then(([company, majorResult, pathResult, categoryResult, creditsResult]) => {
      if (controller.signal.aborted) return;
      setProfile(getApiData(company));
      setMajors(getApiItems(getApiData(majorResult)));
      setPaths(getApiItems(getApiData(pathResult)));
      setCategories(getApiItems(getApiData(categoryResult)));
      if (creditsResult) setFeaturedCredits(getApiData(creditsResult).remaining_credits);
      else setCreditsLoadError(true);
    }).catch(() => { if (!controller.signal.aborted) setCatalogError(true); })
      .finally(() => { if (!controller.signal.aborted) setCatalogLoading(false); });
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    if (!modalOpen || !isTypedPost || !majors.length || academicCourses.length) return undefined;
    const controller = new AbortController();
    setCourseCatalogError(false);
    Promise.all(majors.map((major) => api.get(`/majors/${major.code}/courses`, { signal: controller.signal })))
      .then((responses) => {
        if (controller.signal.aborted) return;
        setAcademicCourses(responses.map((response, index) => ({
          major: majors[index], courses: getApiItems(getApiData(response)),
        })));
      })
      .catch(() => { if (!controller.signal.aborted) setCourseCatalogError(true); });
    return () => controller.abort();
  }, [modalOpen, isTypedPost, majors, academicCourses.length]);

  useEffect(() => {
    const controller = new AbortController();
    setJobsLoading(true);
    setJobsError(false);
    api.get('/company/jobs', { params: { page }, signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const result = getApiData(response);
        setItems(getApiItems(result));
        setPagination(result.pagination || { last_page: 1 });
        if (page > (result.pagination?.last_page || 1)) setPage(result.pagination?.last_page || 1);
      }).catch(() => { if (!controller.signal.aborted) setJobsError(true); })
      .finally(() => { if (!controller.signal.aborted) setJobsLoading(false); });
    return () => controller.abort();
  }, [page, retry]);

  useEffect(() => {
    if (featureCancelled) {
      setPromotionError(false);
      setPromotionMessage(t('provider.featureCancelled'));
      setSearchParams({}, { replace: true });
      return;
    }
    if (!featureId || !featureSession) return;
    api.get(`/company/featured-promotions/${featureId}`, { params: { session_id: featureSession } })
      .then((response) => {
        const promotion = getApiData(response);
        setPromotionError(false);
        setPromotionMessage(t(promotion.status === 'paid' ? 'provider.featurePaid' : 'provider.featurePending'));
        if (promotion.status === 'paid') {
          setRetry((value) => value + 1);
          setSearchParams({}, { replace: true });
        }
      })
      .catch(() => {
        setPromotionError(true);
        setPromotionMessage(t('provider.featureError'));
      });
  }, [featureId, featureSession, featureCancelled, setSearchParams, t]);

  async function featureOpportunity(item) {
    if (actionId) return;
    if (featuredCredits === 0) {
      setPromotionMessage(t('provider.featureNoCredits'));
      setPromotionError(true);
      openBilling();
      return;
    }
    setActionId(item.id);
    try {
      const result = getApiData(await api.post(`/company/jobs/${item.id}/feature`));
      setFeaturedCredits(result.remaining_credits);
      setItems((current) => current.map((post) => post.id === item.id ? { ...post, is_featured: true } : post));
      notify(t('provider.featureApplied'));
    } catch (error) {
      if (error.response?.status === 402) {
        setFeaturedCredits(0);
        setPromotionMessage(t('provider.featureNoCredits'));
        setPromotionError(true);
        openBilling();
      } else {
        notify(t('provider.featureActionError'), 'error');
      }
    } finally {
      setActionId(null);
    }
  }
  const name = (item) => (i18n.language === 'ar' ? item.name_ar : item.name_en) || t('provider.unknownTarget');
  const number = new Intl.NumberFormat(displayLocale(i18n.language));
  function recordDate(value) {
    return displayDate(value, i18n.language) || t('admin.jobDetails.notProvided');
  }
  function providerLabel(type) {
    if (type === 'course_provider') return t('provider.course');
    if (type === 'internship_provider') return t('provider.internship');
    return t('provider.legacy');
  }
  function targetName(target, value) {
    if (target) return name(target);
    return t(`opportunities.catalogFallback.${value}`, { defaultValue: t('provider.unknownTarget') });
  }
  function isDraft(item) {
    return item.status === 'closed' && !verified && Boolean(item.provider_type);
  }
  function workSchedule(value) {
    if (!value) return t('admin.catalog.jobs.typeUnknown');
    return t(`provider.workSchedules.${value}`, { defaultValue: value });
  }
  function toggleDetails(id) {
    setExpandedIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  const refresh = () => setRetry((value) => value + 1);

  function open(item = null) {
    setEditing(item);
    setCourseSearch('');
    setCoursePage(1);
    const course = readCourseDetails(item?.course_details);
    const legacyCategory = categories.find((category) => category.name === profile?.industry) || categories[0];
    setForm(item ? {
      cover_image: null, technologies: item.technologies || [], technology: '',
      title: item.title || '', content: [item.description, course.oldDetails].filter(Boolean).join('\n\n'), status: item.status || 'closed',
      location: item.location || '', category_id: String(item.category_id || legacyCategory?.id || ''), job_type: item.job_type || '',
      salary_min: item.salary_min ?? '', salary_max: item.salary_max ?? '', experience_level: item.experience_level || '', required_skills: (item.required_skills || []).join(', '),
      target_major_codes: item.target_major_codes || [], target_career_path_slugs: item.target_career_path_slugs || [],
      required_academic_course_codes: item.required_academic_course_codes || [],
      internship_details: item.internship_details || '', internship_duration_weeks: item.internship_duration_weeks ?? '',
      course_domain: course.course_domain, course_schedule: course.course_schedule, course_hours: course.course_hours, delivery_mode: course.delivery_mode,
      course_level: course.course_level, course_outcomes: course.course_outcomes, course_fee_amount: item.course_fee_amount ?? '',
      course_fee_currency: item.course_fee_currency || 'JOD',
    } : { ...blank, status: profile?.provider_type === 'course_provider' && verified ? 'active' : 'closed', category_id: String(legacyCategory?.id || ''), target_major_codes: [], target_career_path_slugs: [], required_academic_course_codes: [], course_schedule: [] });
    setErrors({});
    setModalOpen(true);
  }

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    const errorField = field === 'technology' ? 'technologies' : field;
    setErrors((current) => ({ ...current, [errorField]: '' }));
  }

  async function toggleTarget(field, value) {
    const selected = form[field].includes(value);
    if (field === 'target_major_codes') {
      const nextMajors = selected ? form.target_major_codes.filter((code) => code !== value) : [...form.target_major_codes, value];
      if (selected && form.required_academic_course_codes.length) {
        if (!courseCatalogReady) {
          setErrors((current) => ({ ...current, required_academic_course_codes: t('academicMatch.catalogError') }));
          return;
        }
        const remainingCodes = new Set();
        for (const group of academicCourses) {
          if (nextMajors.includes(group.major.code)) {
            for (const course of group.courses) remainingCodes.add(course.code);
          }
        }
        const removedCourses = form.required_academic_course_codes.filter((code) => !remainingCodes.has(code));
        if (removedCourses.length) {
          change(field, nextMajors);
          const approved = await confirm(t('academicMatch.removeCoursesConfirm', { courses: removedCourses.join(', ') }));
          if (!approved) {
            change(field, form.target_major_codes);
            return;
          }
          change('required_academic_course_codes', form.required_academic_course_codes.filter((code) => remainingCodes.has(code)));
          setCoursePage(1);
          return;
        }
      }
      setCoursePage(1);
      change(field, nextMajors);
      return;
    }
    change(field, selected ? form[field].filter((item) => item !== value) : [...form[field], value]);
  }

  function toggleCourseDay(day) {
    setForm((current) => {
      const selected = current.course_schedule.some((slot) => slot.day === day);
      const schedule = selected
        ? current.course_schedule.filter((slot) => slot.day !== day)
        : [...current.course_schedule, { day, start: '', end: '' }];
      return { ...current, course_schedule: schedule };
    });
    setErrors((current) => ({ ...current, course_schedule: '' }));
  }

  function changeCourseTime(day, field, value) {
    setForm((current) => ({
      ...current,
      course_schedule: current.course_schedule.map((slot) => slot.day === day ? { ...slot, [field]: value } : slot),
    }));
    setErrors((current) => ({ ...current, course_schedule: '' }));
  }

  function technologyList() {
    const name = form.technology.trim();
    const error = technologyError(form.technologies, name);
    if (error) {
      setErrors((current) => ({ ...current, technologies: t(error) }));
      return null;
    }
    return [...form.technologies, name];
  }

  function addTechnology() {
    const technologies = technologyList();
    if (technologies) {
      change('technologies', technologies);
      change('technology', '');
    }
  }

  function validationMessage(_, field) {
    if (field === 'cover_image') return t('provider.coverInvalid');
    if (field.startsWith('technologies')) return t('provider.technologyLimit');
    if (field === 'status' && !verified) return t('provider.verificationRequired');
    if (field === 'status' && profile.provider_type === 'course_provider' && !profile.courses_commission_agreed_at) {
      return t('provider.courseAgreementRequired');
    }
    if (field === 'course_fee_amount') return t('provider.courseFeeLocked');
    if (field === 'status' && profile.provider_type === 'internship_provider') return t('provider.courseTypeLocked');
    if (field === 'course_fee_currency') return t('provider.paidCourseCurrency');
    return t('provider.checkFields');
  }

  function scrollToError(element) {
    requestAnimationFrame(() => {
      const invalid = element.querySelector('[aria-invalid="true"], [role="alert"]');
      invalid?.scrollIntoView({ block: 'center' });
    });
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    const formElement = event.currentTarget;
    const problems = {};
    let technologies = form.technologies;
    if (isTypedPost) {
      if (form.technology.trim()) {
        technologies = technologyList();
        if (!technologies) return;
      }
      if (!editing && !form.cover_image) problems.cover_image = errors.cover_image || t('provider.coverRequired');
      if (!editing && !technologies.length) problems.technologies = t('provider.technologyRequired');
    }
    if (!form.title.trim()) problems.title = t('validation.required');
    if (!form.content.trim()) problems.content = t('validation.required');
    if (isTypedPost && !form.target_major_codes.length) problems.target_major_codes = t('provider.targetRequired');
    if (isTypedPost && !form.target_career_path_slugs.length) problems.target_career_path_slugs = t('provider.targetRequired');
    if (isTypedPost && form.required_academic_course_codes.length && (!courseCatalogReady || form.required_academic_course_codes.some((code) => !availableCourseCodes.has(code)))) {
      problems.required_academic_course_codes = courseCatalogReady ? t('academicMatch.invalidCourses') : t('academicMatch.catalogError');
    }
    if (isCoursePost) {
      const fee = Number(form.course_fee_amount);
      const currency = form.course_fee_currency.trim().toUpperCase();
      const publishing = form.status === 'active' && editing?.status !== 'active';
      const priceChanged = fee !== Number(editing?.course_fee_amount) || currency !== editing?.course_fee_currency;
      if (form.course_fee_amount === '' || fee < 0) problems.course_fee_amount = t('provider.feeRequired');
      if (fee > 0 && currency !== 'JOD' && (publishing || priceChanged)) {
        problems.course_fee_currency = t('provider.paidCourseCurrency');
      }
      if (publishing && !profile.courses_commission_agreed_at) problems.status = t('provider.courseAgreementRequired');
      if (form.course_hours !== '' && (!Number.isInteger(Number(form.course_hours)) || Number(form.course_hours) < 1)) problems.course_hours = t('provider.hoursInvalid');
      for (const slot of form.course_schedule) {
        if (!slot.start || !slot.end) problems.course_schedule = t('provider.scheduleTimesRequired');
        else if (slot.end <= slot.start) problems.course_schedule = t('provider.scheduleEndAfterStart');
      }
      if (!verified && form.status === 'active') problems.status = t('provider.verificationRequired');
    }
    if (!isTypedPost && !form.category_id) {
      notify(t('provider.saveError'), 'error');
      return;
    }
    setErrors(problems);
    if (Object.keys(problems).length) {
      scrollToError(formElement);
      return;
    }
    const payload = {
      title: form.title.trim(),
      content: form.content.trim(),
      status: publishStatus,
      location: form.location.trim() || null,
    };
    if (isTypedPost) {
      if (technologies.length || editing?.technologies?.length) payload.technologies = technologies;
      payload.target_major_codes = form.target_major_codes;
      payload.target_career_path_slugs = form.target_career_path_slugs;
      payload.required_academic_course_codes = form.required_academic_course_codes;
      if (profile.provider_type === 'internship_provider') {
        payload.internship_details = form.internship_details.trim() || null;
        payload.internship_duration_weeks = form.internship_duration_weeks === '' ? null : Number(form.internship_duration_weeks);
      } else {
        const courseDetails = ['Course / دورة:'];
        if (form.course_domain) courseDetails.push(`Domain / المجال: ${form.course_domain} / ${displayCourseValue(form.course_domain, 'domains', t)}`);
        if (form.course_hours) courseDetails.push(`Hours / الساعات: ${form.course_hours}`);
        for (const day of weekdays) {
          const slot = form.course_schedule.find((item) => item.day === day);
          if (slot) courseDetails.push(`Schedule / المواعيد: ${day} / ${t(`provider.weekdays.${day}`)} ${slot.start}-${slot.end}`);
        }
        if (form.delivery_mode) courseDetails.push(`Delivery / التقديم: ${form.delivery_mode} / ${t(`provider.deliveryModes.${form.delivery_mode}`)}`);
        if (form.course_level) courseDetails.push(`Level / المستوى: ${form.course_level} / ${displayCourseValue(form.course_level, 'levels', t)}`);
        if (form.course_outcomes) courseDetails.push(`Outcomes / المخرجات: ${form.course_outcomes} / ${displayCourseValue(form.course_outcomes, 'outcomes', t)}`);
        payload.course_details = courseDetails.length > 1 ? courseDetails.join('\n') : 'Course / دورة: لا توجد تفاصيل إضافية / No additional details';
        payload.course_fee_amount = Number(form.course_fee_amount);
        payload.course_fee_currency = form.course_fee_currency.trim().toUpperCase();
      }
    } else {
      payload.category_id = form.category_id ? Number(form.category_id) : null;
      payload.job_type = form.job_type.trim() || 'Full-time';
      payload.salary_min = form.salary_min === '' ? null : Number(form.salary_min);
      payload.salary_max = form.salary_max === '' ? null : Number(form.salary_max);
      payload.experience_level = form.experience_level.trim() || null;
      payload.required_skills = form.required_skills.split(',').map((skill) => skill.trim()).filter(Boolean);
    }
    setBusy(true);
    try {
      const url = editing ? `/company/jobs/${editing.id}` : '/company/jobs';
      if (form.cover_image) {
        await api.post(url, opportunityUpload(payload, form.cover_image, editing));
      } else if (editing) {
        await api.put(url, payload);
      } else {
        await api.post(url, payload);
      }
      notify(t(editing ? 'provider.updated' : 'provider.created'));
      setModalOpen(false);
      refresh();
    } catch (reason) {
      const fields = getValidationErrors(reason, { normalizeField: (field) => field.split('.')[0], messageForField: validationMessage });
      if (fields && Object.keys(fields).length) {
        setErrors(fields);
        scrollToError(formElement);
      } else notify(t('provider.saveError'), 'error');
    } finally { setBusy(false); }
  }

  async function writeDescription() {
    if (!form.title.trim()) { setErrors({ title: t('validation.required') }); return; }
    setWriting(true);
    try {
      const response = await api.post('/company/jobs/ai-description', {
        title: form.title.trim(), category_id: form.category_id ? Number(form.category_id) : undefined,
        job_type: form.job_type, location: form.location.trim() || undefined,
      });
      const draft = getApiData(response);
      setForm((current) => ({ ...current, content: draft.description, required_skills: (draft.required_skills || []).join(', ') }));
      notify(t(draft.source === 'fallback' ? 'companyWorkspace.aiFallback' : 'companyWorkspace.aiWritten'));
    } catch { notify(t('companyWorkspace.aiError'), 'error'); }
    finally { setWriting(false); }
  }

  async function changeStatus(item) {
    if (actionId) return;
    setActionId(item.id);
    try {
      await api.patch(`/company/jobs/${item.id}`, { status: item.status === 'active' ? 'closed' : 'active' });
      notify(t('provider.updated'));
      refresh();
    } catch (reason) {
      const fields = getValidationErrors(reason, { messageForField: validationMessage });
      notify(fields?.status || fields?.course_fee_amount || fields?.course_fee_currency || t('provider.saveError'), 'error');
    } finally { setActionId(null); }
  }

  async function remove(item) {
    if (!await confirm(t('provider.deleteConfirm', { title: item.title }))) return;
    setActionId(item.id);
    try {
      const response = await api.delete(`/company/jobs/${item.id}`);
      notify(t(getApiData(response).closed ? 'provider.closedInstead' : 'provider.deleted'));
      refresh();
    } catch { notify(t('provider.saveError'), 'error'); }
    finally { setActionId(null); }
  }

  function renderDetails(item) {
    return <div className="grid min-w-0 grid-cols-1 items-start gap-6 [overflow-wrap:anywhere] lg:grid-cols-[16rem_minmax(0,1fr)]">
      <div className="min-w-0 space-y-3">
        <ProviderReviews item={item} />
        <OpportunityMedia item={item} />
      </div>
      <dl className="grid min-w-0 gap-4 text-sm sm:grid-cols-2">
        <div className="min-w-0 sm:col-span-2">
          <dt className="text-sm font-medium text-[#1C221E]/70">{t('admin.jobDetails.description')}</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words text-[#1C221E]"><bdi dir="auto">{item.description || t('admin.jobDetails.notProvided')}</bdi></dd>
        </div>
        <div className="min-w-0">
          <dt className="text-sm font-medium text-[#1C221E]/70">{t('admin.catalog.jobs.columns.company')}</dt>
          <dd className="mt-1 break-words font-medium text-[#2B362E]"><bdi dir="auto">{profile?.company_name || t('admin.catalog.jobs.companyUnknown')}</bdi><span className="mt-1 block text-xs text-[#1C221E]/65">{providerLabel(item.provider_type)}</span></dd>
        </div>
        <div className="min-w-0">
          <dt className="text-sm font-medium text-[#1C221E]/70">{t('admin.jobDetails.specialization')}</dt>
          <dd className="mt-1 break-words text-[#1C221E]"><bdi dir="auto">
            {item.target_major_codes?.length
              ? item.target_major_codes.map((code) => targetName(majors.find((entry) => entry.code === code), code)).join(' · ')
              : localizedSpecialization(item.category, t) || t('admin.catalog.jobs.categoryUnknown')}
          </bdi></dd>
        </div>
        <div className="min-w-0">
          <dt className="text-sm font-medium text-[#1C221E]/70">{t('admin.jobDetails.location')}</dt>
          <dd className="mt-1 break-words text-[#1C221E]"><bdi dir="auto">{displayCompanyLocation(item.location, t) || t('admin.catalog.jobs.locationUnknown')}</bdi></dd>
        </div>
        <div className="min-w-0">
          <dt className="text-sm font-medium text-[#1C221E]/70">{t('provider.workSchedule')}</dt>
          <dd className="mt-1 break-words text-[#1C221E]"><bdi dir="auto">{workSchedule(item.job_type)}</bdi></dd>
        </div>
        {item.required_skills?.length > 0 && <div className="min-w-0">
          <dt className="text-sm font-medium text-[#1C221E]/70">{t('companyWorkspace.requirements')}</dt>
          <dd className="mt-1 break-words text-[#1C221E]"><bdi dir="auto">{item.required_skills.join(' · ')}</bdi></dd>
        </div>}
        {item.target_career_path_slugs?.length > 0 && <div className="min-w-0">
          <dt className="text-sm font-medium text-[#1C221E]/70">{t('provider.paths')}</dt>
          <dd className="mt-1 break-words text-[#1C221E]"><bdi dir="auto">{item.target_career_path_slugs.map((slug) => targetName(paths.find((entry) => entry.slug === slug), slug)).join(' · ')}</bdi></dd>
        </div>}
        <CourseCardDetails details={item.course_details} t={t} />
        {item.internship_details && <div className="min-w-0">
          <dt className="text-sm font-medium text-[#1C221E]/70">{t('provider.internshipDetails')}</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words text-[#1C221E]"><bdi dir="auto">{item.internship_details}</bdi></dd>
        </div>}
        {item.course_fee_amount != null && <div className="min-w-0">
          <dt className="text-sm font-medium text-[#1C221E]/70">{t('provider.feeAmount')}</dt>
          <dd className="mt-1 text-[#1C221E]">{Number(item.course_fee_amount) === 0 ? t('provider.free') : <bdi dir="ltr" className="tabular-nums">{t('provider.fee', { amount: displayNumber(item.course_fee_amount, i18n.language, 2), currency: item.course_fee_currency })}</bdi>}</dd>
        </div>}
        {item.internship_duration_weeks && <div className="min-w-0">
          <dt className="text-sm font-medium text-[#1C221E]/70">{t('provider.durationWeeks')}</dt>
          <dd className="mt-1 text-[#1C221E]"><bdi dir="ltr" className="tabular-nums">{number.format(item.internship_duration_weeks)}</bdi> {t('provider.weeksUnit')}</dd>
        </div>}
      </dl>
    </div>;
  }

  return <section className="min-w-0 space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-4"><IconBadge icon={BriefcaseBusiness} large /><div><h1 className="section-title">{t('provider.opportunitiesTitle')}</h1><p className="mt-1 text-sm text-[#1C221E]/70">{t('provider.opportunitiesIntro')}</p></div></div><Button onClick={() => open()} disabled={loading || !profile}><Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('provider.create')}</Button></header>
    {profile && <div className="surface-card flex flex-wrap items-center justify-between gap-3 py-3"><div className="space-y-1 text-sm"><p>{t('provider.currentType')}: <strong>{profile.provider_type ? providerLabel(profile.provider_type) : t('provider.selectType')}</strong></p>{profile.provider_type === 'course_provider' && <p className="text-[#1C221E]/75">{t('provider.courseShareHint')} <bdi dir="ltr">{displayNumber(20, i18n.language)}%</bdi></p>}{profile.provider_type === 'internship_provider' && <p className="text-[#1C221E]/75">{t('provider.trainingFree')}</p>}</div><Link className="button-secondary" to="/company/profile">{t('provider.changeType')}</Link></div>}
    {profile && <FeaturedCreditPack compact credits={featuredCredits}>
      <Button className="w-full sm:w-auto" onClick={openBilling}>
        <FeaturedPackLabel credits={featuredCredits} />
      </Button>
      {creditsLoadError && <p className="text-sm text-[#B91C1C]" role="alert">{t('provider.featureBalanceError')}</p>}
      {promotionMessage && <p role={promotionError ? 'alert' : 'status'} className={`text-sm leading-relaxed ${promotionError ? 'text-[#B91C1C]' : 'text-[#2B362E]'}`}>{promotionMessage}</p>}
    </FeaturedCreditPack>}
    {!verified && profile && <p className="surface-card text-sm text-[#8E6B4D]" role="status">{t('provider.draftOnly')}</p>}
    {loading ? <div className="grid gap-6 md:grid-cols-2" aria-busy="true" aria-label={t('common.loading')}><div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" /><div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" /></div>
      : loadError ? <div className="surface-card space-y-4"><p role="alert">{t('provider.loadError')}</p><Button onClick={refresh}>{t('seeker.retry')}</Button></div>
        : items.length ? <>
          <div className="hidden overflow-x-auto rounded-xl border border-[#E5E2D9] bg-white shadow-sm md:block">
            <table className="w-full min-w-[680px] table-fixed text-start text-sm">
              <colgroup>
                <col />
                <col className="w-44" />
                <col className="w-24" />
                <col className="w-28" />
                <col className="w-16" />
              </colgroup>
              <thead className="bg-[#FAF9F5] text-xs text-[#2B362E]"><tr>
                <th scope="col" className="px-4 py-3 text-start">{t('provider.title')}</th>
                <th scope="col" className="px-2 py-3 text-start">{t('common.status')}</th>
                <th scope="col" className="px-2 py-3 text-center">{t('admin.jobDetails.applicantsCount')}</th>
                <th scope="col" className="px-2 py-3 text-center">{t('admin.jobDetails.posted')}</th>
                <th scope="col" className="px-2 py-3 text-center">{t('common.actions')}</th>
              </tr></thead>
              <tbody className="divide-y divide-[#E5E2D9]">
                {items.map((item) => <Fragment key={item.id}>
                  <tr className="align-middle hover:bg-[#FAF9F5]/60">
                    <td className="p-4">
                      <button type="button" aria-expanded={expandedIds.includes(item.id)} onClick={() => toggleDetails(item.id)}
                        className="group flex min-h-10 w-full items-center gap-2 rounded-lg text-start font-semibold text-[#2B362E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]">
                        <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-aria-expanded:rotate-180" strokeWidth={1.75} aria-hidden="true" />
                        <OpportunityThumbnail key={item.cover_image_url} src={item.cover_image_url} />
                        <span className="min-w-0 [overflow-wrap:anywhere] group-hover:underline">
                          <bdi dir="auto">{item.title}</bdi>
                          <span className="sr-only"> — {t('admin.jobDetails.viewDetails')}</span>
                        </span>
                      </button>
                    </td>
                    <td className="px-2 py-3"><OpportunityStatus item={item} draft={isDraft(item)} /></td>
                    <td className="px-2 py-3 text-center [overflow-wrap:anywhere] tabular-nums"><bdi dir="ltr">{number.format(item.applicants_count ?? 0)}</bdi></td>
                    <td className="px-2 py-3 text-center text-xs leading-6 tabular-nums"><bdi dir="ltr">{recordDate(item.created_at)}</bdi></td>
                    <td className="px-2 py-3">
                      <button type="button" ref={openActionId === item.id ? actionButtonRef : null}
                        onClick={() => setOpenActionId((current) => current === item.id ? null : item.id)}
                        aria-label={t('common.actions')} aria-haspopup="true" aria-expanded={openActionId === item.id}
                        className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E2D9] text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]">
                        <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                      {openActionId === item.id && <div ref={actionMenuRef} role="group" aria-label={t('common.actions')} style={{ visibility: 'hidden' }}
                        className="fixed z-50 m-0 flex w-48 max-h-[calc(100dvh-1rem)] flex-col gap-1 overflow-y-auto rounded-lg border border-[#E5E2D9] bg-white p-2 shadow-sm">
                        {item.status === 'active' && !item.is_featured && <Button variant="secondary" onClick={() => { setOpenActionId(null); featureOpportunity(item); }} loading={actionId === item.id} disabled={Boolean(actionId) || loading || loadError || !verified}>{t('provider.featureAction')}</Button>}
                        <Button variant="secondary" onClick={() => { setOpenActionId(null); open(item); }}>{t('common.edit')}</Button>
                        <Button variant="secondary" onClick={() => { setOpenActionId(null); changeStatus(item); }} loading={actionId === item.id} disabled={!verified && item.status !== 'active'}>{t(item.status === 'active' ? 'provider.close' : 'provider.publish')}</Button>
                        <Button variant="secondary" onClick={() => { setOpenActionId(null); remove(item); }} disabled={actionId === item.id}>{t('common.delete')}</Button>
                        {!verified && item.status === 'closed' && <p className="max-w-40 text-xs text-[#1C221E]/70">{t('provider.publishRequiresVerification')}</p>}
                      </div>}
                    </td>
                  </tr>
                  {expandedIds.includes(item.id) && <tr className="bg-[#FAF9F5]/70">
                    <td colSpan={5} className="p-6">{renderDetails(item)}</td>
                  </tr>}
                </Fragment>)}
              </tbody>
            </table>
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-6 md:hidden">
            {items.map((item) => <article key={item.id} className="surface-card min-w-0">
              <header className="space-y-3 border-b border-[#E5E2D9] pb-4">
                <div className="flex items-center gap-3">
                  <OpportunityThumbnail key={item.cover_image_url} src={item.cover_image_url} />
                  <h2 className="min-w-0 [overflow-wrap:anywhere] text-lg font-semibold text-[#2B362E]"><bdi dir="auto">{item.title}</bdi></h2>
                </div>
                <OpportunityStatus item={item} draft={isDraft(item)} />
                <p className="text-xs text-[#1C221E]/65">{t('admin.jobDetails.applicantsCount')}: <bdi dir="ltr">{number.format(item.applicants_count ?? 0)}</bdi> · <bdi dir="ltr">{recordDate(item.created_at)}</bdi></p>
              </header>
              <details className="py-3">
                <summary className="min-h-10 cursor-pointer rounded-lg py-2 hover:underline focus-visible:ring-2 focus-visible:ring-[#A37E5E] text-sm font-medium text-[#8E6B4D]">{t('admin.jobDetails.viewDetails')}</summary>
                {renderDetails(item)}
              </details>
              <footer className="border-t border-[#E5E2D9] pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  {item.status === 'active' && !item.is_featured && <Button variant="secondary" onClick={() => featureOpportunity(item)} loading={actionId === item.id} disabled={Boolean(actionId) || loading || loadError || !verified}>{t('provider.featureAction')}</Button>}
                  <Button variant="secondary" onClick={() => open(item)}>{t('common.edit')}</Button>
                  <Button variant="secondary" onClick={() => changeStatus(item)} loading={actionId === item.id} disabled={!verified && item.status !== 'active'}>{t(item.status === 'active' ? 'provider.close' : 'provider.publish')}</Button>
                  <Button variant="secondary" onClick={() => remove(item)} disabled={actionId === item.id}>{t('common.delete')}</Button>
                </div>
                {!verified && item.status === 'closed' && <p className="mt-4 max-w-prose text-xs text-[#1C221E]/70">{t('provider.publishRequiresVerification')}</p>}
              </footer>
            </article>)}
          </div>
          <PaginationBar page={page} lastPage={pagination.last_page} onChange={setPage} />
        </>
          : <div className="surface-card flex flex-col items-center gap-4 text-center"><BriefcaseBusiness className="h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h2 className="text-lg font-semibold">{t('provider.emptyTitle')}</h2><p className="text-sm">{t('provider.emptyBody')}</p><Button onClick={() => open()}>{t('provider.create')}</Button></div>}
    {modalOpen && <ModalShell className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C221E]/50 p-3 sm:p-4" canClose={!busy} onClose={() => setModalOpen(false)}><form className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#E5E2D9] bg-white shadow-sm" onSubmit={save} noValidate><div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#E5E2D9] bg-white px-4 py-3 sm:px-6"><div><h2 className="text-lg font-semibold text-[#2B362E]">{t(editing ? 'provider.edit' : 'provider.create')}</h2><p className="text-sm text-[#1C221E]/70">{providerLabel(editing ? editing.provider_type : profile.provider_type)}</p></div><button type="button" className="button-secondary h-10 w-10 px-0" onClick={() => setModalOpen(false)} disabled={busy} aria-label={t('common.close')}><X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /></button></div><div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
      <section className="space-y-3"><h3 className="text-sm font-semibold text-[#2B362E]">{t('provider.basicDetails')}</h3><div className="grid gap-3 sm:grid-cols-2"><FormField label={t('provider.title')} value={form.title} onChange={(event) => change('title', event.target.value)} error={errors.title} required /><FormField label={t('provider.location')} value={form.location} onChange={(event) => change('location', event.target.value)} error={errors.location} /></div>
      <FormField as="textarea" inputClassName="h-20 min-h-20 resize-y py-2" label={t(profile.provider_type === 'course_provider' && isTypedPost ? 'provider.courseDescription' : 'provider.description')} value={form.content} onChange={(event) => change('content', event.target.value)} error={errors.content} required /></section>
      {isTypedPost && <OpportunityFields form={form} change={change} editing={editing} course={isCoursePost}
        errors={errors} setErrors={setErrors} busy={busy} addTechnology={addTechnology} />}
      {isTypedPost ? <><section className="space-y-3 border-t border-[#E5E2D9] pt-4"><h3 className="text-sm font-semibold text-[#2B362E]">{t('provider.audienceDetails')}</h3><TargetChoices title={t('academicMatch.targetMajors')} options={majors} field="target_major_codes" valueKey="code" selected={form.target_major_codes} onToggle={toggleTarget} name={name} error={errors.target_major_codes} /><TargetChoices title={t('academicMatch.path')} options={paths} field="target_career_path_slugs" valueKey="slug" selected={form.target_career_path_slugs} onToggle={toggleTarget} name={name} error={errors.target_career_path_slugs} /></section>
        <section className="space-y-3 border-t border-[#E5E2D9] pt-4"><h3 className="text-sm font-semibold text-[#2B362E]">{t('academicMatch.requiredCourses')}</h3><p className="text-xs text-[#1C221E]/70">{t('academicMatch.providerHint')}</p>
          {form.target_major_codes.length > 0 && <FormField label={t('common.search')} value={courseSearch} onChange={(event) => { setCourseSearch(event.target.value); setCoursePage(1); }} />}
          {courseCatalogError && <p role="alert" className="text-xs text-[#B91C1C]">{t('academicMatch.catalogError')}</p>}
          {!form.target_major_codes.length ? <p className="rounded-lg border border-[#E5E2D9] p-4 text-sm text-[#1C221E]/70">{t('academicMatch.selectMajorFirst')}</p> : <>
            <p className="text-xs text-[#1C221E]/70" aria-live="polite">{t('academicMatch.courseCounts', { matching: number.format(matchingCourses.length), selected: number.format(form.required_academic_course_codes.length) })}</p>
            {!courseCatalogReady && !courseCatalogError && <p className="text-sm text-[#1C221E]/70">{t('common.loading')}</p>}
            {courseCatalogReady && <div className="rounded-lg border border-[#E5E2D9] p-3 sm:p-4">
              <div className="grid gap-2 sm:grid-cols-2">{pageCourses.map((course) => <label key={course.code} className="flex min-w-0 cursor-pointer items-start gap-2 text-sm"><input type="checkbox" className="mt-1 shrink-0 accent-[#2B362E]" checked={form.required_academic_course_codes.includes(course.code)} onChange={() => toggleTarget('required_academic_course_codes', course.code)} /><span className="min-w-0 break-words"><bdi dir="ltr">{course.code}</bdi> — <span><bdi dir="auto">{name(course)}</bdi></span></span></label>)}</div>
              {matchingCourses.length === 0 && <p className="text-sm text-[#1C221E]/70">{t('academicMatch.noMatchingCourses')}</p>}
              <PaginationBar page={coursePage} lastPage={courseLastPage} onChange={setCoursePage} label={t('academicMatch.requiredCourses')} />
            </div>}
          </>}
          {errors.required_academic_course_codes && <p role="alert" className="text-xs text-[#B91C1C]">{errors.required_academic_course_codes}</p>}
        </section>
        {profile.provider_type === 'internship_provider' ? <section className="space-y-3 border-t border-[#E5E2D9] pt-4"><h3 className="text-sm font-semibold text-[#2B362E]">{t('provider.internshipDetails')}</h3><div className="grid gap-3 sm:grid-cols-2"><FormField as="textarea" inputClassName="h-20 min-h-20 resize-y py-2" label={t('provider.internshipDetails')} value={form.internship_details} onChange={(event) => change('internship_details', event.target.value)} error={errors.internship_details} /><FormField type="number" dir="ltr" min="1" step="1" label={t('provider.durationWeeks')} value={form.internship_duration_weeks} onChange={(event) => change('internship_duration_weeks', event.target.value)} error={errors.internship_duration_weeks} /></div></section>
          : <section className="space-y-3 border-t border-[#E5E2D9] pt-4"><h3 className="text-sm font-semibold text-[#2B362E]">{t('provider.courseDetails')}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField type="number" dir="ltr" min="1" step="1" label={t('provider.courseHours')} value={form.course_hours} onChange={(event) => change('course_hours', event.target.value)} error={errors.course_hours} />
              <FormField as="select" label={t('provider.deliveryMode')} value={form.delivery_mode} onChange={(event) => change('delivery_mode', event.target.value)}><option value="">{t('provider.selectOption')}</option>{deliveryModes.map((mode) => <option key={mode} value={mode}>{t(`provider.deliveryModes.${mode}`)}</option>)}</FormField>
              <FormField as="select" label={t('provider.courseLevel')} value={form.course_level} onChange={(event) => change('course_level', event.target.value)}><option value="">{t('provider.selectOption')}</option>{courseLevels.map((level) => <option key={level} value={level}>{displayCourseValue(level, 'levels', t)}</option>)}</FormField>
              <FormField as="select" label={t('provider.courseOutcomes')} value={form.course_outcomes} onChange={(event) => change('course_outcomes', event.target.value)}><option value="">{t('provider.selectOption')}</option>{courseOutcomes.map((outcome) => <option key={outcome} value={outcome}>{displayCourseValue(outcome, 'outcomes', t)}</option>)}</FormField>
            </div>
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-[#2B362E]">{t('provider.courseSchedule')}</legend>
              <p className="text-sm text-[#1C221E]/70">{t('provider.courseScheduleHint')}</p>
              <p className="text-xs text-[#1C221E]/70">{t('provider.midnightHint')} <bdi dir="ltr">{displayDigits('12:00 AM', i18n.language)}</bdi> · {t('provider.noonHint')} <bdi dir="ltr">{displayDigits('12:00 PM', i18n.language)}</bdi></p>
              {weekdays.map((day) => {
                const slot = form.course_schedule.find((item) => item.day === day);
                return <div key={day} className="rounded-lg border border-[#E5E2D9] bg-white p-3">
                  <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-[#1C221E]">
                    <input type="checkbox" checked={Boolean(slot)} onChange={() => toggleCourseDay(day)} className="h-4 w-4 accent-[#2B362E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" />
                    {t(`provider.weekdays.${day}`)}
                  </label>
                  {slot && <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <FormField type="time" lang={i18n.language} dir="ltr" label={t('provider.startTime')} value={slot.start} onChange={(event) => changeCourseTime(day, 'start', event.target.value)} error={errors.course_schedule && !slot.start ? errors.course_schedule : ''} />
                    <FormField type="time" lang={i18n.language} dir="ltr" label={t('provider.endTime')} value={slot.end} onChange={(event) => changeCourseTime(day, 'end', event.target.value)} error={errors.course_schedule && (!slot.end || slot.end <= slot.start) ? errors.course_schedule : ''} />
                  </div>}
                </div>;
              })}
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2"><FormField type="number" dir="ltr" min="0" step="0.01" label={t('provider.feeAmount')} value={form.course_fee_amount} onChange={(event) => change('course_fee_amount', event.target.value)} error={errors.course_fee_amount} required /><FormField dir="ltr" label={t('provider.currency')} maxLength={3} value={form.course_fee_currency} onChange={(event) => change('course_fee_currency', event.target.value.toUpperCase())} error={errors.course_fee_currency} required /></div>
            <p className="text-xs text-[#1C221E]/70">{t('provider.lowCostHintGeneral')}</p>
            <p className="text-xs text-[#1C221E]/70">{t('provider.courseShareHint')} <bdi dir="ltr">{displayNumber(20, i18n.language)}%</bdi></p>
          </section>}</>
        : <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><FormField label={t('companyWorkspace.jobType')} value={form.job_type} onChange={(event) => change('job_type', event.target.value)} /><FormField label={t('companyWorkspace.experienceLevel')} value={form.experience_level} onChange={(event) => change('experience_level', event.target.value)} /><FormField type="number" dir="ltr" min="0" label={t('companyWorkspace.salaryMin')} value={form.salary_min} onChange={(event) => change('salary_min', event.target.value)} /><FormField type="number" dir="ltr" min="0" label={t('companyWorkspace.salaryMax')} value={form.salary_max} onChange={(event) => change('salary_max', event.target.value)} /></div><FormField label={t('companyWorkspace.requirements')} value={form.required_skills} onChange={(event) => change('required_skills', event.target.value)} placeholder={t('companyWorkspace.skillsHint')} /><Button variant="secondary" onClick={writeDescription} loading={writing} disabled={busy}>{t('companyWorkspace.writeAi')}</Button></div>}
      <section className="space-y-3 border-t border-[#E5E2D9] pt-4"><h3 className="text-sm font-semibold text-[#2B362E]">{t('provider.publishingDetails')}</h3><FormField as="select" label={t('common.status')} value={publishStatus} onChange={(event) => change('status', event.target.value)} error={errors.status || (!verified && form.status === 'active' ? t('provider.verificationRequired') : '')} disabled={!canChooseStatus}><option value="active">{t('companyWorkspace.status.active')}</option><option value="closed">{!verified && isTypedPost ? t('provider.draft') : t('companyWorkspace.status.closed')}</option></FormField></section>
      </div><div className="flex shrink-0 flex-wrap gap-3 border-t border-[#E5E2D9] bg-white px-4 py-3 sm:px-6"><Button type="submit" loading={busy}>{t('common.save')}</Button><Button variant="secondary" onClick={() => setModalOpen(false)} disabled={busy}>{t('common.cancel')}</Button></div>
    </form></ModalShell>}
  </section>;
}

function ProviderReviews({ item }) {
  const { t } = useTranslation();
  if (item.provider_type !== 'course_provider') return null;

  return <Link className="inline-flex min-h-10 flex-wrap items-center gap-2 text-sm hover:underline focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to={`/company/jobs/${item.id}/reviews`}>
    <CourseRating course={item} />
    <span>{t('reviews.view')}</span>
  </Link>;
}

function TargetChoices({ title, options, field, valueKey, selected, onToggle, name, error }) {
  return <fieldset className="space-y-2"><legend className="text-sm font-medium text-[#2B362E]">{title}</legend><div className="grid gap-2 sm:grid-cols-2">{options.map((item) => <label key={item[valueKey]} className={`flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-[#A37E5E] ${selected.includes(item[valueKey]) ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#2B362E]' : 'border-[#E5E2D9] bg-white text-[#1C221E] hover:border-[#A37E5E]'}`}><input type="checkbox" checked={selected.includes(item[valueKey])} readOnly={field === 'target_major_codes'} onChange={field === 'target_major_codes' ? undefined : () => onToggle(field, item[valueKey])} onClick={field === 'target_major_codes' ? () => onToggle(field, item[valueKey]) : undefined} className="h-4 w-4 shrink-0 accent-[#2B362E]" /><span><bdi dir="auto">{name(item)}</bdi></span></label>)}</div>{error && <p className="text-xs text-[#B91C1C]" role="alert">{error}</p>}</fieldset>;
}

function CourseCardDetails({ details, t }) {
  const { i18n } = useTranslation();
  if (!details) return null;
  const course = readCourseDetails(details);
  if (course.oldDetails) return <div className="min-w-0 sm:col-span-2"><dt className="font-medium text-[#1C221E]/70">{t('provider.courseDetails')}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-[#1C221E]"><bdi dir="auto">{course.oldDetails}</bdi></dd></div>;

  return <>
    {course.course_domain && <div className="min-w-0"><dt className="font-medium text-[#1C221E]/70">{t('provider.courseDomain')}</dt><dd className="mt-1 break-words text-[#1C221E]"><bdi dir="auto">{displayCourseValue(course.course_domain, 'domains', t)}</bdi></dd></div>}
    {course.course_hours && <div className="min-w-0"><dt className="font-medium text-[#1C221E]/70">{t('provider.courseHours')}</dt><dd className="mt-1 text-[#1C221E]"><bdi dir="ltr" className="tabular-nums">{displayDigits(course.course_hours, i18n.language)}</bdi></dd></div>}
    {course.course_schedule.length > 0 && <div className="min-w-0"><dt className="font-medium text-[#1C221E]/70">{t('provider.courseSchedule')}</dt><dd className="mt-1 text-[#1C221E]"><ul className="space-y-1">{course.course_schedule.map((slot) => <li key={slot.day}>{t(`provider.weekdays.${slot.day}`)}: <bdi dir="ltr" className="tabular-nums">{displayDigits(slot.start, i18n.language)}–{displayDigits(slot.end, i18n.language)}</bdi></li>)}</ul></dd></div>}
    {course.delivery_mode && <div className="min-w-0"><dt className="font-medium text-[#1C221E]/70">{t('provider.deliveryMode')}</dt><dd className="mt-1 text-[#1C221E]">{t(`provider.deliveryModes.${course.delivery_mode}`, { defaultValue: t('provider.unknownTarget') })}</dd></div>}
    {course.course_level && <div className="min-w-0"><dt className="font-medium text-[#1C221E]/70">{t('provider.courseLevel')}</dt><dd className="mt-1 text-[#1C221E]">{displayCourseValue(course.course_level, 'levels', t)}</dd></div>}
    {course.course_outcomes && <div className="min-w-0"><dt className="font-medium text-[#1C221E]/70">{t('provider.outcomesLabel')}</dt><dd className="mt-1 text-[#1C221E]">{displayCourseValue(course.course_outcomes, 'outcomes', t)}</dd></div>}
  </>;
}
