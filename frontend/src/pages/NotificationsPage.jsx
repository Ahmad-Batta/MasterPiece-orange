import { displayLocale } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Button from '../components/Button';
import PaginationBar from '../components/PaginationBar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import { notificationIcon, notificationTarget, notificationText } from '../utils/notificationContent';

export default function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const { role } = useAuth();
  const { notify } = useToast();
  const { refreshNotificationCount } = useOutletContext();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filter = params.get('filter') === 'unread' ? 'unread' : 'all';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    api.get('/notifications', { params: { filter, page }, signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setData(getApiData(response));
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [filter, page, attempt]);

  function changeFilter(next) {
    setParams(next === 'unread' ? { filter: 'unread' } : {});
  }

  async function markRead(item) {
    if (busy) return;
    setBusy(true);
    try {
      await api.patch(`/notifications/${item.id}/read`);
      refreshNotificationCount();
      setAttempt((value) => value + 1);
    } catch {
      notify(t('notifications.actionError'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function openItem(item) {
    if (busy) return;
    setBusy(true);
    try {
      await api.patch(`/notifications/${item.id}/read`);
      refreshNotificationCount();
      const target = item.target_available ? notificationTarget(item, role) : null;
      if (target) navigate(target);
      else {
        notify(t('notifications.unavailable'), 'error');
        setAttempt((value) => value + 1);
      }
    } catch {
      notify(t('notifications.actionError'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function markAll() {
    if (busy) return;
    setBusy(true);
    try {
      await api.patch('/notifications/read-all');
      refreshNotificationCount();
      setAttempt((value) => value + 1);
    } catch {
      notify(t('notifications.actionError'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-6">
    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E2D9] pb-4">
      <div><h1 className="section-title">{t('notifications.title')}</h1><p className="mt-1 text-sm text-[#1C221E]/75">{t('notifications.intro')}</p></div>
      <Button onClick={markAll} disabled={busy || !data?.unread_count}>{t('notifications.markAll')}</Button>
    </header>
    <div className="flex flex-wrap gap-2" role="group" aria-label={t('notifications.filters')}>
      {['all', 'unread'].map((value) => <button key={value} type="button" onClick={() => changeFilter(value)} aria-pressed={filter === value} className={`h-10 rounded-lg border px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] ${filter === value ? 'border-[#2B362E] bg-[#2B362E] text-white' : 'border-[#E5E2D9] bg-white text-[#2B362E] hover:bg-[#FAF9F5]'}`}>{t(`notifications.${value}`)}</button>)}
    </div>
    {loading ? <div className="surface-card space-y-3" role="status" aria-label={t('common.loading')}><div className="state-skeleton h-14 rounded-lg" /><div className="state-skeleton h-14 rounded-lg" /><div className="state-skeleton h-14 rounded-lg" /></div>
      : error ? <div className="surface-card space-y-4"><p role="alert">{t('notifications.loadError')}</p><Button onClick={() => setAttempt((value) => value + 1)}>{t('seeker.retry')}</Button></div>
        : data?.items?.length ? <div className="surface-card space-y-2">{data.items.map((item) => {
          const Icon = notificationIcon(item.type);
          const content = notificationText(item, t);
          return <article key={item.id} className={`flex min-w-0 items-start gap-3 rounded-lg border p-4 ${item.read_at ? 'border-[#E5E2D9] bg-white' : 'border-[#E6D7C8] bg-[#F5EFEA]'}`}>
            <Icon className="mt-1 h-5 w-5 shrink-0 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold text-[#2B362E]">{content.title}</h2>{!item.read_at && <span className="rounded-full bg-[#A37E5E] px-2 py-0.5 text-xs text-white">{t('notifications.unreadLabel')}</span>}</div>
              <p className="break-words text-sm text-[#1C221E]/75"><bdi dir="auto">{content.message}</bdi></p>
              <p className="text-xs text-[#1C221E]/60"><bdi dir="ltr">{new Intl.DateTimeFormat(displayLocale(i18n.language), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.created_at))}</bdi></p>
              <div className="flex flex-wrap gap-2 pt-2"><button type="button" disabled={busy} onClick={() => openItem(item)} className="h-10 rounded-lg border border-[#2B362E] bg-[#2B362E] px-4 text-sm font-medium text-white hover:bg-[#1F2822] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:opacity-50">{t('notifications.open')}</button>{!item.read_at && <button type="button" disabled={busy} onClick={() => markRead(item)} className="h-10 rounded-lg border border-[#E5E2D9] bg-white px-4 text-sm font-medium text-[#2B362E] hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:opacity-50">{t('notifications.markRead')}</button>}</div>
            </div>
          </article>;
        })}<PaginationBar page={page} lastPage={data.pagination?.last_page || 1} onChange={(next) => setParams({ ...(filter === 'unread' ? { filter } : {}), page: String(next) })} disabled={busy} /></div>
          : <div className="empty-state"><Bell className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h2 className="text-lg font-semibold">{t('notifications.empty')}</h2><p>{t('notifications.emptyHint')}</p></div>}
  </div>;
}
