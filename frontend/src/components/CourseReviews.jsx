import { displayLocale, displayDate } from '../utils/displayFormat';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BadgeCheck, MessageSquareText, Pencil, PenLine, Star, Trash2 } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import Button from './Button';
import FormField from './FormField';
import { useConfirm } from './ConfirmProvider';
import PaginationBar from './PaginationBar';
import ProfileAvatar from './ProfileAvatar';
import StatusPill from './StatusPill';

const stars = [1, 2, 3, 4, 5];
const commentLimit = 1000;

function RatingStars({ rating, large = false }) {
  const { t } = useTranslation();
  const size = large ? 'h-6 w-6' : 'h-4 w-4';
  return <span role="img" aria-label={t('reviews.stars', { value: rating })} className="inline-flex gap-1">
    {stars.map((value) => {
      const fraction = Math.min(1, Math.max(0, rating - value + 1));
      return <span key={value} aria-hidden="true" className="relative">
        <Star strokeWidth={1.75} className={size + ' text-[#1C221E]/25'} />
        <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: fraction * 100 + '%' }}>
          <Star strokeWidth={1.75} className={size + ' absolute start-0 top-0 fill-current text-[#A37E5E]'} />
        </span>
      </span>;
    })}
  </span>;
}

function RatingSummary({ data }) {
  const { t, i18n } = useTranslation();
  const numbers = new Intl.NumberFormat(displayLocale(i18n.language), { maximumFractionDigits: 2 });
  if (!data.reviews_count) return <div className="flex items-center justify-center gap-3 rounded-lg bg-[#FAF9F5] p-4">
    <MessageSquareText className="h-6 w-6 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
    <p className="font-medium">{t('reviews.empty')}</p>
  </div>;

  return <div className="grid items-center gap-4 rounded-lg bg-[#FAF9F5] p-4 tabular-nums sm:grid-cols-3 sm:gap-6">
    <div className="flex items-center justify-center gap-4 sm:flex-col sm:gap-2">
      <strong className="text-4xl font-semibold tracking-tight text-[#2B362E] sm:text-5xl" dir="ltr">
        {numbers.format(data.average_rating)}
      </strong>
      <div className="flex flex-col gap-1 sm:items-center">
        <RatingStars rating={data.average_rating} large />
        <p className="text-sm text-[#1C221E]/80">{t('reviews.total', { number: numbers.format(data.reviews_count) })}</p>
      </div>
    </div>
    <ul className="space-y-1 sm:col-span-2 sm:border-s sm:border-[#E5E2D9] sm:ps-6">
      {[5, 4, 3, 2, 1].map((value) => {
        const count = data.distribution[value];
        return <li key={value} className="flex items-center gap-3 text-sm">
          <span className="flex items-center gap-1" aria-label={t('reviews.stars', { value })}>
            <bdi className="min-w-4 text-center font-semibold" dir="ltr">{numbers.format(value)}</bdi>
            <Star className="h-4 w-4 fill-current text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5E2D9]" aria-hidden="true">
            <div className="h-full rounded-full bg-[#2B362E]" style={{ width: Math.min(100, count / data.reviews_count * 100) + '%' }} />
          </div>
          <span className="min-w-6 text-end text-[#1C221E]/75"><bdi dir="ltr">{numbers.format(count)}</bdi></span>
        </li>;
      })}
    </ul>
  </div>;
}

function ReviewText({ item, own = false, actions }) {
  const { t, i18n } = useTranslation();
  const name = own ? t('reviews.yours') : item.reviewer || t('reviews.student');
  const date = new Date(item.created_at);
  return <article className="min-w-0 space-y-3">
    <div className="flex flex-wrap items-center gap-3">
      {!own && <ProfileAvatar src={item.reviewer_image_url} name={item.reviewer} className="h-11 w-11 text-sm" />}
      <div className={own ? "min-w-0 grow space-y-1" : "min-w-0 flex-1 space-y-1"}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="min-w-0 break-words text-base font-semibold text-[#2B362E]"><bdi dir="auto">{name}</bdi></h3>
          {item.verified_enrollment && <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#2B362E]/80">
            <BadgeCheck className="h-4 w-4 text-[#2B362E]" strokeWidth={1.75} aria-hidden="true" />
            {t('reviews.verified')}
          </span>}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <RatingStars rating={item.rating} />
          {item.created_at && <time className="text-xs tabular-nums text-[#1C221E]/70" dateTime={item.created_at}>
            <bdi>{displayDate(item.created_at, i18n.language, { day: 'numeric', month: 'short', year: 'numeric' })}</bdi>
          </time>}
        </div>
      </div>
      {actions}
    </div>
    {item.comment && <p className="max-w-prose whitespace-pre-wrap break-words text-start text-sm leading-7 text-[#1C221E] sm:text-base sm:leading-7"><bdi dir="auto">{item.comment}</bdi></p>}
  </article>;
}

