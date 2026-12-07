import { Check, MapPin, PenLine, Phone, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import PaginationBar from './PaginationBar';
import ProfileAvatar from './ProfileAvatar';
import StatusPill from './StatusPill';
import { profileChecklist, profileCompleteness } from '../utils/seekerProfile';

const card = 'min-w-0 rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm';

export default function SeekerProfileView({ profile, applications, onApplicationsPageChange, applicationsLoading = false, own = false, onEdit }) {
  const { t } = useTranslation();
  const checklist = profileChecklist(profile);
  const strength = profileCompleteness(profile);
  const history = Array.isArray(applications) ? applications : applications?.items || [];
  const pagination = Array.isArray(applications) ? null : applications?.pagination;

  function edit() {
    onEdit?.();
    requestAnimationFrame(() => document.getElementById('profile-edit')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  return <div className="min-w-0 space-y-6">
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <div className="min-w-0 space-y-6 lg:col-span-2">
    <article className={card}>
      <header className="flex flex-wrap items-start gap-4">
        <ProfileAvatar src={profile.image_url} name={profile.name} className="h-20 w-20 text-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-[#A37E5E]">{t('profileView.seekerRole')}</p>
          <h2 className="mt-1 break-words text-2xl font-semibold text-[#2B362E]" dir="auto">{profile.name}</h2>
          {profile.headline && <p className="mt-1 text-sm text-[#1C221E]/75" dir="auto">{profile.headline}</p>}
          {!own && <div className="mt-2"><StatusPill tone={profile.is_active ? 'success' : 'error'}>{t(`admin.usersCompanies.accountStatuses.${profile.is_active ? 'active' : 'inactive'}`)}</StatusPill></div>}
        </div>
        {own && <button type="button" className="button-primary" onClick={edit}><PenLine className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('profileView.editProfile')}</button>}
      </header>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        {[[t('profileView.email'), profile.email, UserRound], [t('seekerOnboarding.universityId'), profile.university_id, UserRound], [t('profileView.specialization'), profile.major, UserRound], [t('profileView.location'), profile.city, MapPin], [t('profileView.phone'), profile.phone, Phone]].map(([label, value, Icon]) => <div key={label} className="min-w-0 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-4"><dt className="flex items-center gap-2 text-xs text-[#1C221E]/70"><Icon className="h-4 w-4 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />{label}</dt><dd className="mt-2 break-words text-sm" dir="auto">{value || '—'}</dd></div>)}
      </dl>
      <div className="mt-5 flex flex-wrap gap-4">
        {[[profile.linkedin_url, 'LinkedIn'], [profile.github_url, 'GitHub']].map(([url, label]) => /^https?:\/\//i.test(url || '') && <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center text-sm font-medium text-[#2B362E] underline focus-visible:ring-2 focus-visible:ring-[#A37E5E]">{label}</a>)}
      </div>
      {own && <div className="mt-5 flex flex-wrap gap-3"><Link className="button-primary" to="/seeker/jobs">{t('profileView.findJobs')}</Link><Link className="button-secondary" to="/seeker/applications">{t('profileView.myApplications')}</Link></div>}
    </article>
    <section className={card}><h3 className="text-lg font-semibold text-[#2B362E]">{t('profileView.aboutMe')}</h3><p className="mt-4 max-w-prose whitespace-pre-wrap text-sm leading-relaxed" dir="auto">{profile.bio || t('profileView.emptySummary')}</p></section>
      </div>
      <aside className={card}><h3 className="flex items-center gap-2 text-lg font-semibold text-[#2B362E]"><Check className="h-5 w-5 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />{t('profileView.strength')}</h3><p className="mt-4 text-3xl font-semibold tabular-nums">{strength}%</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E5E2D9]" role="progressbar" aria-label={t('profileView.strength')} aria-valuenow={strength} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-[#A37E5E]" style={{ width: `${strength}%` }} /></div><p className="mt-3 text-xs">{t('profileView.checklistCount', { completed: checklist.filter((item) => item.complete).length, total: checklist.length })}</p><ul className="mt-4 space-y-2">{checklist.map((item) => <li key={item.key} className="flex items-center gap-2 text-sm"><span aria-hidden="true">{item.complete ? '✓' : '○'}</span>{t(`profileView.checklist.${item.key}`)}</li>)}</ul>{own && <button type="button" onClick={edit} className="button-secondary mt-6">{t('profileView.completeNow')}</button>}</aside>
    </div>
    {!own && <section className={card}><h3 className="text-lg font-semibold text-[#2B362E]">{t('profileView.applications')}</h3>{applicationsLoading ? <p className="mt-4 text-sm" role="status">{t('common.loading')}</p> : history.length ? <ul className="mt-4 space-y-3">{history.map((item) => <li key={item.id} className="rounded-lg border border-[#E5E2D9] p-4"><p className="font-medium" dir="auto">{item.job?.title}</p><p className="mt-1 text-sm">{item.status}</p></li>)}</ul> : <p className="mt-4 text-sm">{t('profileView.emptyApplications')}</p>}{pagination && <div className="mt-4"><PaginationBar page={pagination.current_page} lastPage={pagination.last_page} onChange={onApplicationsPageChange} disabled={applicationsLoading} /></div>}</section>}
  </div>;
}
