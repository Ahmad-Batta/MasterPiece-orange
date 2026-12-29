import { displayNumber } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { getApiData } from '../utils/apiResponse';
import Button from './Button';
import ModalShell from './ModalShell';

export default function InterviewPrepPanel({ opportunityId, role, onClose }) {
  const { t, i18n } = useTranslation();
  const language = i18n.language === 'ar' ? 'ar' : 'en';
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState(Array(6).fill(''));
  const [current, setCurrent] = useState(0);
  const [result, setResult] = useState(null);
  const [source, setSource] = useState(null);
  const [access, setAccess] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(role === 'seeker');
  const [generating, setGenerating] = useState(false);
  const [passRequired, setPassRequired] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'seeker') return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    async function loadPractice() {
      try {
        const account = getApiData(await api.get('/me', { signal: controller.signal }));
        if (controller.signal.aborted) return;
        setAccess(account.user?.interview_prep || null);
      } catch (reason) {
        if (controller.signal.aborted) return;
        setError(t('interviewPrep.loadError'));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadPractice();
    return () => controller.abort();
  }, [opportunityId, role, t, attempt]);

  async function startPractice() {
    if (generating) return;
    setGenerating(true);
    setPassRequired(false);
    setError('');
    try {
      const response = await api.post(`/jobs/${opportunityId}/interview-prep/generate`);
      const data = getApiData(response);
      setQuestions(data.questions || []);
      setSource(data.source);
      setAccess({ free_uses_remaining: data.free_uses_remaining, access_active: data.access_active, access_expires_at: data.access_expires_at });
    } catch (reason) {
      if (reason.response?.data?.code === 'SUBSCRIPTION_REQUIRED') {
        setAccess({ free_uses_remaining: 0, access_active: false });
        setPassRequired(true);
        setError(t('interviewPrep.passRequired'));
      } else {
        setError(t('interviewPrep.loadError'));
      }
    } finally {
      setGenerating(false);
    }
  }

  useEffect(() => {
    const refresh = () => setAttempt((value) => value + 1);
    window.addEventListener('careerhub:billing-updated', refresh);
    return () => window.removeEventListener('careerhub:billing-updated', refresh);
  }, []);

  async function evaluate() {
    setEvaluating(true);
    setError('');
    try {
      const submittedAnswers = questions.map((question, index) => ({ id: question.id, answer: answers[index] }));
      const response = await api.post(`/jobs/${opportunityId}/interview-prep/evaluate`, { answers: submittedAnswers });
      setResult(getApiData(response));
    } catch {
      setError(t('interviewPrep.evaluateError'));
    } finally {
      setEvaluating(false);
    }
  }

  function updateAnswer(value) {
    const next = [...answers];
    next[current] = value;
    setAnswers(next);
    setResult(null);
  }

  function openBilling() {
    onClose();
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent('careerhub:open-billing', {
        detail: { planSlug: 'student-interview-30-day' },
      }));
    }, 0);
  }

  const sessionOpen = questions.length === 6;
  const question = questions[current];

  return <ModalShell onClose={onClose} className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B362E]/70 p-4" >
    <section role="dialog" aria-modal="true" aria-labelledby="interview-prep-title" className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E5E2D9] bg-white p-4 shadow-sm sm:p-6" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <div className="flex items-start justify-between gap-4">
        <div><h2 id="interview-prep-title" className="text-xl font-semibold text-[#2B362E]">{t('interviewPrep.title')}</h2><p className="mt-2 text-sm text-[#1C221E]/75">{t('interviewPrep.intro')}</p></div>
        <button type="button" onClick={onClose} aria-label={t('common.close')} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]"><X className="h-4 w-4" strokeWidth={1.75} /></button>
      </div>

      {role === 'seeker' && !loading && !sessionOpen && access && <div className="mt-4 space-y-3">
        <p className="rounded-lg border border-[#E6D7C8] bg-[#F5EFEA] px-3 py-2 text-sm text-[#2B362E]" role="status">
          {access.access_active ? t('interviewPrep.passActive') : access.free_uses_remaining > 0 ? t('interviewPrep.freeRemaining') : t('interviewPrep.freeUsed')}
        </p>
        {passRequired && !access.access_active && <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-4">
          <h3 className="font-semibold text-[#2B362E]">{t('interviewPrep.passTitle')}</h3>
            <p className="mt-2 text-xl font-semibold tabular-nums text-[#2B362E]"><bdi dir="ltr">{displayNumber(5, language, 2)} JOD</bdi> {t('interviewPrep.passPeriod')} <bdi dir="ltr">{displayNumber(30, language)}</bdi> {t('interviewPrep.days')}</p>
          <p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('interviewPrep.passDetails')}</p>
          <Button className="mt-4" onClick={openBilling}>{t('interviewPrep.upgrade')}</Button>
        </div>}
      </div>}

      {role !== 'seeker' ? <div className="mt-8 space-y-4"><p>{t('interviewPrep.signIn')}</p><Link to="/login" className="button-primary inline-flex">{t('interviewPrep.signInButton')}</Link></div>
        : loading ? <div className="mt-8 h-48 animate-pulse rounded-lg bg-[#E5E2D9]/60" role="status" aria-label={t('common.loading')} />
          : !sessionOpen ? <div className="mt-8 space-y-4">
            {error && <p role="alert" className="text-sm text-[#B91C1C]">{error}</p>}
            {!access && <Button variant="secondary" onClick={() => setAttempt((value) => value + 1)}>{t('common.retry')}</Button>}
            {access && <Button variant={access.free_uses_remaining === 0 && !access.access_active ? 'secondary' : 'primary'} loading={generating} onClick={startPractice}>
              {t(access.free_uses_remaining === 0 && !access.access_active ? 'interviewPrep.reopen' : 'interviewPrep.start')}
            </Button>}
          </div>
            : <div className="mt-8 space-y-6">
              {source === 'fallback' && <p className="rounded-lg border border-[#E6D7C8] bg-[#F5EFEA] px-4 py-3 text-sm text-[#8E6B4D]">{t('interviewPrep.fallbackNote')}</p>}
              {result && <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-6" aria-live="polite">
                <h3 className="text-lg font-semibold text-[#2B362E]">{t('interviewPrep.resultTitle')}</h3>
                <p className="mt-3 text-2xl font-semibold tabular-nums text-[#2B362E]">{t('interviewPrep.score', { score: result.readiness_score })}</p>
                <p className="mt-2 text-sm text-[#1C221E]/75">{t('interviewPrep.scoreNote')}</p>
                {result.strengths?.length > 0 && <div className="mt-6"><h4 className="font-semibold">{t('interviewPrep.strengths')}</h4><ul className="mt-2 list-disc space-y-2 ps-6 text-sm">{result.strengths.map((item, index) => <li key={index}>{item[language]}</li>)}</ul></div>}
                <div className="mt-6"><h4 className="font-semibold">{t('interviewPrep.tips')}</h4><ul className="mt-2 list-disc space-y-2 ps-6 text-sm">{result.improvement_tips?.map((item, index) => <li key={index}>{item[language]}</li>)}</ul></div>
              </div>}

              <div className="flex items-center justify-between gap-4"><h3 className="text-base font-semibold text-[#2B362E]">{t('interviewPrep.questionNumber', { current: current + 1, total: 6 })}</h3><bdi dir="ltr" className="tabular-nums text-sm text-[#1C221E]/70">{displayNumber(current + 1, language)} / {displayNumber(questions.length, language)}</bdi></div>
              <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-6">
                <p className="font-semibold leading-relaxed"><bdi>{question.question[language]}</bdi></p>
                <p className="mt-4 text-sm leading-relaxed text-[#1C221E]/75" dir="auto"><strong>{t('interviewPrep.hint')}:</strong> {question.hint[language]}</p>
              </div>
              <div><label htmlFor="interview-answer" className="mb-2 block text-sm font-medium">{t('interviewPrep.yourAnswer')}</label><textarea id="interview-answer" rows={5} maxLength={3000} value={answers[current]} onChange={(event) => updateAnswer(event.target.value)} dir="auto" className="w-full rounded-lg border border-[#E5E2D9] bg-white px-4 py-3 text-sm text-[#1C221E] focus:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" placeholder={t('interviewPrep.answerPlaceholder')} /></div>
              {result && <div className="space-y-3 rounded-xl border border-[#E5E2D9] bg-white p-6"><h4 className="font-semibold text-[#2B362E]">{t('interviewPrep.feedback')}</h4><p className="text-sm">{result.feedback?.[current]?.message?.[language]}</p><p className="text-sm font-medium tabular-nums">{t('interviewPrep.questionScore', { score: result.feedback?.[current]?.score })}</p><h4 className="pt-2 font-semibold text-[#2B362E]">{t('interviewPrep.sampleAnswer')}</h4><p className="text-sm leading-relaxed"><bdi>{question.sample_answer[language]}</bdi></p></div>}
              {error && <p role="alert" className="text-sm text-[#B91C1C]">{error}</p>}
              <div className="flex flex-wrap gap-4 border-t border-[#E5E2D9] pt-6">
                <Button variant="secondary" disabled={current === 0} onClick={() => setCurrent(current - 1)}>{t('interviewPrep.previous')}</Button>
                {current < 5 ? <Button onClick={() => setCurrent(current + 1)}>{t('interviewPrep.next')}</Button> : !result && <Button loading={evaluating} onClick={evaluate}>{t('interviewPrep.evaluate')}</Button>}
              </div>
            </div>}
    </section>
  </ModalShell>;
}
