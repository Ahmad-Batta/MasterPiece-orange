import { displayNumber } from '../utils/displayFormat';
import { useEffect, useRef, useState } from 'react';
import { MailCheck, PencilLine, RefreshCw, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import Button from '../components/Button';
import FormField from '../components/FormField';
import AuthLayout from '../components/AuthLayout';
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
      setNotice('emailOtp.sent');
    } catch (reason) {
      setCooldown(reason.response?.data?.retry_after || 0);
      if (reason.response?.data?.code === 'MAIL_NOT_CONFIGURED') setError('emailOtp.mailNotConfigured');
      else if (reason.response?.status === 429) setError('emailOtp.wait');
      else setError('emailOtp.sendError');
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
    if (!/^\d{6}$/.test(code)) { setError('emailOtp.codeInvalid'); return; }
    setVerifying(true);
    setError('');
    try {
      await api.post('/auth/email-otp/verify', { code });
      updateCurrentUser({ ...session.user, email_verified: true });
      navigate(location.state?.next || dashboardPath(session.role), { replace: true });
    } catch {
      setError('emailOtp.codeIncorrect');
    } finally {
      setVerifying(false);
    }
  }

  async function changeEmail(event) {
    event.preventDefault();
    if (changingEmail) return;
    const email = newEmail.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setEmailError('validation.email');
      return;
    }
    if (email === session.user.email.toLowerCase()) {
      setEmailError('emailOtp.differentEmail');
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
      setNotice('emailOtp.emailChanged');
    } catch (reason) {
      if (reason.response?.data?.email) {
        updateCurrentUser({ ...session.user, email: reason.response.data.email, email_verified: false });
        setDigits(Array(6).fill(''));
        setCooldown(reason.response.data.retry_after || 0);
        setEditingEmail(false);
        setNotice('emailOtp.emailChangedSendFailed');
      } else if (reason.response?.status === 422) {
        setEmailError('emailOtp.emailUnavailable');
      } else {
        setEmailError('emailOtp.changeEmailError');
      }
    } finally {
      setChangingEmail(false);
    }
  }

  if (session?.user?.email_verified !== false) return <Navigate to={dashboardPath(session.role)} replace />;

  return <AuthLayout>
    <div className="w-full min-w-0 space-y-5">
      <header className="text-start">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2B362E]/10 text-[#2B362E]"><MailCheck className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></div>
        <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-[#2B362E] sm:text-4xl">{t('emailOtp.title')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75 sm:text-base">{t('emailOtp.intro')}</p>
        <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-x-3 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] px-4 py-2 text-sm">
          <span className="min-w-0 break-all font-semibold text-[#2B362E]"><bdi dir="ltr">{session.user.email}</bdi></span>
          <button type="button" onClick={() => { setEditingEmail((value) => !value); setNewEmail(''); setEmailError(''); }} className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[#2B362E] underline underline-offset-4 transition-colors hover:text-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" aria-expanded={editingEmail}>
            <PencilLine className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            {t('emailOtp.changeEmail')}
          </button>
        </div>
      </header>
      {editingEmail && <form onSubmit={changeEmail} noValidate className="space-y-4 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-4">
        <FormField inputClassName={i18n.dir() === 'rtl' ? 'h-12 text-end' : 'h-12 text-start'} type="email" dir="ltr" autoComplete="email" label={t('emailOtp.newEmail')} value={newEmail} onChange={(event) => { setNewEmail(event.target.value); setEmailError(''); }} error={emailError && t(emailError)} required />
        <Button type="submit" className="min-h-10 w-full whitespace-normal" loading={changingEmail} disabled={verifying || sending}>{t('emailOtp.saveAndSend')}</Button>
      </form>}
      <form onSubmit={verify} className="space-y-4" noValidate>
        <div role="group" aria-labelledby="email-otp-label" aria-describedby={error ? 'email-otp-error' : undefined}>
          <p id="email-otp-label" className="mb-2 text-sm font-medium text-[#1C221E]">{t('emailOtp.code')}</p>
          <div dir="ltr" className="grid min-w-0 grid-cols-6 gap-1 sm:gap-2">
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
              className={`h-12 w-full min-w-0 rounded-lg border bg-[#FAF9F5] focus:bg-white p-0 text-center text-lg font-semibold tabular-nums text-[#1C221E] transition-colors duration-150 focus:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 ${error ? 'border-[#B91C1C]' : 'border-[#E5E2D9]'}`}
            />)}
          </div>
          {error && <p id="email-otp-error" role="alert" className="mt-2 text-sm text-[#B91C1C]">{t(error)}</p>}
        </div>
        {notice && <p role="status" className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-sm text-[#15803D]">{t(notice)}</p>}
        <Button type="submit" loading={verifying} className="h-12 w-full">
          {!verifying && <ShieldCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
          {t('emailOtp.verify')}
        </Button>
      </form>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-[#E5E2D9] pt-4">
        <Button variant="secondary" onClick={sendCode} loading={sending} disabled={cooldown > 0}>
          {!sending && <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
          {t('emailOtp.resend')}
        </Button>
        {cooldown > 0 && <span className="text-sm tabular-nums text-[#1C221E]/70" role="status">{t('emailOtp.cooldownBefore')} <bdi dir="ltr">{displayNumber(cooldown, i18n.language)}</bdi> {t('emailOtp.cooldownAfter')}</span>}
      </div>
    </div>
  </AuthLayout>;
}
