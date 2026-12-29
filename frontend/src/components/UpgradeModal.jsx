import { lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const BillingPanel = lazy(() => import('./BillingPanel'));

export default function UpgradeModal() {
  const { role, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const account = user && ['seeker', 'company'].includes(role) ? `${role}:${user.id}` : null;

  useEffect(() => {
    setRequest((current) => current?.account === account ? current : null);
  }, [account]);

  useEffect(() => {
    if (!account) return undefined;
    const manual = (event) => setRequest({ account, planSlug: event.detail?.planSlug });
    const overQuota = (event) => setRequest((current) => current?.account === account
      ? current : { account, quota: true, plans: event.detail?.plans });
    window.addEventListener('careerhub:open-billing', manual);
    window.addEventListener('careerhub:quota-exceeded', overQuota);
    return () => {
      window.removeEventListener('careerhub:open-billing', manual);
      window.removeEventListener('careerhub:quota-exceeded', overQuota);
    };
  }, [account]);

  useEffect(() => {
    if (!account || !location.state?.billingReturn) return;
    setRequest({ account, returnStatus: location.state.billingReturn, sessionId: location.state.billingSessionId });
    navigate(location.pathname + location.search, { replace: true, state: null });
  }, [account, location, navigate]);

  return (
    <Suspense fallback={null}>
      <AnimatePresence>
        {account && request?.account === account && <BillingPanel key={account} request={request} onClose={() => setRequest(null)} />}
      </AnimatePresence>
    </Suspense>
  );
}
