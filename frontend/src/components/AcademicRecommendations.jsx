import { useEffect, useState } from 'react';
import { BookOpen, BriefcaseBusiness } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import Button from './Button';
import { getApiData } from '../utils/apiResponse';

const groups = ['eligible_now', 'locked_prerequisite', 'already_completed'];

export default function AcademicRecommendations() {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    setNeedsProfile(false);
    api.get('/seeker/elective-recommendations', { signal: controller.signal })
      .then((response) => { if (!controller.signal.aborted) setData(getApiData(response)); })
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        if (requestError.response?.status === 422) setNeedsProfile(true);
        else setError(true);
      }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  const name = (item) => i18n.language === 'ar' ? item.name_ar : item.name_en;
  return <section className="space-y-6" aria-labelledby="academic-recommendations-title">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 id="academic-recommendations-title" className="section-title">{t('academic.recommendationsTitle')}</h2><p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('academic.recommendationsHint')}</p></div><Link className="button-primary" to="/seeker/profile">{t('academic.openPlan')}</Link></div>
    {loading ? <div className="grid gap-6 md:grid-cols-2" aria-busy="true" aria-label={t('common.loading')}><div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" /><div className="surface-card h-56 animate-pulse bg-[#E5E2D9]/60" /></div>
      : needsProfile ? <div className="surface-card flex flex-col items-center gap-4 text-center"><BookOpen className="h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h3 className="text-lg font-semibold">{t('academic.setupTitle')}</h3><p className="text-sm">{t('academic.setupHint')}</p><Link className="button-primary" to="/seeker/profile">{t('academic.openPlan')}</Link></div>
        : error ? <div className="surface-card space-y-4"><p role="alert">{t('academic.recommendationsError')}</p><Button onClick={() => setAttempt(attempt + 1)}>{t('seeker.retry')}</Button></div>
          : <>
            <div className="grid gap-6 lg:grid-cols-3">{groups.map((key) => <div key={key} className="surface-card space-y-4"><h3 className="text-lg font-semibold text-[#2B362E]">{t(`academic.groups.${key}`)}</h3>{data?.electives?.[key]?.length ? <ul className="space-y-4">{data.electives[key].map((item) => <li key={item.code} className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-4"><h4 className="font-semibold" dir="auto">{name(item)}</h4><p className="mt-1 text-xs text-[#1C221E]/70" dir="auto">{item.code}</p>{item.missing_prerequisite_codes?.length > 0 && <p className="mt-2 text-sm text-[#8E6B4D]">{t('academic.missingPrerequisites', { codes: item.missing_prerequisite_codes.join(', ') })}</p>}{item.missing_credit_hours != null && <p className="mt-2 text-sm tabular-nums text-[#8E6B4D]">{t('academic.missingHours', { hours: item.missing_credit_hours })}</p>}</li>)}</ul> : <p className="text-sm text-[#1C221E]/70">{t('academic.emptyGroup')}</p>}</div>)}</div>
            <div className="flex justify-end"><Link className="button-primary" to="/seeker/jobs">{t('academic.exploreOpportunities')}</Link></div>
            <div className="grid gap-6 lg:grid-cols-2"><OpportunityList title={t('academic.internships')} items={data?.internships} icon={BriefcaseBusiness} t={t} /><OpportunityList title={t('academic.lowCostCourses')} items={data?.low_cost_courses} icon={BookOpen} t={t} /></div>
          </>}
  </section>;
}

function OpportunityList({ title, items, icon: Icon, t }) {
  return <div className="surface-card space-y-4"><div className="flex items-center gap-3"><Icon className="h-5 w-5 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h3 className="text-lg font-semibold text-[#2B362E]">{title}</h3></div><p className="text-xs text-[#1C221E]/70">{t('academic.providerNote')}</p>{items?.length ? <ul className="space-y-4">{items.map((item) => <li key={item.id} className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-4"><h4 className="font-semibold" dir="auto">{item.title}</h4><p className="mt-1 text-sm text-[#1C221E]/75" dir="auto">{item.company?.name}</p>{item.location && <p className="mt-1 text-sm text-[#1C221E]/75" dir="auto">{item.location}</p>}{item.internship_duration_weeks && <p className="mt-2 text-sm tabular-nums">{t('academic.duration', { weeks: item.internship_duration_weeks })}</p>}{item.course_fee_amount != null && <p className="mt-2 text-sm tabular-nums">{Number(item.course_fee_amount) === 0 ? t('academic.free') : t('academic.fee', { amount: item.course_fee_amount, currency: item.course_fee_currency })}</p>}{(item.internship_details || item.course_details) && <p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75" dir="auto">{item.internship_details || item.course_details}</p>}</li>)}</ul> : <p className="text-sm text-[#1C221E]/70">{t('academic.emptyOpportunities')}</p>}</div>;
}
