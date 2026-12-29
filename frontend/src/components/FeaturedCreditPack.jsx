import { displayNumber, displayDigits } from '../utils/displayFormat';
import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const packCredits = 5;
const packPrice = '10 JOD';

export function FeaturedPackLabel({ credits }) {
  const { t, i18n } = useTranslation();

  return (
    <span className="min-w-0 whitespace-normal leading-relaxed">
      {t(credits !== null && credits <= 1 ? 'provider.featureRenew' : 'provider.featureBuy')} <bdi dir="ltr">{displayNumber(packCredits, i18n.language)}</bdi> {t('provider.featureCreditsUnit')}: <bdi dir="ltr">{displayDigits(packPrice, i18n.language)}</bdi>
    </span>
  );
}

export default function FeaturedCreditPack({ credits, children, compact = false }) {
  const { t, i18n } = useTranslation();
  const Heading = compact ? 'h2' : 'h3';

  return (
    <section aria-label={t('provider.featureTitle')} className={compact ? 'surface-card grid min-w-0 items-center gap-4 py-4 xl:grid-cols-2' : 'min-w-0 space-y-4'}>
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F5EFEA] text-[#A37E5E]">
          <Sparkles className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <Heading className="text-base font-semibold text-[#2B362E]">{t('provider.featureTitle')}</Heading>
          <p className="mt-1 text-sm leading-relaxed text-[#1C221E]/75">{t('provider.featureHint')}</p>
        </div>
      </div>
      <div className={compact ? 'flex min-w-0 flex-wrap items-center justify-between gap-3' : 'grid grid-cols-2 gap-3 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-4'}>
        <div className="min-w-0">
          <p className="text-xs font-medium leading-relaxed text-[#1C221E]/75">{t('provider.featureCreditsBalance')}</p>
          <bdi dir="ltr" className="text-2xl font-semibold tabular-nums text-[#2B362E]">{displayNumber(credits, i18n.language)}</bdi>
        </div>
        {compact ? children : (
          <div className="min-w-0 border-s border-[#E5E2D9] ps-4">
            <p className="text-xs font-medium leading-relaxed text-[#1C221E]/75">{t('provider.featurePack')}</p>
            <p className="text-base font-semibold tabular-nums text-[#2B362E]">
              <bdi dir="ltr">{displayNumber(packCredits, i18n.language)}</bdi> · <bdi dir="ltr">{displayDigits(packPrice, i18n.language)}</bdi>
            </p>
          </div>
        )}
      </div>
      {!compact && children}
    </section>
  );
}
