import { displayLocale, displayNumber, displayDigits } from '../utils/displayFormat';
import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import { notificationIcon, notificationTarget, notificationText } from '../utils/notificationContent';

export default function NotificationBell({ unreadCount, refreshCount }) {
  const { t, i18n } = useTranslation();
  const { role } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    api.get('/notifications', { params: { per_page: 5 }, signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setItems(getApiData(response).items || []);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    refreshCount();
    return () => controller.abort();
  }, [open, refreshCount]);

  async function markAll() {
    if (busy) return;
    setBusy(true);
    try {
      await api.patch('/notifications/read-all');
      setItems((current) => current.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() })));
      refreshCount();
    } catch {
      notify(t('notifications.actionError'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function openItem(item) {
    if (busy) return;
    setOpen(false);
    setBusy(true);
    try {
      await api.patch(`/notifications/${item.id}/read`);
      refreshCount();
      const target = item.target_available ? notificationTarget(item, role) : null;
      if (target) navigate(target);
      else notify(t('notifications.unavailable'), 'error');
    } catch {
      notify(t('notifications.actionError'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return <div ref={rootRef} className="relative">
    <button type="button" onClick={() => setOpen((value) => !value)} aria-label={t('notifications.title')} aria-expanded={open} aria-controls="notification-menu" className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E2D9] bg-white text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2">
      <Bell className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      {unreadCount > 0 && <span className="absolute -top-1 -end-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#A37E5E] px-1 text-[10px] font-semibold tabular-nums text-white" dir="ltr">{unreadCount > 99 ? displayDigits('99+', i18n.language) : displayNumber(unreadCount, i18n.language)}</span>}
    </button>
    {open && <div id="notification-menu" className="fixed inset-x-4 top-16 z-50 max-h-[70vh] overflow-y-auto rounded-xl border border-[#E5E2D9] bg-white p-4 shadow-lg sm:absolute sm:inset-x-auto sm:end-0 sm:top-full sm:mt-2 sm:w-80">
      <div className="flex items-center justify-between gap-2 border-b border-[#E5E2D9] pb-3">
        <h2 className="text-sm font-semibold text-[#2B362E]">{t('notifications.title')}</h2>
        <button type="button" onClick={markAll} disabled={busy || unreadCount === 0} className="rounded-lg px-2 py-1 text-xs font-medium text-[#2B362E] hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:cursor-not-allowed disabled:opacity-50">{t('notifications.markAll')}</button>
      </div>
      {loading ? <div className="space-y-2 py-3" role="status" aria-label={t('common.loading')}><div className="state-skeleton h-12 rounded-lg" /><div className="state-skeleton h-12 rounded-lg" /></div>
        : error ? <p className="py-4 text-sm" role="alert">{t('notifications.loadError')}</p>
          : items.length ? <div className="divide-y divide-[#E5E2D9]">{items.map((item) => {
            const Icon = notificationIcon(item.type);
            const content = notificationText(item, t);
            return <button key={item.id} type="button" disabled={busy} onClick={() => openItem(item)} className={`flex w-full min-w-0 gap-3 p-3 text-start transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:opacity-50 ${item.read_at ? '' : 'bg-[#F5EFEA]'}`}>
              <Icon className="mt-1 h-4 w-4 shrink-0 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
              <span className="min-w-0"><span className="block text-sm font-semibold text-[#2B362E]">{content.title}</span><span className="block break-words text-xs text-[#1C221E]/75"><bdi dir="auto">{content.message}</bdi></span><span className="mt-1 block text-xs text-[#1C221E]/60"><bdi dir="ltr">{new Intl.DateTimeFormat(displayLocale(i18n.language), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.created_at))}</bdi></span></span>
            </button>;
          })}</div> : <p className="py-4 text-sm text-[#1C221E]/75">{t('notifications.empty')}</p>}
      <button type="button" onClick={() => { setOpen(false); navigate(`/${role}/notifications`); }} className="mt-3 block w-full rounded-lg border border-[#E5E2D9] px-3 py-2 text-center text-sm font-medium text-[#2B362E] hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]">{t('notifications.viewAll')}</button>
    </div>}
  </div>;
}
