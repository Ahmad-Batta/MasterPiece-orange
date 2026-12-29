import { displayLocale } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { CalendarDays, ChartNoAxesCombined, Inbox, Star, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import Button from '../components/Button';
import CourseRating from '../components/CourseRating';
import IconBadge from '../components/IconBadge';
import InsightBars from '../components/InsightBars';
import { getApiData } from '../utils/apiResponse';

function Metric({ title, value, icon, hint }) {
  return (
    <article className="surface-card flex min-w-0 items-start gap-4">
      <IconBadge icon={icon} />
      <div className="min-w-0">
        <h3 className="metric-label text-sm text-[#1C221E]/75">{title}</h3>
        <strong className="block [overflow-wrap:anywhere] text-2xl tabular-nums text-[#2B362E]"><bdi dir="ltr">{value}</bdi></strong>
        {hint && <p className="mt-1 text-xs leading-6 text-[#1C221E]/70">{hint}</p>}
      </div>
    </article>
  );
}

function Trend({ title, points, monthly, number }) {
  const { t, i18n } = useTranslation();
  const maximum = Math.max(1, ...points.map((point) => point.count));
  const options = monthly ? { month: 'short', year: 'numeric' } : { month: 'short', day: 'numeric' };
  const dates = new Intl.DateTimeFormat(displayLocale(i18n.language), { ...options, timeZone: 'UTC' });

  return (
    <article className="surface-card min-w-0">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-[#1C221E]/70">{t(monthly ? 'companyAnalytics.monthly' : 'companyAnalytics.daily')}</p>
      <div className="mt-6 overflow-x-auto pb-2 focus-visible:ring-2 focus-visible:ring-[#A37E5E]" tabIndex={0} role="region" aria-label={title}>
        <ol className="flex gap-2">
          {points.map(({ date, count }) => (
            <li key={date} className="flex min-w-20 flex-1 flex-col items-center gap-2">
              <strong className="text-sm tabular-nums"><bdi dir="ltr">{number(count)}</bdi></strong>
              <div className="flex h-32 w-full max-w-12 items-end rounded-lg bg-[#FAF9F5]" aria-hidden="true">
                <div className="w-full rounded-lg bg-[#2B362E]" style={{ height: `${100 * count / maximum}%` }} />
              </div>
              <time dateTime={date} className="whitespace-nowrap text-xs tabular-nums">{dates.format(new Date(date))}</time>
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}

function CourseRatings({ courses }) {
  const { t } = useTranslation();
  return (
    <article className="surface-card min-w-0">
      <h2 className="text-lg font-semibold">{t('companyAnalytics.topRated')}</h2>
      {!courses.length ? <p className="mt-4 text-sm">{t('companyAnalytics.noReviews')}</p> : (
        <table className="mt-4 w-full table-fixed text-start text-sm">
          <thead className="text-[#1C221E]/70">
            <tr>
              <th className="w-1/2 py-2 text-start">{t('companyAnalytics.course')}</th>
              <th className="py-2 text-start">{t('companyAnalytics.rating')}</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course) => (
              <tr key={course.post_id} className="border-t border-[#E5E2D9]">
                <th scope="row" className="break-words py-3 pe-3 text-start font-medium"><bdi>{course.title}</bdi></th>
                <td className="py-3"><CourseRating course={course} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </article>
  );
}

export function AnalyticsResults({ data, period }) {
  const { t, i18n } = useTranslation();
  const numbers = new Intl.NumberFormat(displayLocale(i18n.language), { maximumFractionDigits: 2 });
  const number = (value) => numbers.format(value);
  const courses = data.provider_type === 'course_provider';
  const label = (key) => t(`companyAnalytics.${key}`);

  if (!data.provider_type) {
    return <Link className="surface-card block underline underline-offset-4 hover:text-[#A37E5E] focus-visible:ring-2 focus-visible:ring-[#A37E5E]" to="/company/profile">{label('untyped')}</Link>;
  }

  const popular = data.popular.map((post) => ({
    key: post.post_id,
    label: post.title,
    count: Number(post.total),
  }));

  const statuses = [];
  if (!courses && data.total > 0) {
    for (const [key, count] of Object.entries(data.statuses)) {
      const name = key === 'accepted' ? label('offerStatus') : t(`admin.insights.stages.${key}`);
      statuses.push({ key, label: name, count });
    }
  }

  const language = i18n.language === 'ar' ? 'name_ar' : 'name_en';
  function applicantRows(groups) {
    return groups.map((group) => ({
      key: group.id ?? 'unknown',
      label: group[language] || label('unknown'),
      count: Number(group.total),
    }));
  }

  let rate = label('noValue');
  if (!courses && data.offer_rate !== null) {
    rate = new Intl.NumberFormat(displayLocale(i18n.language), { style: 'percent', maximumFractionDigits: 2 }).format(data.offer_rate / 100);
  }

  return (
    <div className="min-w-0 space-y-8">
      <section className="surface-card flex flex-wrap items-center gap-6">
        <h2 className="me-auto text-lg font-semibold">{label('current')}</h2>
        <p>{label(courses ? 'activeCourses' : 'activeTraining')} <strong className="ms-2 tabular-nums"><bdi dir="ltr">{number(data.active)}</bdi></strong></p>
        <p>{label(courses ? 'closedCourses' : 'closedTraining')} <strong className="ms-2 tabular-nums"><bdi dir="ltr">{number(data.closed)}</bdi></strong></p>
      </section>

      <section>
        <h2 className="text-xl font-semibold">{label('activity')}</h2>
        <p className="mt-1 text-sm text-[#1C221E]/75">{label(courses ? 'coursesHint' : 'trainingHint')}</p>
        <div className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          <Metric title={label(courses ? 'enrollments' : 'applications')} value={number(data.total)} icon={Users} />
          {courses ? (
            <>
              <Metric title={label('reviews')} value={number(data.reviews_count)} icon={Star} />
              <Metric title={label('average')} value={data.average_rating === null ? label('noValue') : number(data.average_rating)} icon={Star} />
            </>
          ) : (
            <Metric title={label('offerRate')} value={rate} icon={ChartNoAxesCombined} hint={label('formula')} />
          )}
        </div>
      </section>

      {data.total === 0 ? (
        <div className="surface-card text-center">
          <Inbox className="mx-auto mb-4 h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
          <p>{label(courses ? 'emptyCourses' : 'emptyTraining')}</p>
        </div>
      ) : (
        <Trend title={label(courses ? 'enrollmentTrend' : 'applicationTrend')} points={data.trend} monthly={period === 'all'} number={number} />
      )}

      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        {popular.length > 0 && <InsightBars title={label(courses ? 'popularCourses' : 'popularTraining')} subtitle={label(courses ? 'enrollments' : 'applications')} rows={popular} number={number} />}
        {courses && <CourseRatings courses={data.highest_rated} />}
        {!courses && data.total > 0 && (
          <>
            <InsightBars title={label('status')} subtitle={label('applications')} rows={statuses} number={number} />
            <InsightBars title={label('major')} subtitle={label('unique')} rows={applicantRows(data.majors)} number={number} />
            <InsightBars title={label('path')} subtitle={label('unique')} rows={applicantRows(data.paths)} number={number} />
          </>
        )}
      </div>
    </div>
  );
}

export default function CompanyAnalyticsPage() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState('30');
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    api.get('/company/analytics', { params: { period }, signal })
      .then((response) => {
        if (!signal.aborted) setData(getApiData(response));
      })
      .catch(() => {
        if (!signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [period, retry]);

  function changePeriod(event) {
    setData(null);
    setError(false);
    setPeriod(event.target.value);
  }

  let title = t('companyAnalytics.title');
  if (data?.provider_type === 'course_provider') title = t('companyAnalytics.courses');
  if (data?.provider_type === 'internship_provider') title = t('companyAnalytics.training');

  return (
    <section className="min-w-0 space-y-8 text-[#2B362E]">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <IconBadge icon={ChartNoAxesCombined} />
          <h1 className="section-title">{title}</h1>
        </div>
        <label className="flex w-full flex-col gap-2 text-sm font-medium sm:w-auto">
          <span className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('companyAnalytics.period')}</span>
          <select className="control-input h-10 sm:min-w-48" value={period} onChange={changePeriod}>
            <option value="7">{t('companyAnalytics.days', { days: 7 })}</option>
            <option value="30">{t('companyAnalytics.daysLong', { days: 30 })}</option>
            <option value="90">{t('companyAnalytics.daysLong', { days: 90 })}</option>
            <option value="all">{t('companyAnalytics.all')}</option>
          </select>
        </label>
      </header>

      {error ? (
        <div className="surface-card" role="alert">
          <p>{t('companyAnalytics.error')}</p>
          <Button className="mt-4" onClick={() => {
            setError(false);
            setRetry(retry + 1);
          }}>
            {t('common.retry')}
          </Button>
        </div>
      ) : data ? (
        <AnalyticsResults data={data} period={period} />
      ) : (
        <div className="space-y-6" role="status" aria-label={t('companyAnalytics.loading')}>
          <div className="state-skeleton h-24" />
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="state-skeleton h-32" />
            <div className="state-skeleton h-32" />
          </div>
          <div className="state-skeleton h-72" />
        </div>
      )}
    </section>
  );
}