function StudentReview({ courseId, enrollmentVersion, onChange }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const { notify } = useToast();
  const [account, setAccount] = useState(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const url = `/seeker/courses/${courseId}/review`;

  useEffect(() => {
    const controller = new AbortController();
    setAccount(null);
    setError('');
    api.get(url, { signal: controller.signal }).then((response) => {
      if (controller.signal.aborted) return;
      const data = getApiData(response);
      setAccount(data);
      setEditing(false);
    }).catch(() => {
      if (!controller.signal.aborted) setError('loadError');
    });
    return () => controller.abort();
  }, [url, enrollmentVersion, attempt]);

  async function save(input) {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      if (account.review) await api.put(url, input);
      else await api.post(url, input);
      notify(t('reviews.saved'));
      setAttempt((value) => value + 1);
      onChange();
    } catch (failure) {
      const status = failure.response?.status;
      if (status === 409 || status === 403 || status === 404) {
        notify(t(status === 409 ? 'reviews.duplicate' : 'reviews.ineligible'), 'error');
        setAttempt((value) => value + 1);
        onChange();
      } else setError(status === 422 ? 'invalid' : 'saveError');
    } finally {
      setSaving(false);
    }
  }

  async function publishIdentity() {
    if (!await confirm(t('reviews.confirmIdentity'))) return;
    const { rating, comment } = account.review;
    await save({ rating, comment, share_profile: true });
  }

  async function remove() {
    if (!await confirm(t('reviews.deleteConfirm'))) return;
    setSaving(true);
    setError('');
    try {
      await api.delete(url);
      notify(t('reviews.deleted'));
      setAttempt((value) => value + 1);
      onChange();
    } catch {
      setError('saveError');
    } finally {
      setSaving(false);
    }
  }

  if (!account && error) return <Button variant="secondary" onClick={() => setAttempt(attempt + 1)}>{t('reviews.loadError')} · {t('common.retry')}</Button>;
  if (!account) return <div className="h-20 animate-pulse rounded-lg bg-[#E5E2D9]/60" role="status" aria-label={t('common.loading')} />;

  const review = account.review;
  if (editing && account.eligible) {
    return <ReviewForm review={review} saving={saving} error={error} onSave={save}
      onCancel={() => { setEditing(false); setError(''); }} />;
  }

  if (!review) {
    if (!account.eligible) return <p className="leading-7 text-[#1C221E]/75">{t('reviews.ineligible')}</p>;
    return <Button onClick={() => setEditing(true)}>
      <PenLine className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('reviews.write')}
    </Button>;
  }

  const actions = <div className="flex flex-wrap gap-2">
    {account.eligible && review.share_profile === false && <Button variant="secondary" disabled={saving} onClick={publishIdentity}>
      {t('reviews.publishIdentity')}
    </Button>}
    {account.eligible && <Button variant="secondary" disabled={saving} onClick={() => { setError(''); setEditing(true); }}>
      <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('common.edit')}
    </Button>}
    <Button variant="secondary" loading={saving} onClick={remove} aria-label={t('reviews.delete')}>
      <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('common.delete')}
    </Button>
  </div>;

  return <div className="space-y-2 rounded-lg border-s-4 border-[#A37E5E] bg-[#FAF9F5] p-4">
    <ReviewText item={review} own actions={actions} />
    {!review.is_visible && <p role="status" className="font-medium">{t('reviews.hiddenHint')}</p>}
    {!account.eligible && <p>{t('reviews.ineligible')}</p>}
    {review.share_profile === false && <p className="text-sm leading-7">{t('reviews.privateNotice')}</p>}
    {error === 'saveError' && <p role="alert">{t('reviews.saveError')}</p>}
  </div>;
}

