import { useEffect, useState } from 'react';
import api from '../api/axios';
import { getApiData } from './apiResponse';
import { useToast } from '../context/ToastContext';
import { useTranslation } from 'react-i18next';

export default function useSavedOpportunities(items, enabled) {
  const [savedIds, setSavedIds] = useState([]);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState([]);
  const { notify } = useToast();
  const { t } = useTranslation();
  const ids = items.map((item) => item.id).filter(Boolean).join(',');

  useEffect(() => {
    setReady(false);
    setSavedIds([]);
    if (!enabled || !ids) return undefined;
    const controller = new AbortController();
    api.post('/seeker/saved-opportunities/status', { opportunity_ids: ids.split(',').map(Number) }, { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) {
          setSavedIds(getApiData(response).saved_ids);
          setReady(true);
        }
      })
      .catch(() => { if (!controller.signal.aborted) notify(t('saved.error'), 'error'); });
    return () => controller.abort();
  }, [ids, enabled, notify, t]);

  async function toggle(id) {
    if (!ready || pending.includes(id)) return false;
    const wasSaved = savedIds.includes(id);
    setPending((current) => [...current, id]);
    try {
      if (wasSaved) await api.delete('/seeker/saved-opportunities/' + id);
      else await api.put('/seeker/saved-opportunities/' + id);
      setSavedIds((current) => wasSaved ? current.filter((value) => value !== id) : [...current, id]);
      return true;
    } catch {
      notify(t('saved.error'), 'error');
      return false;
    } finally {
      setPending((current) => current.filter((value) => value !== id));
    }
  }

  return { savedIds, ready, pending, toggle };
}
