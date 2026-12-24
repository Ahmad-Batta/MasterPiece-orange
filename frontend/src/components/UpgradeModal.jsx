import { useEffect, useState } from 'react';
import { CreditCard, Receipt, RefreshCw, Sparkles, WalletCards, X } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
import FeaturedCreditPack, { FeaturedPackLabel } from './FeaturedCreditPack';
import StatusPill from './StatusPill';
import Button from './Button';
import ModalShell from './ModalShell';
import PaginationBar from './PaginationBar';

function BillingPanel({ request, onClose }) {
  const { t, i18n } = useTranslation();
  const { role, updateCurrentUser } = useAuth();
  const [plans, setPlans] = useState(request.plans ?? []);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState(false);
  const [history, setHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(false);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [demo, setDemo] = useState(null);
  const [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState(request.returnStatus || '');
  const [error, setError] = useState('');
  const [featuredCredits, setFeaturedCredits] = useState(null);
  const [canBuyFeatured, setCanBuyFeatured] = useState(false);
  const [featuredCreditsError, setFeaturedCreditsError] = useState(false);
  let visiblePlans = plans;
  if (role === 'seeker') {
    visiblePlans = request.quota ? [] : plans.filter((plan) => plan.slug === 'student-interview-30-day');
  } else if (role === 'company') {
    visiblePlans = [];
  } else if (request.planSlug) {
    visiblePlans = plans.filter((plan) => plan.slug === request.planSlug);
  }

  useEffect(() => {
    if (role !== 'company') return undefined;
    const controller = new AbortController();
    api.get('/company/featured-credits', { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const credits = getApiData(response);
        setFeaturedCredits(credits.remaining_credits);
        setCanBuyFeatured(credits.can_buy);
        setFeaturedCreditsError(false);
      })
      .catch(() => { if (!controller.signal.aborted) setFeaturedCreditsError(true); });
    return () => controller.abort();
  }, [role, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setPlansLoading(true);
    setPlansError(false);
    api.get('/plans', { params: { role }, signal })
      .then((response) => { if (!signal.aborted) setPlans(getApiItems(getApiData(response))); })
      .catch(() => { if (!signal.aborted) setPlansError(true); })
      .finally(() => { if (!signal.aborted) setPlansLoading(false); });
    return () => controller.abort();
  }, [role, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setHistoryLoading(true);
    setHistoryError(false);
    api.get('/payments/history', { params: { page, session_id: page === 1 ? request.sessionId : undefined }, signal })
      .then((response) => { if (!signal.aborted) setHistory(getApiData(response)); })
      .catch(() => { if (!signal.aborted) setHistoryError(true); })
      .finally(() => { if (!signal.aborted) setHistoryLoading(false); });
    return () => controller.abort();
  }, [page, attempt, request.sessionId]);

  useEffect(() => {
    if (request.returnStatus !== 'returned') return undefined;
    let active = true;
    let timer;
    let checks = 0;
    async function checkPayment() {
      try {
        const data = getApiData(await api.get('/payments/history', {
          params: { session_id: request.sessionId },
        }));
        if (!active) return;
        setHistory(data);
        const latest = request.sessionId
          ? getApiItems(data).find((item) => item.gateway_session_id === request.sessionId)
          : getApiItems(data)[0];
        if (latest?.status === 'paid') {
          const account = getApiData(await api.get('/me'));
          if (!active) return;
          updateCurrentUser(account.user);
          window.dispatchEvent(new Event('careerhub:billing-updated'));
          setFeedback(paymentSuccessMessage(latest.plan));
          return;
        }
        if (latest?.status === 'failed') {
          setFeedback('paymentFailed');
          return;
        }
      } catch { /* Keep the refresh action available if the connection fails. */ }
      checks += 1;
      if (active && checks < 10) timer = window.setTimeout(checkPayment, 2000);
    }
    checkPayment();
    return () => { active = false; window.clearTimeout(timer); };
  }, [request.returnStatus, request.sessionId, updateCurrentUser]);

  function money(amount, currency) {
    if (currency === 'JOD') return `${Number(amount).toFixed(2)} JOD`;
    return new Intl.NumberFormat(i18n.language, { style: 'currency', currency }).format(Number(amount));
  }

  function paymentSuccessMessage(plan) {
    if (role === 'company') return 'companyPaymentConfirmed';
    if (plan?.slug === 'student-interview-30-day') return 'interviewActivated';
    return 'activated';
  }

  async function checkout(plan) {
    if (busy) return;
    setBusy(plan.id);
    setError('');
    setFeedback('');
    try {
      const result = getApiData(await api.post('/payments/checkout', { plan_id: plan.id }));
      if (result.gateway === 'demo' && result.payment_id) {
        setDemo({ plan, id: result.payment_id });
        setPage(1);
        setAttempt((value) => value + 1);
      } else if (result.gateway === 'stripe') {
        const url = new URL(result.checkout_url);
        if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com') throw new Error('Invalid checkout URL');
        window.location.assign(url.href);
      } else {
        throw new Error('Unknown checkout gateway');
      }
    } catch (reason) {
      const code = reason.response?.data?.errors?.checkout?.[0];
      setError(code === 'STRIPE_WEBHOOK_MISSING' ? 'checkoutWebhookError' : code === 'STRIPE_KEY_MISSING' ? 'checkoutConfigError' : 'checkoutError');
    } finally {
      setBusy(null);
    }
  }

  async function buyFeaturedPack() {
    if (busy) return;
    setBusy('featured');
    setError('');
    try {
      const result = getApiData(await api.post('/company/featured-checkout', {}));
      const url = new URL(result.checkout_url);
      if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com' || result.currency !== 'JOD' || result.credits !== 5) {
        throw new Error('Invalid featured checkout');
      }
      window.location.assign(url.href);
    } catch (failure) {
      setError(failure.response?.status === 422 ? 'featuredVerificationError' : 'featuredCheckoutError');
      setBusy(null);
    }
  }

  async function refreshAccount() {
    try {
      if (request.sessionId) {
        const paymentResponse = await api.get('/payments/history', {
          params: { session_id: request.sessionId },
        });
        const paymentHistory = getApiData(paymentResponse);
        setHistory(paymentHistory);
        const payment = getApiItems(paymentHistory).find((item) => item.gateway_session_id === request.sessionId);
        if (payment?.status === 'paid') {
          setFeedback(paymentSuccessMessage(payment.plan));
        }
      }
      const response = await api.get('/me');
      updateCurrentUser(getApiData(response).user);
      window.dispatchEvent(new Event('careerhub:billing-updated'));
    } catch {
      setError('refreshError');
    } finally {
      setPage(1);
      setAttempt((value) => value + 1);
    }
  }

  async function confirmDemo() {
    if (busy || !demo) return;
    setBusy('demo');
    setError('');
    try {
      await api.post(`/payments/demo-confirm/${demo.id}`);
      setDemo(null);
      let message = 'confirmed';
      if (role === 'company') message = 'companyPaymentConfirmed';
      else if (demo.plan.slug === 'student-interview-30-day') message = 'interviewConfirmed';
      setFeedback(message);
      await refreshAccount();
    } catch {
      setError('confirmError');
    } finally {
      setBusy(null);
    }
  }

  const company = role === 'company';
  let returnStyle = 'rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-4 text-sm';
  if (company) {
    returnStyle = 'rounded-lg border border-[#E6D7C8] bg-[#F5EFEA] p-3 text-sm leading-relaxed text-[#8E6B4D]';
    if (feedback === 'paymentFailed') {
      returnStyle = 'rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm leading-relaxed text-[#B91C1C]';
    } else if (feedback === 'activated' || feedback === 'confirmed' || feedback === 'companyPaymentConfirmed') {
      returnStyle = 'rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-sm leading-relaxed text-[#15803D]';
    }
  }

  const payments = getApiItems(history);
  const retry = async () => {
    setError('');
    setBusy('refresh');
    await refreshAccount();
    setBusy(null);
  };

  return (
    <ModalShell className="fixed inset-0 z-[80] flex items-center justify-center bg-[#1C221E]/45 p-4"
      onClose={onClose} canClose={!busy}>
      <section role="dialog" aria-modal="true" aria-labelledby="billing-title"
        className={company
          ? 'flex max-h-[92dvh] w-full min-w-0 max-w-2xl flex-col overflow-hidden rounded-xl border border-[#E5E2D9] bg-white text-start shadow-sm'
          : "surface-card mx-auto max-h-[90dvh] w-full min-w-0 max-w-2xl overflow-auto"}>
        <header className={company ? 'flex shrink-0 items-center gap-3 border-b border-[#E5E2D9] px-4 py-3 sm:px-6' : 'flex items-start justify-between gap-4'}>
          {company && <WalletCards className="h-5 w-5 shrink-0 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />}
          <div className={company ? 'min-w-0 flex-1' : undefined}>
            <h2 id="billing-title" className="section-title">{t('billing.title')}</h2>
            {request.quota && <p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('billing.quota')}</p>}
          </div>
          <button type="button" aria-label={t('common.close')} onClick={onClose} disabled={Boolean(busy)}
            className="button-secondary h-10 w-10 shrink-0 px-0">
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>
        <div className={company ? 'min-h-0 min-w-0 space-y-4 overflow-y-auto overscroll-contain p-4 sm:px-6' : 'space-y-5'}>
          {feedback && <p className={returnStyle} role="status">{t(`billing.${feedback}`)}</p>}
          {(!company || demo) && error && <p className="text-sm text-[#B91C1C]" role="alert">{t(`billing.${error}`)}</p>}
          {demo ? (
            <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-6">
              <h3 className="font-semibold text-[#2B362E]">{t('billing.demoTitle')}</h3>
              <p className="mt-2 text-sm leading-relaxed">{t('billing.demoIntro', { plan: demo.plan.slug === 'student-interview-30-day' ? t('interviewPrep.passTitle') : demo.plan.name })} <bdi dir="ltr" className="tabular-nums">{money(demo.plan.price, demo.plan.currency)}</bdi></p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button loading={busy === 'demo'} onClick={confirmDemo}>{t('billing.confirmDemo')}</Button>
                <Button variant="secondary" disabled={Boolean(busy)} onClick={() => { setDemo(null); setError(''); }}>{t('common.cancel')}</Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {company && (
                <FeaturedCreditPack credits={featuredCredits}>
                  {featuredCreditsError && <p className="mt-2 text-sm text-[#B91C1C]" role="alert">{t('provider.featureBalanceError')}</p>}
                  {featuredCredits !== null && !canBuyFeatured && <p className="mt-2 text-sm text-[#8E6B4D]">{t('provider.featureVerificationRequired')}</p>}
                </FeaturedCreditPack>
              )}
              {role !== 'company' && (plansLoading && !visiblePlans.length ? <div className="h-32 animate-pulse rounded-xl bg-[#E5E2D9]/60" aria-busy="true" aria-label={t('common.loading')} />
                : !visiblePlans.length && <p className="text-sm">{t(plansError ? 'billing.plansError' : 'billing.noPlans')}</p>)}
              {visiblePlans.map((plan) => (
                <article key={plan.id} className="min-w-0 rounded-xl border border-[#E6D7C8] bg-[#F5EFEA] p-4 sm:p-5">
                  <div className="flex min-w-0 flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <h3 className="flex items-center gap-2 font-semibold text-[#2B362E]"><Sparkles className="h-4 w-4 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><span dir="auto">{plan.slug === 'student-interview-30-day' ? t('interviewPrep.passTitle') : plan.name}</span></h3>
                      <p className="mt-2 text-lg font-semibold tabular-nums text-[#2B362E]"><bdi dir="ltr">{money(plan.price, plan.currency)}</bdi> {t('billing.durationPrefix')} <bdi dir="ltr">{plan.duration_days}</bdi> {t('billing.durationDays')}</p>
                    </div>
                    <Button onClick={() => checkout(plan)} loading={busy === plan.id} disabled={Boolean(busy)}>
                      <CreditCard className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('billing.checkout')}
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <section className="space-y-4 border-t border-[#E5E2D9] pt-4" aria-labelledby="billing-history">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="billing-history" className="font-semibold text-[#2B362E]">{t('billing.history')}</h3>
              {!company && <Button variant="secondary" disabled={Boolean(busy)} loading={busy === 'refresh'} onClick={retry}>{t('billing.refresh')}</Button>}
            </div>
            {historyLoading ? <div className="h-20 animate-pulse rounded-lg bg-[#E5E2D9]/60" aria-busy="true" aria-label={t('common.loading')} />
              : historyError ? <p role="alert" className="text-sm">{t('billing.historyError')}</p>
                : payments.length ? <ul className="divide-y divide-[#E5E2D9]">
                  {payments.map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                    {company ? (
                      <>
                        <span className="min-w-0 basis-40 grow break-words"><bdi>{item.plan?.name || t('billing.title')}</bdi></span>
                        <bdi dir="ltr" className="font-semibold tabular-nums">{money(item.amount, item.currency)}</bdi>
                        <StatusPill tone={item.status === 'paid' ? 'success' : item.status === 'failed' ? 'error' : 'warning'}>
                          {t(`billing.status.${item.status}`)}
                        </StatusPill>
                      </>
                    ) : (
                      <>
                        <span className="break-words" dir="auto">{item.plan?.name || t('billing.title')}</span>
                        <span className="tabular-nums"><bdi dir="ltr">{money(item.amount, item.currency)}</bdi> · {t(`billing.status.${item.status}`)}</span>
                      </>
                    )}
                  </li>)}
                </ul> : <p className={company ? 'flex items-center gap-2 rounded-lg border border-dashed border-[#E5E2D9] p-4 text-sm text-[#1C221E]/70' : 'text-sm'}>
                  {company && <Receipt className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                  {t('billing.noHistory')}
                </p>}
            <PaginationBar page={page} lastPage={history?.pagination?.last_page ?? 1} onChange={setPage}
              disabled={historyLoading || Boolean(busy)} />
          </section>
        </div>
        {company && (
          <footer className="shrink-0 space-y-2 border-t border-[#E5E2D9] bg-white px-4 py-3 sm:px-6">
            {!demo && error && <p className="text-sm text-[#B91C1C]" role="alert">{t(`billing.${error}`)}</p>}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button className="w-full sm:w-auto" variant="secondary" disabled={Boolean(busy)} loading={busy === 'refresh'} onClick={retry}>
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                {t('billing.refresh')}
              </Button>
              {!demo && <Button className="min-h-10 w-full sm:w-auto" loading={busy === 'featured'} disabled={Boolean(busy) || !canBuyFeatured || featuredCreditsError} onClick={buyFeaturedPack}>
                <FeaturedPackLabel credits={featuredCredits} />
              </Button>}
            </div>
          </footer>
        )}
      </section>
    </ModalShell>
  );
}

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

  return <AnimatePresence>
    {account && request?.account === account && <BillingPanel key={account} request={request} onClose={() => setRequest(null)} />}
  </AnimatePresence>;
}
