import { useEffect, useState } from 'react';
import { BriefcaseBusiness } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import FormField from '../components/FormField';
import PaginationBar from '../components/PaginationBar';
import { getApiData, getApiItems } from '../utils/apiResponse';

export default function SeekerJobsPage() {
  const { t, i18n } = useTranslation();
  const [majors, setMajors] = useState([]);
  const [paths, setPaths] = useState([]);
  const [catalogError, setCatalogError] = useState(false);
  const [type, setType] = useState('');
  const [major, setMajor] = useState('');
  const [path, setPath] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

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
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    api.get('/opportunities', { signal: controller.signal, params: {
      provider_type: type || undefined, major: major || undefined, career_path: path || undefined, page,
    } }).then((response) => {
      if (controller.signal.aborted) return;
      const data = getApiData(response);
      setResult(data);
      if (page > (data.pagination?.last_page || 1)) setPage(data.pagination?.last_page || 1);
    }).catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [type, major, path, page, attempt]);

  const name = (item) => i18n.language === 'ar' ? item.name_ar : item.name_en;
  const items = getApiItems(result);
  function clearFilters() { setType(''); setMajor(''); setPath(''); setPage(1); }

  return <div id="main-content" className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
    <header><h1 className="section-title">{t('opportunities.title')}</h1><p className="mt-2 max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('opportunities.intro')}</p></header>
    <div className="surface-card grid gap-4 md:grid-cols-3">
      <FormField as="select" label={t('opportunities.type')} value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}><option value="">{t('opportunities.allTypes')}</option><option value="internship_provider">{t('provider.internship')}</option><option value="course_provider">{t('provider.course')}</option></FormField>
      <FormField as="select" label={t('opportunities.major')} value={major} onChange={(event) => { setMajor(event.target.value); setPage(1); }} disabled={catalogError}><option value="">{t('opportunities.allMajors')}</option>{majors.map((item) => <option key={item.code} value={item.code}>{name(item)}</option>)}</FormField>
      <FormField as="select" label={t('opportunities.path')} value={path} onChange={(event) => { setPath(event.target.value); setPage(1); }} disabled={catalogError}><option value="">{t('opportunities.allPaths')}</option>{paths.map((item) => <option key={item.slug} value={item.slug}>{name(item)}</option>)}</FormField>
      <div className="md:col-span-3"><Button variant="secondary" onClick={clearFilters} disabled={!type && !major && !path}>{t('opportunities.clear')}</Button></div>
      {catalogError && <p className="text-sm text-[#B91C1C] md:col-span-3" role="alert">{t('opportunities.catalogError')} <button type="button" className="underline focus-visible:ring-2 focus-visible:ring-[#A37E5E]" onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</button></p>}
    </div>
    {loading ? <div className="grid gap-6 md:grid-cols-2" aria-busy="true" aria-label={t('common.loading')}><div className="surface-card h-48 animate-pulse bg-[#E5E2D9]/60" /><div className="surface-card h-48 animate-pulse bg-[#E5E2D9]/60" /></div>
      : error ? <div className="surface-card space-y-4"><p role="alert">{t('opportunities.loadError')}</p><Button onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</Button></div>
        : items.length ? <><p className="text-sm tabular-nums">{t('opportunities.count', { count: result.pagination?.total ?? items.length })}</p><div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{items.map((item) => <article key={item.id} className="surface-card flex flex-col gap-4"><span className="self-start rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs text-[#2B362E]">{t(item.provider_type === 'course_provider' ? 'provider.course' : 'provider.internship')}</span><h2 className="text-lg font-semibold text-[#2B362E]" dir="auto">{item.title}</h2><p className="text-sm text-[#1C221E]/75" dir="auto">{item.company?.name}{item.location ? ` · ${item.location}` : ''}</p>{item.description && <p className="text-sm leading-relaxed text-[#1C221E]/75" dir="auto">{item.description}</p>}{item.internship_details && <p className="text-sm leading-relaxed text-[#1C221E]/75" dir="auto">{item.internship_details}</p>}{item.course_details && <p className="text-sm leading-relaxed text-[#1C221E]/75" dir="auto">{item.course_details}</p>}<div className="mt-auto border-t border-[#E5E2D9] pt-4 text-sm">{item.provider_type === 'course_provider' ? <strong className="tabular-nums text-[#2B362E]">{Number(item.course_fee_amount) === 0 ? t('provider.free') : t('provider.fee', { amount: item.course_fee_amount, currency: item.course_fee_currency })}</strong> : item.internship_duration_weeks ? <span className="tabular-nums">{t('provider.weeks', { count: item.internship_duration_weeks })}</span> : null}</div></article>)}</div><PaginationBar page={page} lastPage={result.pagination?.last_page || 1} onChange={setPage} /></>
          : <div className="surface-card flex flex-col items-center gap-4 text-center"><BriefcaseBusiness className="h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h2 className="text-lg font-semibold">{t('opportunities.emptyTitle')}</h2><p className="text-sm">{t('opportunities.emptyBody')}</p>{(type || major || path) && <Button onClick={clearFilters}>{t('opportunities.clear')}</Button>}</div>}
  </div>;
}
