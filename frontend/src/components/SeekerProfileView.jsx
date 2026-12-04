import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import PaginationBar from './PaginationBar';
import ProfileAvatar from './ProfileAvatar';
import StatusPill from './StatusPill';

const card = 'h-auto min-w-0 self-start rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm';
const text = (value) => (typeof value === 'string' && value.trim()) || typeof value === 'number' ? String(value) : null;
const list = (value) => Array.isArray(value) ? value : [];
const itemTitle = (item, keys) => keys.map((key) => text(item?.[key])).find(Boolean);

function profileSections(profile) {
  const education = list(profile.education).map((item) => ({ ...item }));
  const experience = [];
  for (const item of list(profile.experience)) {
    const title = text(item.title) || '';
    const educationLine = title || text(item.organization) || '';
    if (/\b(?:university|bachelor(?:'s)?|degree|diploma|college|education)\b/i.test(educationLine)) {
      const dates = title.match(/\(?\b((?:19|20)\d{2})\s*[-–—]\s*((?:19|20)\d{2})\b\)?/u);
      const heading = title.replace(dates?.[0] || '', '').replace(/[\s,:()]+$/u, '').trim();
      const parts = heading.split(/\s*[:|—–]\s*/u).filter(Boolean);
      const school = parts.find((part) => /\b(?:university|college)\b/i.test(part));
      const degree = parts.find((part) => part !== school) || '';
      const previous = education[education.length - 1];
      if (!school && previous?.institution && !previous.degree) {
        previous.degree = degree || heading;
      } else {
        education.push({
          institution: school || item.organization || '',
          degree: school ? degree : heading,
          start_date: item.start_date || dates?.[1] || '',
          end_date: item.end_date || dates?.[2] || '',
        });
      }
      continue;
    }
    const shortEnding = title.length <= 40 && title.endsWith('.');
    if (experience.length && (shortEnding || /^[a-z]/.test(title)) && !item.organization && !item.start_date) {
      const previous = experience[experience.length - 1];
      const bullets = [...list(previous.bullets)];
      if (bullets.length) {
        bullets[bullets.length - 1] += ` ${title}`;
        previous.bullets = [...bullets, ...list(item.bullets)];
        continue;
      }
    }
    experience.push({ ...item });
  }
  return { education, experience };
}

export default function SeekerProfileView({ profile, applications, onApplicationsPageChange, applicationsLoading = false, own = false }) {
  const { t, i18n } = useTranslation();
  const { education, experience } = profileSections(profile);
  const skills = [...list(profile.skills), ...list(profile.skills_grouped).flatMap((group) => list(group?.items))].filter((skill, index, all) => typeof skill === 'string' && all.indexOf(skill) === index);
  const projects = list(profile.projects);
  const certifications = list(profile.certifications);
  const languages = list(profile.languages);
  const history = list(Array.isArray(applications) ? applications : applications?.items);
  const pagination = Array.isArray(applications) ? null : applications?.pagination;
  const date = (value) => value && !Number.isNaN(new Date(value).getTime()) ? new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-JO' : 'en-US', { dateStyle: 'medium' }).format(new Date(value)) : '—';
  const statusTone = (status) => ['Shortlisted', 'Interview Scheduled', 'Offered', 'accepted'].includes(status) ? 'success' : ['Rejected', 'rejected'].includes(status) ? 'error' : 'warning';
  const statusLabel = (status) => t(`seeker.applications.status.${status}`, { defaultValue: status || t('seeker.applications.unknownStatus') });

  return <div className="min-w-0 space-y-6">
    <section className={card}>
      <div className="flex min-w-0 flex-wrap items-center gap-4">
        <ProfileAvatar src={profile.image_url} name={profile.name} className="h-14 w-14 text-lg" />
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-lg font-semibold text-[#2B362E]" dir="auto">{profile.name}</h2>
          <p className="break-all text-sm text-[#1C221E]/75" dir="auto">{profile.email}</p>
          <p className="text-xs text-[#A37E5E]">{t('profileView.seekerRole')}</p>
          {!own && <div className="mt-2 flex flex-wrap gap-2"><StatusPill tone={profile.is_active ? 'success' : 'error'}>{t(`admin.usersCompanies.accountStatuses.${profile.is_active ? 'active' : 'inactive'}`)}</StatusPill></div>}
        </div>
      </div>
      <dl className="mt-6 grid min-w-0 gap-4 sm:grid-cols-2">
        {[['headline', profile.headline], ['location', profile.city || profile.location], ['phone', profile.phone], ['specialization', profile.category || profile.major], ...(!own ? [['joined', date(profile.joined_at)]] : [])].map(([key, value]) => <div key={key} className="min-w-0"><dt className="text-xs text-[#1C221E]/65">{t(`profileView.${key}`)}</dt><dd className="mt-1 break-words text-sm text-[#1C221E]" dir="auto">{text(value) || '—'}</dd></div>)}
      </dl>
      <h3 className="mt-6 text-sm font-semibold text-[#2B362E]">{t('profileView.summary')}</h3>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#1C221E]/80" dir="auto">{text(profile.bio || profile.biography) || '—'}</p>
      <div className="mt-4 flex flex-wrap gap-3">{[['linkedin_url', 'LinkedIn'], ['github_url', 'GitHub'], ['portfolio_url', t('profileView.portfolio')]].map(([key, label]) => /^https?:\/\//i.test(profile[key] || '') && <a key={key} href={profile[key]} target="_blank" rel="noopener noreferrer" className="break-all text-xs font-medium text-[#2B362E] underline decoration-[#A37E5E] underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]">{label}</a>)}</div>
    </section>
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-2">
      <section className={card}>
        <h3 className="text-base font-semibold text-[#2B362E]">{t('profileView.education')}</h3>
        {education.length ? <ul className="mt-4 space-y-4">{education.map((item, index) => {
          const degree = itemTitle(item, ['degree', 'qualification', 'title']);
          const institution = itemTitle(item, ['institution', 'university', 'school']);
          const details = [degree ? institution : null, itemTitle(item, ['field', 'field_of_study', 'major', 'specialization']), [item.start_date, item.end_date || item.graduation_year].filter(Boolean).join(' – ')].filter(Boolean);
          return <li key={index} className="border-b border-[#E5E2D9] pb-4 last:border-0">
            <strong className="block break-words text-sm text-[#1C221E]" dir="auto">{degree || institution || '—'}</strong>
            {details.length > 0 && <p className="mt-1 break-words text-sm text-[#1C221E]/75" dir="auto">{details.join(' · ')}</p>}
          </li>;
        })}</ul> : <p className="mt-4 text-sm text-[#1C221E]/70">{t('profileView.emptyEducation')}</p>}
      </section>
      <section className={card}><h3 className="text-base font-semibold text-[#2B362E]">{t('profileView.experience')}</h3>{experience.length ? <ul className="mt-4 space-y-4">{experience.map((item, index) => <li key={index} className="border-b border-[#E5E2D9] pb-4 last:border-0"><strong className="block break-words text-sm text-[#1C221E]" dir="auto">{itemTitle(item, ['role', 'title', 'position']) || '—'}</strong><p className="mt-1 break-words text-sm text-[#1C221E]/75" dir="auto">{[itemTitle(item, ['company', 'organization']), itemTitle(item, ['start_date']), itemTitle(item, ['end_date'])].filter(Boolean).join(' · ')}</p>{text(item.description) && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#1C221E]/75" dir="auto">{item.description}</p>}{list(item.bullets).length > 0 && <ul className="mt-2 list-inside list-disc space-y-1">{item.bullets.map((bullet, bulletIndex) => <li key={bulletIndex} className="break-words text-sm text-[#1C221E]/75" dir="auto">{bullet}</li>)}</ul>}</li>)}</ul> : <p className="mt-4 text-sm text-[#1C221E]/70">{t('profileView.emptyExperience')}</p>}</section>
    </div>
    <section className={card}><h3 className="text-base font-semibold text-[#2B362E]">{t('profileView.skillsAndCv')}</h3><div className="mt-4 flex flex-wrap gap-2">{skills.length ? skills.map((skill, index) => <span key={index} className="max-w-full break-words rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1 text-xs text-[#2B362E]" dir="auto">{skill}</span>) : <span className="text-sm text-[#1C221E]/70">{t('profileView.emptySkills')}</span>}</div><p className="mt-4 text-sm text-[#1C221E]/75">{t('profileView.cv')}: {profile.cv?.has_cv ?? profile.has_cv ? t('profileView.cvAvailable') : t('profileView.noCv')}</p>{profile.cv?.file_name && <p className="mt-1 break-all text-xs text-[#1C221E]/65" dir="auto">{profile.cv.file_name}</p>}</section>
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-3">{[[t('profileView.projects'), projects, ['title', 'name']], [t('profileView.certifications'), certifications, ['title', 'name']], [t('profileView.languages'), languages, ['language', 'name']]].map(([title, items, keys]) => <section key={title} className={card}><h3 className="text-base font-semibold text-[#2B362E]">{title}</h3>{items.length ? <ul className="mt-4 space-y-2">{items.map((item, index) => <li key={index} className="break-words text-sm text-[#1C221E]" dir="auto">{itemTitle(item, keys) || '—'}</li>)}</ul> : <p className="mt-4 text-sm text-[#1C221E]/70">{t('profileView.noEntries')}</p>}</section>)}</div>
    {own ? <Link to="/seeker/applications" className="inline-flex h-10 items-center rounded-lg bg-[#2B362E] px-4 text-sm font-medium text-white hover:bg-[#1F2822] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]">{t('profileView.myApplications')}</Link> : <section className={card} aria-busy={applicationsLoading}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-base font-semibold text-[#2B362E]">{t('profileView.applications')}</h3><span className="text-xs tabular-nums text-[#1C221E]/70">{t('seeker.applications.resultCount', { count: profile.applications_count ?? pagination?.total ?? 0 })}</span></div>
      {applicationsLoading ? <div className="mt-4 space-y-3" role="status" aria-label={t('common.loading')}>{[1, 2, 3].map((item) => <div key={item} className="h-20 animate-pulse rounded-lg bg-[#E5E2D9]/60" />)}</div> : history.length ? <ul className="mt-4 space-y-3">{history.map((item) => <li key={item.id} className="min-w-0 rounded-lg border border-[#E5E2D9] p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><strong className="block break-words text-sm text-[#1C221E]" dir="auto">{item.job_title || '—'}</strong><p className="mt-1 break-words text-sm text-[#1C221E]/75" dir="auto">{item.company_name || '—'}</p></div><StatusPill tone={statusTone(item.status)}>{statusLabel(item.status)}</StatusPill></div><time className="mt-2 block text-xs tabular-nums text-[#1C221E]/70" dateTime={item.applied_at || undefined}>{date(item.applied_at)}</time></li>)}</ul> : <p className="mt-4 text-sm text-[#1C221E]/70">{t('profileView.emptyApplications')}</p>}
      {pagination && <div className="mt-4"><PaginationBar page={pagination.current_page} lastPage={pagination.last_page} onChange={onApplicationsPageChange} disabled={applicationsLoading || !onApplicationsPageChange} /></div>}
    </section>}
  </div>;
}
