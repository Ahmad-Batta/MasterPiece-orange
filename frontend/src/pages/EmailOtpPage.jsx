import { useEffect, useRef, useState } from 'react';
import { MailCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import Button from '../components/Button';
import FormField from '../components/FormField';
import { dashboardPath, useAuth } from '../context/AuthContext';

export default function EmailOtpPage() {
  const { t, i18n } = useTranslation();
  const { session, updateCurrentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const sentOnMount = useRef(false);
  const digitInputs = useRef([]);
  const [digits, setDigits] = useState(Array(6).fill(''));
  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [changingEmail, setChangingEmail] = useState(false);

  useEffect(() => {
    if (cooldown < 1) return undefined;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function sendCode() {
    if (sending || cooldown > 0) return;
    setSending(true);
    setError('');
    setNotice('');
    try {
      const response = await api.post('/auth/email-otp/send', { locale: i18n.language === 'ar' ? 'ar' : 'en' });
      setCooldown(response.data.data.cooldown_seconds || 0);
      setNotice(t('emailOtp.sent'));
    } catch (reason) {
      setCooldown(reason.response?.data?.retry_after || 0);
      setError(t(reason.response?.data?.code === 'MAIL_NOT_CONFIGURED' ? 'emailOtp.mailNotConfigured' : reason.response?.status === 429 ? 'emailOtp.wait' : 'emailOtp.sendError'));
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    if (session?.user?.email_verified !== false || sentOnMount.current) return;
    sentOnMount.current = true;
    sendCode();
  }, [session?.user?.email_verified]);

  function distributeDigits(value, start) {
    const numbers = value.replace(/[^0-9]/g, '');
    if (!numbers) return;
    const first = numbers.length === 6 ? 0 : start;
    setDigits((current) => {
      const next = [...current];
      for (let offset = 0; offset < numbers.length && first + offset < 6; offset += 1) {
        next[first + offset] = numbers[offset];
      }
      return next;
    });
    setError('');
    digitInputs.current[Math.min(first + numbers.length, 5)]?.focus();
  }

  function changeDigit(event, index) {
    const numbers = event.target.value.replace(/[^0-9]/g, '');
    if (numbers.length > 1) {
      distributeDigits(numbers, index);
      return;
    }
    setDigits((current) => current.map((digit, position) => position === index ? numbers : digit));
    setError('');
    if (numbers && index < 5) digitInputs.current[index + 1]?.focus();
  }

  function handleKeyDown(event, index) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault();
      digitInputs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowLeft' && index > 0) digitInputs.current[index - 1]?.focus();
    if (event.key === 'ArrowRight' && index < 5) digitInputs.current[index + 1]?.focus();
  }

  async function verify(event) {
    event.preventDefault();
    if (verifying) return;
    const code = digits.join('');
    if (!/^\d{6}$/.test(code)) { setError(t('emailOtp.codeInvalid')); return; }
    setVerifying(true);
    setError('');
    try {
      await api.post('/auth/email-otp/verify', { code });
      updateCurrentUser({ ...session.user, email_verified: true });
      navigate(location.state?.next || dashboardPath(session.role), { replace: true });
    } catch {
      setError(t('emailOtp.codeIncorrect'));
    } finally {
      setVerifying(false);
    }
  }

  async function changeEmail(event) {
    event.preventDefault();
    if (changingEmail) return;
    const email = newEmail.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setEmailError(t('validation.email'));
      return;
    }
    if (email === session.user.email.toLowerCase()) {
      setEmailError(t('emailOtp.differentEmail'));
      return;
    }

    setChangingEmail(true);
    setEmailError('');
    setError('');
    setNotice('');
    try {
      const response = await api.put('/auth/email-otp/email', { email, locale: i18n.language === 'ar' ? 'ar' : 'en' });
      updateCurrentUser({ ...session.user, email: response.data.data.email, email_verified: false });
      setDigits(Array(6).fill(''));
      setCooldown(response.data.data.cooldown_seconds || 0);
      setEditingEmail(false);
      setNewEmail('');
      setNotice(t('emailOtp.emailChanged'));
    } catch (reason) {
      if (reason.response?.data?.email) {
        updateCurrentUser({ ...session.user, email: reason.response.data.email, email_verified: false });
        setDigits(Array(6).fill(''));
        setCooldown(reason.response.data.retry_after || 0);
        setEditingEmail(false);
        setNotice(t('emailOtp.emailChangedSendFailed'));
      } else if (reason.response?.status === 422) {
        setEmailError(t('emailOtp.emailUnavailable'));
      } else {
        setEmailError(t('emailOtp.changeEmailError'));
      }
    } finally {
      setChangingEmail(false);
    }
  }

  if (session?.user?.email_verified !== false) return <Navigate to={dashboardPath(session.role)} replace />;

  return <main id="main-content" className="mx-auto w-full max-w-7xl min-w-0 px-4 py-8 sm:px-6 lg:px-8">
    <section className="surface-card mx-auto w-full max-w-md min-w-0 space-y-6">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2B362E]/10 text-[#2B362E]"><MailCheck className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" /></div>
      <div className="space-y-2"><h1 className="font-display text-2xl font-semibold text-[#2B362E]">{t('emailOtp.title')}</h1><p className="break-words text-sm leading-relaxed text-[#1C221E]/75">{t('emailOtp.intro')} <bdi dir="ltr" className="font-semibold">{session.user.email}</bdi></p><button type="button" onClick={() => { setEditingEmail((value) => !value); setNewEmail(''); setEmailError(''); }} className="text-sm font-medium text-[#2B362E] underline underline-offset-4 transition-colors hover:text-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" aria-expanded={editingEmail}>{t('emailOtp.changeEmail')}</button></div>
      {editingEmail && <form onSubmit={changeEmail} noValidate className="space-y-4 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-6">
        <FormField type="email" dir="ltr" autoComplete="email" label={t('emailOtp.newEmail')} value={newEmail} onChange={(event) => { setNewEmail(event.target.value); setEmailError(''); }} error={emailError} required />
        <Button type="submit" loading={changingEmail} disabled={verifying || sending}>{t('emailOtp.saveAndSend')}</Button>
      </form>}
      <form onSubmit={verify} className="space-y-4" noValidate>
        <div role="group" aria-labelledby="email-otp-label" aria-describedby={error ? 'email-otp-error' : undefined}>
          <p id="email-otp-label" className="mb-2 text-sm font-medium text-[#1C221E]">{t('emailOtp.code')}</p>
          <div dir="ltr" className="grid min-w-0 grid-cols-6 gap-2">
            {digits.map((digit, index) => <input
              key={index}
              ref={(node) => { digitInputs.current[index] = node; }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              aria-label={t('emailOtp.digit', { number: index + 1 })}
              aria-invalid={Boolean(error)}
              required
              value={digit}
              onChange={(event) => changeDigit(event, index)}
              onFocus={(event) => event.target.select()}
              onKeyDown={(event) => handleKeyDown(event, index)}
              onPaste={(event) => { event.preventDefault(); distributeDigits(event.clipboardData.getData('text'), index); }}
              className={`h-10 w-full min-w-0 rounded-lg border bg-white p-0 text-center text-lg font-semibold tabular-nums text-[#1C221E] transition-colors duration-150 focus:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 ${error ? 'border-[#B91C1C]' : 'border-[#E5E2D9]'}`}
            />)}
          </div>
          {error && <p id="email-otp-error" role="alert" className="mt-2 text-sm text-[#B91C1C]">{error}</p>}
        </div>
        {notice && <p role="status" className="text-sm text-[#15803D]">{notice}</p>}
        <Button type="submit" loading={verifying} className="w-full">{t('emailOtp.verify')}</Button>
      </form>
      <div className="flex min-w-0 flex-wrap items-center gap-3"><Button variant="secondary" onClick={sendCode} loading={sending} disabled={cooldown > 0}>{t('emailOtp.resend')}</Button>{cooldown > 0 && <span className="text-sm tabular-nums text-[#1C221E]/70" role="status">{t('emailOtp.cooldownBefore')} <bdi dir="ltr">{cooldown}</bdi> {t('emailOtp.cooldownAfter')}</span>}</div>
    </section>
  </main>;
}
