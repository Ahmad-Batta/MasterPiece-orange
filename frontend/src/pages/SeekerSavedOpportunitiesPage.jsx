import { displayLocale } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import BookmarkButton from '../components/BookmarkButton';
import FormField from '../components/FormField';
import OpportunityCardInfo from '../components/OpportunityCardInfo';
import PaginationBar from '../components/PaginationBar';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import useAcademicMatches from '../utils/useAcademicMatches';

export default function SeekerSavedOpportunitiesPage() {
  const { t, i18n } = useTranslation();
  const { notify } = useToast();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const type = params.get('type') || '';
  const search = params.get('search') || '';
  const [query, setQuery] = useState(search);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState(null);
  const items = data?.items || [];
  const matches = useAcademicMatches(items.filter((item) => item.available).map((item) => item.opportunity));

  function updateParam(key, value) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== 'page') next.delete('page');
      return next;
    });
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (query.trim() !== search) updateParam('search', query.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query, search]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    api.get('/seeker/saved-opportunities', { signal: controller.signal, params: {
      page, per_page: 12, provider_type: type || undefined, search: search || undefined,
    } }).then((response) => {
      if (controller.signal.aborted) return;
      const result = getApiData(response);
      if (page > result.pagination.last_page) {
        updateParam('page', result.pagination.last_page);
      } else setData(result);
    }).catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, type, search, attempt]);

  async function remove(id) {
    if (pending !== null) return;
    setPending(id);
    try {
      await api.delete('/seeker/saved-opportunities/' + id);
      setAttempt((value) => value + 1);
    } catch {
      notify(t('saved.error'), 'error');
    } finally {
      setPending(null);
    }
  }

  return <div className="space-y-6">
    <header className="border-b border-[#E5E2D9] pb-4">
      <h1 className="section-title">{t('saved.title')}</h1>
      <p className="mt-1 text-sm text-[#1C221E]/75">{t('saved.intro')}</p>
    </header>
    <div className="surface-card flex flex-wrap items-end gap-4">
      <FormField className="min-w-40 flex-1" as="select" label={t('opportunities.type')} value={type} onChange={(event) => updateParam('type', event.target.value)}>
        <option value="">{t('opportunities.allTypes')}</option>
        <option value="internship_provider">{t('provider.internship')}</option>
        <option value="course_provider">{t('provider.course')}</option>
      </FormField>
      <FormField className="min-w-40 flex-1" label={t('common.search')} value={query} maxLength={100} placeholder={t('opportunities.searchPlaceholder')} onChange={(event) => setQuery(event.target.value)} />
    </div>
    {loading ? <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3" role="status" aria-label={t('common.loading')}>
      <div className="surface-card state-skeleton h-48" /><div className="surface-card state-skeleton h-48" /><div className="surface-card state-skeleton h-48" />
    </div> : error ? <div className="surface-card space-y-4"><p role="alert">{t('saved.error')}</p><Button onClick={() => setAttempt((value) => value + 1)}>{t('seeker.retry')}</Button></div>
      : <>
        <p className="text-sm font-medium text-[#2B362E]">{t('saved.count')}: <bdi dir="ltr">{new Intl.NumberFormat(displayLocale(i18n.language)).format(data?.saved_count || 0)}</bdi></p>
        {(type || search) && <p className="text-sm">{t('saved.results')}: <bdi dir="ltr">{new Intl.NumberFormat(displayLocale(i18n.language)).format(data?.pagination.total || 0)}</bdi></p>}
        {items.length ? <>
          <div className="grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const bookmark = <BookmarkButton id={item.job_post_id} saved disabled={pending !== null}
                pending={pending === item.job_post_id} onToggle={remove} />;
              if (!item.available) return <article key={item.job_post_id} className="surface-card flex flex-col items-start gap-4">
                <Bookmark className="h-6 w-6 text-[#A37E5E]" aria-hidden="true" />
                <h2 className="font-semibold">{t('saved.unavailable')}</h2>
                <p className="flex-1 text-sm">{t('saved.unavailableHint')}</p>
                {bookmark}
              </article>;

              const from = '/seeker/saved-opportunities?' + params.toString();
              return <OpportunityCardInfo key={item.job_post_id} item={item.opportunity}
                academicMatch={matches[item.job_post_id]} bookmark={bookmark}
                to={`/seeker/opportunities/${item.job_post_id}?return=${encodeURIComponent(from)}`} />;
            })}
          </div>
          <PaginationBar page={page} lastPage={data?.pagination.last_page || 1} onChange={(next) => updateParam('page', next)} />
        </> : <div className="empty-state flex-col text-center lg:flex-row lg:text-start">
          <Bookmark className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
          <h2 className="text-lg font-semibold">{t('saved.empty')}</h2>
          <p>{t('saved.emptyHint')}</p>
          <Link className="button-primary" to="/seeker/explore">{t('seeker.navigation.explore')}</Link>
        </div>}
      </>}
  </div>;
}
