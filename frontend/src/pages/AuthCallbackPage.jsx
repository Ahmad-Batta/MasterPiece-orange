import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CircleAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { dashboardPath, useAuth } from '../context/AuthContext';
import { getApiData } from '../utils/apiResponse';
import AuthLayout from '../components/AuthLayout';

export default function AuthCallbackPage() {
  const { t } = useTranslation();
  const { completeOAuth } = useAuth();
  const started = useRef(false);
  const navigate = useNavigate();
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    document.title = t('auth.callbackTitle');
  }, [t]);

  useEffect(() => {
    // The exchange is single-use, including when StrictMode replays this effect.
    if (started.current) return;
    started.current = true;

    const code = new URLSearchParams(window.location.hash.slice(1)).get('code');
    window.history.replaceState(window.history.state, document.title, '/auth/callback');
    if (!code) {
      setHasError(true);
      return;
    }
    completeOAuth(code)
      .then(async (session) => {
        if (session.role === 'seeker') {
          try {
            const profile = getApiData(await api.get('/seeker/profile'));
            const key = `careerhub:seeker-onboarding:${profile.id}`;
            const academic = getApiData(await api.get('/seeker/academic-profile'));
            if ((!academic.major_id || !academic.target_career_path_id) && !localStorage.getItem(key)) {
              navigate('/seeker/onboarding', { replace: true });
              return;
            }
          } catch { /* Keep the normal dashboard route if the profile is unavailable. */ }
        }
        if (session.role === 'company') {
          try {
            const profile = getApiData(await api.get('/company/profile'));
            const key = `careerhub:company-onboarding:${profile.id}`;
            if (Number(profile.profile_score || 0) < 40 && !localStorage.getItem(key)) {
              navigate('/company/onboarding', { replace: true });
              return;
            }
          } catch { /* Keep the normal dashboard route if the profile is unavailable. */ }
        }
        navigate(dashboardPath(session.role), { replace: true });
      })
      .catch(() => setHasError(true));
  }, [completeOAuth, navigate]);

  return (
    <AuthLayout>
      <section className="w-full text-start">
        {hasError ? (
          <>
            <CircleAlert className="h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
            <h1 className="mt-5 font-display text-2xl font-semibold text-[#2B362E]">{t('auth.callbackError')}</h1>
            <Link className="button-primary mt-6" to="/login">{t('auth.loginSubmit')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link>
          </>
        ) : (
          <>
            <div className="h-12 w-12 animate-pulse rounded-xl bg-[#E5E2D9]/60" aria-hidden="true" />
            <h1 className="mt-5 font-display text-2xl font-semibold text-[#2B362E]">{t('auth.callbackTitle')}</h1>
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-[#1C221E]">{t('auth.callbackBody')}</p>
          </>
        )}
      </section>
    </AuthLayout>
  );
}
