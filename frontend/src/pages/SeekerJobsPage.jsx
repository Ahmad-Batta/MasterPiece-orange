import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { BriefcaseBusiness } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import FormField from '../components/FormField';
import PaginationBar from '../components/PaginationBar';
import OpportunityCardInfo from '../components/OpportunityCardInfo';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { useAuth } from '../context/AuthContext';
import OpportunityApplyButton from './OpportunityApplyButton';
import useAcademicMatches from '../utils/useAcademicMatches';
import useSavedOpportunities from '../utils/useSavedOpportunities';
import BookmarkButton from '../components/BookmarkButton';

export default function SeekerJobsPage({ providerType = '', explore = false }) {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const listRef = useRef(null);
  const { role } = useAuth();
  const queryType = searchParams.get('type');
  const type = providerType || (queryType === 'internship' ? 'internship_provider' : queryType === 'course' ? 'course_provider' : '');
  const major = searchParams.get('major') || '';
  const path = searchParams.get('career_path') || '';
  const search = searchParams.get('search') || '';
  const [majors, setMajors] = useState([]);
  const [paths, setPaths] = useState([]);
  const [catalogError, setCatalogError] = useState(false);
  const [completedCredits, setCompletedCredits] = useState(null);
  const [selectedPathId, setSelectedPathId] = useState(null);
  const [academicLoading, setAcademicLoading] = useState(role === 'seeker');
  const [academicError, setAcademicError] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState(search.trim());
  const requestedPage = Number(searchParams.get('page'));
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const personalized = role === 'seeker' && !explore;
  const selectedPath = paths.find((item) => String(item.id) === String(selectedPathId));
  const activePath = personalized ? selectedPath?.slug : path;
  const previousPathId = useRef(undefined);

  useEffect(() => {
    if (!personalized || academicLoading || academicError) return;
    if (previousPathId.current !== undefined && previousPathId.current !== selectedPathId) setPage(1);
    previousPathId.current = selectedPathId;
  }, [personalized, academicLoading, academicError, selectedPathId]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  function setPage(nextPage) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('page', String(nextPage));
      return next;
    });
  }

  function changePage(nextPage) {
    setPage(nextPage);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    listRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function changeType(nextType) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('page', '1');
      if (nextType === 'internship_provider') next.set('type', 'internship');
      else if (nextType === 'course_provider') next.set('type', 'course');
      else next.delete('type');
      return next;
    });
  }

  function changeFilter(key, value) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('page', '1');
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
  }

  useEffect(() => {
    if (role !== 'seeker') return undefined;
    const controller = new AbortController();
    setAcademicLoading(true);
    setAcademicError(false);
    api.get('/seeker/academic-profile', { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const academic = getApiData(response);
        setCompletedCredits(Number(academic.completed_credit_hours || 0));
        setSelectedPathId(academic.target_career_path_id);
      })
      .catch(() => { if (!controller.signal.aborted) setAcademicError(true); })
      .finally(() => { if (!controller.signal.aborted) setAcademicLoading(false); });
    return () => controller.abort();
  }, [role, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([api.get('/majors', { signal: controller.signal }), api.get('/career-paths', { signal: controller.signal })])
      .then(([majorResponse, pathResponse]) => {
        if (controller.signal.aborted) return;
        setMajors(getApiItems(getApiData(majorResponse)));
        setPaths(getApiItems(getApiData(pathResponse)));
        setCatalogError(false);
      }).catch(() => { if (!controller.signal.aborted) setCatalogError(true); });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (personalized && (academicLoading || academicError || catalogError || (selectedPathId && !selectedPath))) {
      setResult(null);
      if (!academicLoading) setLoading(false);
      return undefined;
    }
    if (personalized && !selectedPathId) {
      setResult(null);
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    setResult(null);
    api.get('/opportunities', { signal: controller.signal, params: {
      provider_type: providerType || type || undefined, major: major || undefined, career_path: activePath || undefined,
      search: debouncedSearch || undefined, page, per_page: 4,
    } }).then((response) => {
      if (controller.signal.aborted) return;
      const data = getApiData(response);
      setResult(data);
      if (page > (data.pagination?.last_page || 1)) setPage(data.pagination?.last_page || 1);
    }).catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [providerType, type, major, activePath, debouncedSearch, page, attempt, personalized, academicLoading, academicError, catalogError, selectedPathId, selectedPath]);

  const name = (item) => i18n.language === 'ar' ? item.name_ar : item.name_en;
  const items = getApiItems(result);
  const academicMatches = useAcademicMatches(items, role === 'seeker');
  const bookmarks = useSavedOpportunities(items, role === 'seeker');
  const detailsBase = location.pathname.startsWith('/seeker/') ? '/seeker/opportunities' : '/opportunities';
  const hasFilters = Boolean(major || (!personalized && path) || search || (!providerType && type));
  let titleKey = 'opportunities.title';
  let introKey = 'opportunities.intro';
  let countKey = 'opportunityResults.all';
  let emptyKey = 'opportunities.emptyTitle';
  if (type === 'internship_provider') {
    titleKey = 'opportunities.trainingsTitle';
    introKey = 'opportunities.trainingsIntro';
    countKey = 'opportunityResults.training';
    emptyKey = 'opportunities.trainingsEmpty';
  } else if (type === 'course_provider') {
    titleKey = 'opportunities.coursesTitle';
    introKey = 'opportunities.coursesIntro';
    countKey = 'opportunityResults.course';
    emptyKey = 'opportunities.coursesEmpty';
  }
  if (explore) {
    titleKey = 'opportunities.exploreTitle';
    introKey = 'opportunities.exploreIntro';
  }

  function clearFilters() {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('page', '1');
      next.delete('major');
      if (!personalized) next.delete('career_path');
      next.delete('search');
      if (!providerType) next.delete('type');
      return next;
    });
  }

  const inDashboard = location.pathname.startsWith('/seeker/');
  const resultCount = result?.pagination?.total ?? items.length;

  return <div id={inDashboard ? undefined : 'main-content'} className={`${inDashboard ? '' : 'mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8'} space-y-6`}>
    <header className="border-b border-[#E5E2D9] pb-4"><h1 className="section-title">{t(titleKey)}</h1><p className="mt-1 max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t(introKey)}</p></header>
    {personalized && !academicLoading && !academicError && selectedPath && <p className="text-sm text-[#2B362E]">{t('opportunities.currentPath', { path: name(selectedPath) })}</p>}
    {personalized && !academicLoading && !academicError && !selectedPathId ? <div className="surface-card space-y-4"><p>{t('opportunities.choosePath')}</p><div className="flex flex-wrap gap-3"><Link className="button-primary" to="/seeker/courses">{t('opportunities.selectPath')}</Link><Link className="button-secondary" to="/seeker/explore">{t('seeker.navigation.explore')}</Link></div></div> : <>
    <div className="surface-card flex flex-wrap items-end gap-4">
      {!providerType && <FormField className="min-w-40 flex-1" as="select" label={t('opportunities.type')} value={type} onChange={(event) => changeType(event.target.value)}><option value="">{t('opportunities.allTypes')}</option><option value="internship_provider">{t('provider.internship')}</option><option value="course_provider">{t('provider.course')}</option></FormField>}
      <FormField className="min-w-56 flex-[1.5]" label={t('common.search')} value={search} maxLength={100} onChange={(event) => changeFilter('search', event.target.value)} placeholder={t('opportunities.searchPlaceholder')} />
      <FormField className="min-w-40 flex-1" as="select" label={t('academicMatch.targetMajors')} value={major} onChange={(event) => changeFilter('major', event.target.value)} disabled={catalogError}><option value="">{t('opportunities.allMajors')}</option>{majors.map((item) => <option key={item.code} value={item.code}>{name(item)}</option>)}</FormField>
      {!personalized && <FormField className="min-w-40 flex-1" as="select" label={t('opportunities.path')} value={path} onChange={(event) => changeFilter('career_path', event.target.value)} disabled={catalogError}><option value="">{t('opportunities.allPaths')}</option>{paths.map((item) => <option key={item.slug} value={item.slug}>{name(item)}</option>)}</FormField>}
      <Button variant="secondary" onClick={clearFilters} disabled={!hasFilters}>{t('opportunities.clear')}</Button>
      {catalogError && <p className="w-full text-sm text-[#B91C1C]" role="alert">{t('opportunities.catalogError')} <button type="button" className="underline focus-visible:ring-2 focus-visible:ring-[#A37E5E]" onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</button></p>}
    </div>
    <div ref={listRef} className="scroll-mt-20 space-y-4">
    {loading || (personalized && academicLoading) ? <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label={t('common.loading')}><div className="surface-card state-skeleton h-48" /><div className="surface-card state-skeleton h-48" /><div className="surface-card state-skeleton h-48" /></div>
      : error || (personalized && (academicError || catalogError || !selectedPath)) ? <div className="surface-card space-y-4"><p role="alert">{t('opportunities.loadError')}</p><Button onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</Button></div>
        : <>
          <p className="text-sm font-medium tabular-nums text-[#2B362E]">{t(countKey, { count: resultCount, formattedCount: new Intl.NumberFormat(i18n.language).format(resultCount) })}</p>
          {items.length ? <><div className="grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              return <article key={item.id} className="surface-card flex h-full flex-col gap-4">
                {role === 'seeker' && <div className="flex justify-end"><BookmarkButton id={item.id} saved={bookmarks.savedIds.includes(item.id)} disabled={!bookmarks.ready} pending={bookmarks.pending.includes(item.id)} onToggle={bookmarks.toggle} /></div>}
                <OpportunityCardInfo item={item} academicMatch={academicMatches[item.id]} compact showAction={false} />
                {item.description && <p className="line-clamp-3 text-sm leading-relaxed text-[#1C221E]/75" dir="auto">{item.description}</p>}
                <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-[#E5E2D9] pt-4">
                  <Link to={`${detailsBase}/${item.id}?return=${encodeURIComponent(location.pathname + location.search)}`} state={{ opportunity: item, from: location.pathname + location.search }} className="button-secondary">{t('opportunities.viewDetails')}</Link>
                  {!(item.provider_type === 'course_provider' && Number(item.course_fee_amount) > 0) && <OpportunityApplyButton opportunityId={item.id} isUniversityRequirement={item.is_university_requirement} completedCredits={completedCredits} />}
                </div>
              </article>;
            })}
          </div>
          <PaginationBar page={page} lastPage={result.pagination?.last_page || 1} onChange={changePage} />
        </> : <div className="surface-card flex flex-col items-center gap-4 text-center"><BriefcaseBusiness className="h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h2 className="text-lg font-semibold">{t(emptyKey)}</h2><p className="text-sm">{t(personalized ? 'opportunities.personalizedEmpty' : 'opportunities.emptyBody')}</p>{hasFilters && <Button onClick={clearFilters}>{t('opportunities.clear')}</Button>}{personalized && <Link className="button-primary" to="/seeker/explore">{t('seeker.navigation.explore')}</Link>}</div>}
        </>}
    </div>
    </>}
  </div>;
}
