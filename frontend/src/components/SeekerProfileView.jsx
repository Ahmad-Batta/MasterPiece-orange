import { useState } from 'react';
import { BriefcaseBusiness, Check, CircleHelp, Code2, Download, FolderKanban, GraduationCap, Lightbulb, MapPin, PenLine, Phone, Search, UserRound, UsersRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import IconBadge from './IconBadge';
import PaginationBar from './PaginationBar';
import ProfileAvatar from './ProfileAvatar';
import StatusPill from './StatusPill';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { profileChecklist, profileCompleteness } from '../utils/seekerProfile';

const card = 'min-w-0 rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm';
const action = 'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]';

function text(value) {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number') return String(value);
  return null;
}

function list(value) {
  return Array.isArray(value) ? value : [];
}

function itemTitle(item, keys) {
  if (typeof item === 'string') return text(item);
  for (const key of keys) {
    if (text(item?.[key])) return text(item[key]);
  }
  return null;
}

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
        education.push({ institution: school || item.organization || '', degree: school ? degree : heading,
          start_date: item.start_date || dates?.[1] || '', end_date: item.end_date || dates?.[2] || '' });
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

function descriptionLines(value) {
  const parts = [];
  let paragraphBreak = false;
  for (const rawLine of String(value || '').split(/\r?\n/u)) {
    const line = rawLine.replace(/\s+/gu, ' ').trim();
    if (!line) {
      paragraphBreak = true;
      continue;
    }
    const bullet = /^(?:[•◦*\-]|\d+[.)])\s+/u.test(line);
    if (bullet) {
      parts.push({ bullet: true, value: line.replace(/^(?:[•◦*\-]|\d+[.)])\s+/u, '') });
    } else if (parts.length && !paragraphBreak) {
      parts[parts.length - 1].value += ` ${line}`;
    } else {
      parts.push({ bullet: false, value: line });
    }
    paragraphBreak = false;
  }
  return parts;
}

function DescriptionText({ value }) {
  const parts = descriptionLines(value);
  if (!parts.length) return null;
  return <div className="mt-2 max-w-prose space-y-1 text-sm leading-7 text-[#1C221E]/75">
    {parts.map((part, index) => <p key={index} className="break-words" dir="auto">{part.bullet && <span className="me-2 text-[#A37E5E]">◦</span>}{part.value}</p>)}
  </div>;
}

function SectionHeading({ icon, title, tone = 'olive' }) {
  return <div className="flex items-center gap-3"><IconBadge icon={icon} tone={tone} /><h3 className="text-base font-semibold text-[#2B362E]">{title}</h3></div>;
}

function EmptySection({ label, own, to, actionLabel }) {
  return <div className="mt-4 rounded-lg border border-dashed border-[#E5E2D9] bg-[#FAF9F5] p-5 text-sm leading-relaxed text-[#1C221E]/70">
    <p>{label}</p>
    {own && to && <Link className="mt-2 inline-flex min-h-10 items-center font-medium text-[#2B362E] underline decoration-[#A37E5E] underline-offset-4" to={to}>{actionLabel}</Link>}
  </div>;
}

function SkillTags({ skills, empty }) {
  if (!skills.length) return <p className="mt-3 text-sm text-[#1C221E]/70">{empty}</p>;
  return <ul className="mt-3 flex flex-wrap gap-2">{skills.map((skill) => <li key={skill} dir="auto" className="max-w-full break-words rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1.5 text-xs text-[#2B362E]">{skill}</li>)}</ul>;
}

