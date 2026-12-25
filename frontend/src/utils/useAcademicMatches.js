import { useEffect, useState } from 'react';
import api from '../api/axios';
import { getApiData, getApiItems } from './apiResponse';

export default function useAcademicMatches(items, enabled = true) {
  const [matches, setMatches] = useState({});
  const ids = items.map((item) => item.id).filter(Boolean).join(',');

  useEffect(() => {
    if (!enabled || !ids) {
      setMatches({});
      return undefined;
    }

    const controller = new AbortController();
    setMatches({});
    api.post('/seeker/academic-matches', { opportunity_ids: ids.split(',').map(Number) }, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const next = {};
        for (const item of getApiItems(getApiData(response))) next[item.opportunity_id] = item;
        setMatches(next);
      })
      .catch(() => {
        if (!controller.signal.aborted) setMatches({});
      });
    return () => controller.abort();
  }, [ids, enabled]);

  return matches;
}