function ReviewForm({ review, saving, error, onSave, onCancel }) {
  const { t, i18n } = useTranslation();
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? '');
  const [showRequired, setShowRequired] = useState(false);
  const numbers = new Intl.NumberFormat(displayLocale(i18n.language), { useGrouping: false });

  function submit(event) {
    event.preventDefault();
    if (!rating) {
      setShowRequired(true);
      return;
    }
    onSave({ rating, comment: comment.trim() || null });
  }

  return <form onSubmit={submit} className="space-y-4 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-4">
    {review && !review.is_visible && <p role="status" className="font-medium">{t('reviews.hiddenHint')}</p>}
    <fieldset disabled={saving} aria-invalid={showRequired}>
      <legend className="font-semibold">{t('reviews.yours')}</legend>
      <div className="flex flex-wrap items-center gap-1">
        {stars.map((value) => <button key={value} type="button" aria-label={t('reviews.stars', { value })}
          aria-pressed={rating === value} onClick={() => { setRating(value); setShowRequired(false); }}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-[#A37E5E] transition-colors hover:bg-[#A37E5E]/10 focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:opacity-50">
          <Star strokeWidth={1.75} aria-hidden="true" className={value <= rating ? 'h-7 w-7 fill-current' : 'h-7 w-7'} />
        </button>)}
        {rating > 0 && <bdi className="ms-2 font-bold tabular-nums" dir="ltr">{numbers.format(rating)} / {numbers.format(5)}</bdi>}
      </div>
      {showRequired && <p role="alert">{t('reviews.choose')}</p>}
    </fieldset>
    <div>
      <FormField as="textarea" label={t('reviews.comment')} rows={3} inputClassName="min-h-24 py-2 leading-7"
        maxLength={commentLimit} value={comment} onChange={(event) => setComment(event.target.value)}
        disabled={saving} error={error === 'invalid' ? t('reviews.invalid') : ''} />
      <p className="mt-1 text-end text-xs tabular-nums text-[#1C221E]/75"><bdi dir="ltr">{numbers.format(comment.length)} / {numbers.format(commentLimit)}</bdi></p>
    </div>
    <p className="text-sm font-medium leading-7 text-[#2B362E]">
      {t(review && !review.share_profile ? 'reviews.privateNotice' : 'reviews.publicNotice')}
    </p>
    {error === 'saveError' && <p role="alert">{t('reviews.saveError')}</p>}
    <div className="flex flex-wrap gap-3">
      <Button type="submit" loading={saving}>{t(review ? 'common.save' : 'reviews.submit')}</Button>
      <Button variant="secondary" disabled={saving} onClick={onCancel}>{t('common.cancel')}</Button>
    </div>
  </form>;
}

function ModerationFilters({ onFilter }) {
  const { t } = useTranslation();
  return <form className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(event) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const filters = {};
    for (const [key, value] of values) {
      if (value.trim()) filters[key] = value.trim();
    }
    onFilter(filters);
  }}>
    <FormField type="search" label={t('reviews.search')} name="search" maxLength={100} />
    <FormField type="number" min="1" label={t('reviews.courseId')} name="job_post_id" dir="ltr" />
    <FormField as="select" label={t('reviews.rating')} name="rating">
      <option value="">{t('reviews.all')}</option>
      {stars.map((value) => <option key={value} value={value}>{t('reviews.stars', { value })}</option>)}
    </FormField>
    <FormField as="select" label={t('reviews.visibility')} name="visibility">
      <option value="">{t('reviews.all')}</option>
      <option value="visible">{t('reviews.visible')}</option>
      <option value="hidden">{t('reviews.hidden')}</option>
    </FormField>
    <Button type="submit">{t('common.search')}</Button>
    <Button type="reset" variant="secondary" onClick={() => onFilter({})}>{t('reviews.clear')}</Button>
  </form>;
}

