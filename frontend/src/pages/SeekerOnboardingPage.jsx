import { FilePenLine, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import IconBadge from '../components/IconBadge';
import { useAuth } from '../context/AuthContext';

export default function SeekerOnboardingPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  function choose(path) {
    if (path === '/seeker/dashboard') {
      try { localStorage.setItem(`careerhub:seeker-onboarding:${user.id}`, 'seen'); } catch { /* Continue without storage. */ }
    }
    navigate(path);
  }

  return <div className="mx-auto max-w-4xl min-w-0 space-y-6">
    <header className="text-center">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#A37E5E]">{t('seeker.onboarding.step')}</p>
      <h1 className="mt-2 section-title">{t('seeker.onboarding.title')}</h1>
      <p className="mx-auto mt-2 max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('seeker.onboarding.intro')}</p>
    </header>
    <div className="grid min-w-0 gap-6 md:grid-cols-2">
      <section className="surface-card flex min-w-0 flex-col justify-between gap-6">
        <div className="space-y-4">
          <IconBadge icon={Sparkles} tone="bronze" large />
          <div>
            <h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.onboarding.aiFill')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('seeker.onboarding.aiFillBody')}</p>
          </div>
        </div>
        <Button className="w-full" onClick={() => choose('/seeker/cv-builder?mode=upload')}>{t('seeker.onboarding.aiFill')}</Button>
      </section>
      <section className="surface-card flex min-w-0 flex-col justify-between gap-6">
        <div className="space-y-4">
          <IconBadge icon={FilePenLine} large />
          <div>
            <h2 className="text-lg font-semibold text-[#2B362E]">{t('seeker.onboarding.manualFill')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('seeker.onboarding.manualFillBody')}</p>
          </div>
        </div>
        <Button variant="secondary" className="w-full" onClick={() => choose('/seeker/cv-manual')}>{t('seeker.onboarding.manualFill')}</Button>
      </section>
    </div>
    <div className="text-center"><button type="button" className="h-10 rounded-lg px-4 text-sm text-[#2B362E] underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-[#A37E5E]" onClick={() => choose('/seeker/dashboard')}>{t('seeker.onboarding.skip')}</button></div>
  </div>;
}