export default function SeekerProfileView({ profile, applications, onApplicationsPageChange, applicationsLoading = false, own = false, onEdit }) {
  const { t, i18n } = useTranslation();
  const { notify } = useToast();
  const [downloading, setDownloading] = useState(false);
  const { education, experience } = profileSections(profile);
  const projects = list(profile.projects);
  const certifications = list(profile.certifications);
  const languages = list(profile.languages);
  const history = list(Array.isArray(applications) ? applications : applications?.items);
  const pagination = Array.isArray(applications) ? null : applications?.pagination;
  const softSkills = [];
  const techSkills = [];
  for (const group of list(profile.skills_grouped)) {
    const target = /soft|personal|interpersonal|الشخصية|الناعمة/i.test(group?.category || '') ? softSkills : techSkills;
    for (const skill of list(group?.items)) {
      if (text(skill) && !target.includes(skill.trim())) target.push(skill.trim());
    }
  }
  for (const skill of list(profile.skills)) {
    if (text(skill) && !techSkills.includes(skill.trim()) && !softSkills.includes(skill.trim())) techSkills.push(skill.trim());
  }
  const allSkills = [...techSkills, ...softSkills];
  const checklist = profileChecklist({ ...profile, biography: profile.biography || profile.bio, skills: allSkills });
  const completed = checklist.filter((item) => item.complete).length;
  const strength = profileCompleteness({ ...profile, biography: profile.biography || profile.bio, skills: allSkills });
  const tips = [];
  if (!profile.image_url) tips.push({ key: 'photo', to: '/seeker/profile' });
  if (!text(profile.bio || profile.biography)) tips.push({ key: 'summary', to: '/seeker/profile' });
  if (!profile.category_id) tips.push({ key: 'category', to: '/seeker/profile' });
  if (!allSkills.length) tips.push({ key: 'skills', to: '/seeker/profile' });
  if (!experience.length) tips.push({ key: 'experience', to: '/seeker/onboarding?step=3' });
  if (!projects.length) tips.push({ key: 'projects', to: '/seeker/onboarding?step=3' });
  if (![profile.linkedin_url, profile.github_url, profile.portfolio_url].some((url) => text(url))) tips.push({ key: 'links', to: '/seeker/profile' });

  const date = (value) => value && !Number.isNaN(new Date(value).getTime())
    ? new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-JO' : 'en-US', { dateStyle: 'medium' }).format(new Date(value)) : '—';
  const statusTone = (status) => ['Shortlisted', 'Interview Scheduled', 'Offered', 'accepted'].includes(status) ? 'success' : ['Rejected', 'rejected'].includes(status) ? 'error' : 'warning';
  const statusLabel = (status) => t(`seeker.applications.status.${status}`, { defaultValue: status || t('seeker.applications.unknownStatus') });
  const editAction = () => {
    onEdit?.();
    requestAnimationFrame(() => document.getElementById('profile-edit')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const hasGeneratedCv = own && /^resumes\/\d+\/generated-cv-.*\.pdf$/i.test(profile.cv_path || '');
  const downloadCv = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const response = await api.get('/seeker/cv/download', { responseType: 'blob' });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'careerhub-cv.pdf';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      notify(t('profileView.downloadError'), 'error');
    } finally {
      setDownloading(false);
    }
  };

  return <div className="min-w-0 space-y-6">
    <article className={card}>
      <div className="-mx-6 -mt-6 h-12 rounded-t-xl bg-[#2B362E]" aria-hidden="true" />
      <header className="mt-6 flex min-w-0 flex-wrap items-start gap-4">
        <ProfileAvatar src={profile.image_url} name={profile.name} className="relative -mt-12 h-20 w-20 text-xl ring-4 ring-white" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-[#A37E5E]">{t('profileView.seekerRole')}</p>
          <h2 className="mt-1 break-words text-2xl font-semibold text-[#2B362E]" dir="auto">{profile.name}</h2>
          {text(profile.headline) && <p className="mt-1 break-words text-sm text-[#1C221E]/75" dir="auto">{profile.headline}</p>}
          {!own && <div className="mt-2"><StatusPill tone={profile.is_active ? 'success' : 'error'}>{t(`admin.usersCompanies.accountStatuses.${profile.is_active ? 'active' : 'inactive'}`)}</StatusPill></div>}
        </div>
        {own && <div className="flex flex-wrap gap-2">
          <button type="button" onClick={editAction} className={`${action} bg-[#2B362E] text-white hover:bg-[#1F2822]`}><PenLine className="h-4 w-4" aria-hidden="true" />{t('profileView.editProfile')}</button>
          {hasGeneratedCv && <button type="button" onClick={downloadCv} disabled={downloading} className={`${action} border border-[#E5E2D9] text-[#2B362E] hover:bg-[#FAF9F5] disabled:cursor-not-allowed disabled:opacity-50`}><Download className="h-4 w-4" aria-hidden="true" />{downloading ? t('common.loading') : t('profileView.downloadCv')}</button>}
        </div>}
      </header>
      <div className="mt-4 flex min-w-0 flex-wrap gap-x-4 gap-y-1">
        {[[profile.linkedin_url, 'LinkedIn'], [profile.github_url, 'GitHub'], [profile.portfolio_url, t('profileView.portfolio')]].map(([url, label]) => /^https?:\/\//i.test(url || '') && <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center text-sm font-medium text-[#2B362E] underline decoration-[#A37E5E] underline-offset-4 focus-visible:ring-2 focus-visible:ring-[#A37E5E]">{label}</a>)}
      </div>
      <dl className="mt-5 grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[[t('profileView.location'), profile.city || profile.location, MapPin], [t('profileView.specialization'), profile.category || profile.major, GraduationCap], [t('profileView.email'), profile.email, UserRound], [t('profileView.phone'), profile.phone, Phone]].map(([label, value, Icon]) => <div key={label} className="min-w-0 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-3"><dt className="flex items-center gap-2 text-xs text-[#1C221E]/65"><Icon className="h-4 w-4 shrink-0 text-[#A37E5E]" aria-hidden="true" />{label}</dt><dd className="mt-1 break-all text-sm font-medium text-[#1C221E]" dir="auto">{text(value) || '—'}</dd></div>)}
      </dl>
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E5E2D9] pt-5">
        {own && <Link to="/seeker/jobs" className={`${action} bg-[#2B362E] text-white hover:bg-[#1F2822]`}><Search className="h-4 w-4" aria-hidden="true" />{t('profileView.findJobs')}</Link>}
        {own && <Link to="/seeker/applications" className={`${action} border border-[#E5E2D9] text-[#2B362E] hover:bg-[#FAF9F5]`}>{t('profileView.myApplications')}</Link>}
        {!own && profile.joined_at && <span className="text-xs text-[#1C221E]/65">{t('profileView.joined')}: {date(profile.joined_at)}</span>}
        <span className="text-xs text-[#1C221E]/65">{t('profileView.cv')}: {(profile.cv?.has_cv ?? profile.has_cv) ? t('profileView.cvAvailable') : t('profileView.noCv')}</span>
      </div>
    </article>

    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-3">
      <div className="min-w-0 space-y-6 lg:col-span-2">
        <section className={card}>
          <SectionHeading icon={UserRound} title={t('profileView.aboutMe')} />
          <p className="mt-4 max-w-prose whitespace-pre-wrap break-words text-sm leading-7 text-[#1C221E]/80" dir="auto">{text(profile.bio || profile.biography) || t('profileView.emptySummary')}</p>
        </section>
        <div className="grid min-w-0 items-start gap-6 sm:grid-cols-2">
          <section className={card}><SectionHeading icon={Code2} title={t('profileView.techSkills')} tone="bronze" /><SkillTags skills={techSkills} empty={t('profileView.emptySkills')} /></section>
          <section className={card}><SectionHeading icon={UsersRound} title={t('profileView.softSkills')} /><SkillTags skills={softSkills} empty={t('profileView.emptySoftSkills')} /></section>
        </div>
        <section className={card}>
          <SectionHeading icon={BriefcaseBusiness} title={t('profileView.experience')} />
          {experience.length ? <ul className="mt-4 space-y-4">{experience.map((item, index) => <li key={index} className="border-b border-[#E5E2D9] pb-4 last:border-0 last:pb-0"><strong className="block break-words text-sm text-[#1C221E]" dir="auto">{itemTitle(item, ['role', 'title', 'position']) || '—'}</strong><p className="mt-1 break-words text-sm text-[#1C221E]/75" dir="auto">{[itemTitle(item, ['company', 'organization']), itemTitle(item, ['start_date']), itemTitle(item, ['end_date'])].filter(Boolean).join(' · ')}</p><DescriptionText value={item.description} />{list(item.bullets).length > 0 && <ul className="mt-2 list-inside list-disc space-y-1">{item.bullets.map((bullet, bulletIndex) => <li key={bulletIndex} className="max-w-prose break-words text-sm leading-7 text-[#1C221E]/75" dir="auto">{bullet}</li>)}</ul>}</li>)}</ul>
            : <EmptySection label={t('profileView.emptyExperience')} own={own} to="/seeker/onboarding?step=3" actionLabel={t('profileView.addExperience')} />}
        </section>
        <section className={card}>
          <SectionHeading icon={FolderKanban} title={t('profileView.projects')} tone="bronze" />
          {projects.length ? <ul className="mt-4 space-y-4">{projects.map((item, index) => <li key={index} className="border-b border-[#E5E2D9] pb-4 last:border-0 last:pb-0"><strong className="block break-words text-sm text-[#1C221E]" dir="auto">{itemTitle(item, ['title', 'name']) || '—'}</strong><DescriptionText value={item.description} /></li>)}</ul>
            : <EmptySection label={t('profileView.emptyProjects')} own={own} to="/seeker/onboarding?step=3" actionLabel={t('profileView.addProject')} />}
        </section>
        <section className={card}>
          <SectionHeading icon={GraduationCap} title={t('profileView.education')} />
          {education.length ? <ul className="mt-4 space-y-4">{education.map((item, index) => {
            const degree = itemTitle(item, ['degree', 'qualification', 'title']);
            const institution = itemTitle(item, ['institution', 'university', 'school']);
            const details = [degree ? institution : null, itemTitle(item, ['field', 'field_of_study', 'major', 'specialization']), [item.start_date, item.end_date || item.graduation_year].filter(Boolean).join(' – ')].filter(Boolean);
            return <li key={index} className="border-b border-[#E5E2D9] pb-4 last:border-0 last:pb-0"><strong className="block break-words text-sm text-[#1C221E]" dir="auto">{degree || institution || '—'}</strong>{details.length > 0 && <p className="mt-1 break-words text-sm text-[#1C221E]/75" dir="auto">{details.join(' · ')}</p>}</li>;
          })}</ul> : <EmptySection label={t('profileView.emptyEducation')} own={own} to="/seeker/onboarding?step=3" actionLabel={t('profileView.addEducation')} />}
        </section>
        <div className="grid min-w-0 items-start gap-6 sm:grid-cols-2">
          <section className={card}><SectionHeading icon={GraduationCap} title={t('profileView.certifications')} tone="bronze" />{certifications.length ? <ul className="mt-4 space-y-2">{certifications.map((item, index) => <li key={index} className="break-words text-sm text-[#1C221E]" dir="auto">{itemTitle(item, ['title', 'name']) || '—'}</li>)}</ul> : <p className="mt-4 text-sm text-[#1C221E]/70">{t('profileView.noEntries')}</p>}</section>
          <section className={card}><SectionHeading icon={UsersRound} title={t('profileView.languages')} />{languages.length ? <ul className="mt-4 flex flex-wrap gap-2">{languages.map((item, index) => <li key={index} className="rounded-full border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-1.5 text-xs text-[#1C221E]" dir="auto">{itemTitle(item, ['language', 'name']) || '—'}</li>)}</ul> : <p className="mt-4 text-sm text-[#1C221E]/70">{t('profileView.noEntries')}</p>}</section>
        </div>
      </div>

      <aside className="min-w-0 space-y-6">
        <section className={card}>
          <SectionHeading icon={Check} title={t('profileView.strength')} tone="bronze" />
          <p className="mt-4 text-3xl font-semibold tabular-nums text-[#2B362E]">{strength}%</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E5E2D9]" role="progressbar" aria-label={t('profileView.strength')} aria-valuenow={strength} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-[#A37E5E]" style={{ width: `${strength}%` }} /></div>
          <p className="mt-3 text-xs text-[#1C221E]/65">{t('profileView.checklistCount', { completed, total: checklist.length })}</p>
          <ul className="mt-4 space-y-2">{checklist.map(({ key, complete }) => <li key={key}>
            {own && !complete ? <button type="button" onClick={editAction} className="flex w-full min-w-0 items-center gap-2 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-3 text-start text-sm hover:border-[#A37E5E] focus-visible:ring-2 focus-visible:ring-[#A37E5E]"><CircleHelp className="h-4 w-4 shrink-0 text-[#A37E5E]" aria-hidden="true" /><span className="min-w-0 flex-1 break-words">{t(`profileView.checklist.${key}`)}</span><PenLine className="h-4 w-4 shrink-0" aria-hidden="true" /></button>
              : <div className="flex min-w-0 items-center gap-2 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-3 text-sm"><Check className="h-4 w-4 shrink-0 text-[#2B362E]" aria-hidden="true" /><span className="min-w-0 break-words">{t(`profileView.checklist.${key}`)}</span></div>}
          </li>)}</ul>
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#E5E2D9] pt-5">
            {[[t('profileView.skillsCount'), allSkills.length], [t('profileView.experienceCount'), experience.length], [t('profileView.projectsCount'), projects.length]].map(([label, count]) => <div key={label} className="min-w-0 rounded-lg bg-[#FAF9F5] p-2 text-center"><strong className="block text-xl tabular-nums text-[#2B362E]">{count}</strong><span className="block break-words text-xs text-[#1C221E]/65">{label}</span></div>)}
          </div>
        </section>
        {own && <section className={card}>
          <SectionHeading icon={Lightbulb} title={t('profileView.profileTips')} tone="bronze" />
          {tips.length ? <ul className="mt-4 space-y-3">{tips.map(({ key, to }) => <li key={key} className="rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-4 text-sm text-[#1C221E]/80"><p>{t(`profileView.tips.${key}`)}</p>{to === '/seeker/profile' ? <button type="button" onClick={editAction} className="mt-2 inline-flex min-h-10 items-center font-medium text-[#2B362E] underline decoration-[#A37E5E] underline-offset-4">{t('profileView.completeNow')}</button> : <Link to={to} className="mt-2 inline-flex min-h-10 items-center font-medium text-[#2B362E] underline decoration-[#A37E5E] underline-offset-4">{t('profileView.completeNow')}</Link>}</li>)}</ul> : <p className="mt-4 text-sm text-[#1C221E]/70">{t('profileView.allSet')}</p>}
        </section>}
      </aside>
    </div>

    {!own && <section className={card} aria-busy={applicationsLoading}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-base font-semibold text-[#2B362E]">{t('profileView.applications')}</h3><span className="text-xs tabular-nums text-[#1C221E]/70">{t('seeker.applications.resultCount', { count: profile.applications_count ?? pagination?.total ?? 0 })}</span></div>
      {applicationsLoading ? <div className="mt-4 space-y-3" role="status" aria-label={t('common.loading')}>{[1, 2, 3].map((item) => <div key={item} className="h-20 animate-pulse rounded-lg bg-[#E5E2D9]/60" />)}</div> : history.length ? <ul className="mt-4 space-y-3">{history.map((item) => <li key={item.id} className="min-w-0 border-b border-[#E5E2D9] pb-4 last:border-0"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><strong className="block break-words text-sm text-[#1C221E]" dir="auto">{item.job_title || '—'}</strong><p className="mt-1 break-words text-sm text-[#1C221E]/75" dir="auto">{item.company_name || '—'}</p></div><StatusPill tone={statusTone(item.status)}>{statusLabel(item.status)}</StatusPill></div><time className="mt-2 block text-xs tabular-nums text-[#1C221E]/70" dateTime={item.applied_at || undefined}>{date(item.applied_at)}</time></li>)}</ul> : <p className="mt-4 text-sm text-[#1C221E]/70">{t('profileView.emptyApplications')}</p>}
      {pagination && <div className="mt-4"><PaginationBar page={pagination.current_page} lastPage={pagination.last_page} onChange={onApplicationsPageChange} disabled={applicationsLoading || !onApplicationsPageChange} /></div>}
    </section>}
  </div>;
}