function ModerationTable({ items, onChange }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const { notify } = useToast();
  const [busy, setBusy] = useState(false);

  async function moderate(item) {
    if (!await confirm(t(item.is_visible ? 'reviews.hideConfirm' : 'reviews.restoreConfirm'))) return;
    setBusy(true);
    try {
      await api.patch(`/admin/course-reviews/${item.id}`, { is_visible: !item.is_visible });
      notify(t(item.is_visible ? 'reviews.hidden' : 'reviews.visible'));
      onChange();
    } catch {
      notify(t('reviews.saveError'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return <div className="overflow-x-auto rounded-xl border border-[#E5E2D9]">
    <table className="block w-full table-fixed text-start text-sm md:table">
      <thead className="sr-only bg-[#FAF9F5] text-xs text-[#1C221E]/75 md:not-sr-only md:table-header-group">
        <tr>{['course', 'review', 'visibility', 'action'].map((key) =>
          <th scope="col" className={`px-4 py-3 text-start font-semibold ${key === 'review' ? 'w-1/2' : ''}`} key={key}>{t('reviews.' + key)}</th>)}</tr>
      </thead>
      <tbody className="block divide-y divide-[#E5E2D9] md:table-row-group">
        {items.map((item) => <tr key={item.id} className="grid grid-cols-2 items-center gap-3 p-4 md:table-row md:p-0">
          <td className="col-span-2 min-w-0 break-words font-semibold md:p-4">
            <bdi>{item.course_title}</bdi> <bdi className="text-xs font-medium text-[#1C221E]/70" dir="ltr">#{item.job_post_id}</bdi>
          </td>
          <td className="col-span-2 min-w-0 md:p-4"><ReviewText item={item} /></td>
          <td className="md:p-4">
            <StatusPill tone={item.is_visible ? 'success' : 'warning'}>{t(item.is_visible ? 'reviews.visible' : 'reviews.hidden')}</StatusPill>
          </td>
          <td className="text-end md:p-4 md:text-start"><Button disabled={busy} variant="secondary" onClick={() => moderate(item)}>
            {t(item.is_visible ? 'reviews.hide' : 'reviews.restore')}
          </Button></td>
        </tr>)}
      </tbody>
    </table>
  </div>;
}

export default function CourseReviews({ courseId, student, enrollmentVersion, provider, admin }) {
  const { t } = useTranslation();
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({});
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  let url = `/opportunities/${courseId}/reviews`;
  if (provider) url = `/company/jobs/${encodeURIComponent(id)}/reviews`;
  if (admin) url = '/admin/course-reviews';

  function refresh() {
    setAttempt((value) => value + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setData(null);
    api.get(url, { params: { ...filters, page }, signal: controller.signal }).then((response) => {
      if (controller.signal.aborted) return;
      const result = getApiData(response);
      if (result.pagination.last_page < page) setPage(result.pagination.last_page);
      else setData(result);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [url, filters, page, attempt]);

  return <section className="surface-card min-w-0 space-y-4 text-sm leading-7">
    {(admin || provider) && <Link className="button-secondary" to={admin ? '/admin/jobs' : '/company/jobs'}>{t('reviews.back')}</Link>}
    {provider && data && <h1 className="section-title break-words"><bdi dir="auto">{data.course_title}</bdi></h1>}
    <h2 className="text-xl font-semibold leading-relaxed text-[#2B362E]">{t(admin ? 'reviews.manage' : 'reviews.title')}</h2>
    {admin && <ModerationFilters onFilter={(values) => { setFilters(values); setPage(1); }} />}
    {failed && <div role="alert" className="space-y-4"><p>{t('reviews.loadError')}</p><Button onClick={refresh}>{t('common.retry')}</Button></div>}
    {!data && !failed && <div role="status" aria-label={t('common.loading')} className="h-24 animate-pulse rounded-lg bg-[#E5E2D9]/60" />}
    {data && !admin && <RatingSummary data={data} />}
    {student && <StudentReview courseId={courseId} enrollmentVersion={enrollmentVersion} onChange={() => { setPage(1); refresh(); }} />}
    {data && admin && (data.items.length ? <ModerationTable items={data.items} onChange={refresh} /> : <p>{t('reviews.noResults')}</p>)}
    {data && !admin && data.items.length > 0 && <ul className="divide-y divide-[#E5E2D9] border-t border-[#E5E2D9]">
      {data.items.map((item, index) => <li key={index} className="py-4 last:pb-0"><ReviewText item={item} /></li>)}
    </ul>}
    {data && <PaginationBar page={page} lastPage={data.pagination.last_page} onChange={setPage} />}
  </section>;
}
