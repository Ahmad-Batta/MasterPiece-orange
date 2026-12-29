import { displayNumber } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getApiData } from '../utils/apiResponse';
import Button from './Button';

export default function CourseCheckoutButton({ courseId, amount, currency, fullWidth = false, onPaid }) {
  const { t, i18n } = useTranslation();
  const { role } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState('unpaid');
  const [pendingAmount, setPendingAmount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const params = new URLSearchParams(location.search);
  const sessionId = params.get('session_id');
  const cancelled = params.get('course_cancelled');

  useEffect(() => {
    if (role !== 'seeker') {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    api.get(`/seeker/courses/${courseId}/payment`, { params: { session_id: sessionId || undefined } })
      .then((response) => {
        if (!active) return;
        const payment = getApiData(response);
        setStatus(payment.status);
        setPendingAmount(payment.status === 'pending' ? payment.gross_amount : null);
        setError(false);
        if (payment.status === 'paid') {
          setMessage(t('courseCheckout.paid'));
          if (sessionId) onPaid?.();
        } else if (sessionId) {
          setMessage(t('courseCheckout.pending'));
        } else if (cancelled) {
          setMessage(t('courseCheckout.cancelled'));
        }
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setMessage(t('courseCheckout.error'));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [role, courseId, sessionId, cancelled, t, onPaid]);

  async function checkout() {
    if (!role) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    if (role !== 'seeker') {
      setError(true);
      setMessage(t('opportunities.seekerOnly'));
      return;
    }
    setBusy(true);
    setError(false);
    setMessage('');
    try {
      const payment = getApiData(await api.post(`/seeker/courses/${courseId}/checkout`));
      const url = new URL(payment.checkout_url);
      if (payment.currency !== 'JOD' || url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com') {
        throw new Error(t('courseCheckout.invalidCheckout'));
      }
      window.location.assign(url.href);
    } catch {
      setError(true);
      setMessage(t('courseCheckout.error'));
      setBusy(false);
    }
  }

  return <div className={`${fullWidth ? 'w-full' : ''} space-y-3`}>
    {message && <p role={error ? 'alert' : 'status'} className={`text-sm leading-relaxed ${error ? 'text-[#B91C1C]' : 'text-[#2B362E]'}`}>{message}</p>}
    {currency !== 'JOD' ? <p className="text-sm text-[#B91C1C]" role="alert">{t('courseCheckout.jodOnly')}</p>
      : status === 'paid' ? <Link to="/seeker/applications" className={`button-secondary ${fullWidth ? 'w-full' : ''}`}>{t('courseCheckout.viewEnrollment')}</Link>
        : <Button className={fullWidth ? 'w-full' : ''} onClick={checkout} loading={busy} disabled={loading}>
          {loading ? t('common.loading') : <>{t('courseCheckout.pay')} <bdi dir="ltr" className="tabular-nums">{displayNumber(pendingAmount ?? amount, i18n.language, 2)} JOD</bdi></>}
        </Button>}
  </div>;
}
