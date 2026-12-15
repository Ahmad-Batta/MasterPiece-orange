import { BookOpen, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import laptopLearningWorkspace from '../assets/laptop-learning-workspace.jpg';

export default function AuthVisualPanel({ fixedHeight = false }) {
  const { t } = useTranslation();

  return (
    <aside className={`relative hidden min-h-[36rem] flex-col justify-end overflow-hidden bg-[#2B362E] text-[#FAF9F5] lg:flex ${fixedHeight ? 'lg:h-[calc(100svh-8rem)] lg:self-start' : ''}`}>
      <img className="absolute inset-x-0 top-0 h-[calc(100svh-8rem)] min-h-[36rem] w-full object-cover object-center" src={laptopLearningWorkspace} alt="" aria-hidden="true" loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100svh-8rem)] min-h-[36rem] bg-[linear-gradient(180deg,rgba(43,54,46,0.20)_0%,rgba(43,54,46,0.65)_42%,rgba(22,29,25,0.96)_100%)]" aria-hidden="true" />
      <div className="relative flex w-full flex-col p-8 xl:p-12">
        <div className="max-w-lg">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wide text-[#FAF9F5] backdrop-blur-md">
            <Sparkles className="h-4 w-4 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />{t('auth.visualEyebrow')}
          </span>
          <h2 className="font-display text-3xl font-semibold leading-snug text-[#FAF9F5] xl:text-4xl">{t('auth.visualTitle')}</h2>
          <p className="mt-4 max-w-prose text-sm leading-relaxed text-[#FAF9F5]/90 xl:text-base">{t('auth.visualBody')}</p>
        </div>
        <div className="mt-8 max-w-sm border-t border-white/25 pt-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/10"><BookOpen className="h-5 w-5 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /></span>
            <div>
              <p className="text-xs font-medium tracking-wide text-[#FAF9F5]/80">{t('auth.visualCardEyebrow')}</p>
              <p className="mt-2 text-sm font-semibold text-[#FAF9F5]">{t('auth.visualCardTitle')}</p>
            </div>
          </div>
          <p className="mt-4 border-t border-white/15 pt-4 text-sm leading-relaxed text-[#FAF9F5]/90">{t('auth.visualCardBody')}</p>
        </div>
      </div>
    </aside>
  );
}
