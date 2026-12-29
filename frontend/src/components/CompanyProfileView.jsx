import { displayLocale, displayDate } from '../utils/displayFormat';
import { localizedSpecialization } from '../utils/opportunitySpecialization';
import { displayCompanyLocation, displayIndustry } from '../utils/profileOptions';
import { BriefcaseBusiness, Building2, FileText, LoaderCircle, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import PaginationBar from './PaginationBar';
import OpportunityMedia from './OpportunityMedia';
import ProfileAvatar from './ProfileAvatar';
import StatusPill from './StatusPill';

const card = 'min-w-0 rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm';

function CompanyJobCard({ job, t, language, number }) {
  const salary = [job.salary_min, job.salary_max].filter((value) => value != null)
    .map((value) => number.format(Number(value))).join(' – ');
  const locationType = [displayCompanyLocation(job.location, t), job.job_type].filter(Boolean).join(' · ');
  const facts = [
    ['locationType', locationType || t('admin.companyProfile.notProvided')],
    ['salary', salary || t('admin.companyProfile.notProvided')],
    ['applicants', number.format(job.applicants_count ?? 0)],
    ['postedAt', displayDate(job.created_at, language) || t('admin.companyProfile.notProvided')],
  ];

  return (
    <article className="min-w-0 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-6">
      <div className="mb-3 max-w-sm"><OpportunityMedia item={job} /></div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h4 className="break-words text-base font-semibold text-[#1C221E]"><bdi dir="auto">{job.title}</bdi></h4>
          <p className="mt-1 break-words text-xs text-[#1C221E]/70"><bdi dir="auto">{localizedSpecialization(job.category, t) || t('admin.companyProfile.notProvided')}</bdi></p>
        </div>
        <StatusPill tone={job.status === 'active' ? 'success' : job.status === 'draft' ? 'warning' : 'neutral'}>
          {t(`admin.companyProfile.jobStatuses.${job.status}`, { defaultValue: t('admin.catalog.status.unknown') })}
        </StatusPill>
      </div>
      <dl className="mt-4 grid min-w-0 gap-4 border-t border-[#E5E2D9] pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {facts.map(([key, value]) => <div key={key} className="min-w-0">
          <dt className="text-[#1C221E]/65">{t(`admin.companyProfile.${key}`)}</dt>
          <dd className="mt-1 break-words tabular-nums text-[#1C221E]"><bdi dir={['salary', 'applicants'].includes(key) ? 'ltr' : 'auto'}>{value}</bdi></dd>
        </div>)}
      </dl>
    </article>
  );
}

export default function CompanyProfileView({ profile, onDownload, isDownloading, onJobsPageChange, isJobsLoading }) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language;
  const jobs = profile.job_posts_summary ?? {};
  const posted = profile.job_posts ?? { items: [], pagination: {} };
  const website = /^https?:\/\//i.test(profile.website ?? '') ? profile.website : null;
  const number = new Intl.NumberFormat(displayLocale(language));
  const fields = [
    ['email', profile.email],
    ['industry', displayIndustry(profile.industry, t)],
    ['city', displayCompanyLocation(profile.location, t)],
    ['website', profile.website],
    ['joined', displayDate(profile.joined_at, language)],
  ];
  const verificationTone = profile.verification_status === 'verified' ? 'success' : profile.verification_status === 'pending' ? 'warning' : 'neutral';

  return (
    <div className="min-w-0 space-y-6 text-start [overflow-wrap:anywhere]">
      <header className={`${card} grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start`}>
        <ProfileAvatar src={profile.image_url || profile.logo_url} name={profile.company_name || profile.name} className="h-16 w-16 rounded-2xl text-lg" />
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-[#A37E5E]">{t('admin.companyProfile.companyRole')}</p>
          <h2 className="mt-1 break-words text-xl font-semibold text-[#1C221E] sm:text-2xl"><bdi dir="auto">{profile.company_name || profile.name}</bdi></h2>
          <p className="mt-1 flex items-center gap-2 break-words text-sm text-[#1C221E]/70"><MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{displayCompanyLocation(profile.location, t) || t('admin.companyProfile.notProvided')}</p>
        </div>
        <div className="flex flex-wrap gap-2 sm:col-start-2">
          <StatusPill tone={verificationTone}>{t(`admin.usersCompanies.companyStatuses.${profile.verification_status || 'unverified'}`)}</StatusPill>
          <StatusPill tone="neutral">{t(`admin.usersCompanies.providerTypes.${profile.provider_type || 'untyped'}`)}</StatusPill>
        </div>
      </header>

      <div className="grid min-w-0 gap-6 lg:grid-cols-3">
        <section className={`${card} lg:col-span-2`} aria-labelledby="company-about-title">
          <div className="mb-4 flex items-center gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#2B362E]/10 text-[#2B362E]"><Building2 className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" /></span><h3 id="company-about-title" className="text-lg font-semibold text-[#1C221E]">{t('admin.companyProfile.description')}</h3></div>
          <p className="max-w-prose whitespace-pre-wrap break-words text-sm leading-relaxed text-[#1C221E]/80"><bdi dir="auto">{profile.about || profile.description || t('admin.companyProfile.notProvided')}</bdi></p>
          {profile.culture && <div className="mt-6 border-t border-[#E5E2D9] pt-6"><h4 className="mb-2 text-sm font-semibold text-[#1C221E]">{t('admin.companyProfile.culture')}</h4><p className="max-w-prose whitespace-pre-wrap break-words text-sm leading-relaxed text-[#1C221E]/80"><bdi dir="auto">{profile.culture}</bdi></p></div>}
        </section>
        <section className={card} aria-labelledby="company-status-title">
          <h3 id="company-status-title" className="mb-4 text-lg font-semibold text-[#1C221E]">{t('admin.companyProfile.statusTitle')}</h3>
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[#1C221E]/70">{t('admin.companyProfile.verificationStatus')}</span><StatusPill tone={verificationTone}>{t(`admin.usersCompanies.companyStatuses.${profile.verification_status || 'unverified'}`)}</StatusPill></div>
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[#1C221E]/70">{t('admin.companyProfile.accountStatus')}</span><StatusPill tone={profile.is_active ? 'success' : 'error'}>{t(`admin.usersCompanies.accountStatuses.${profile.is_active ? 'active' : 'inactive'}`)}</StatusPill></div>
            <div className="rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-4"><div className="mb-3 flex items-center gap-2"><FileText className="h-5 w-5 shrink-0 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><span className="break-words">{t(profile.has_verification_document ? 'admin.companyProfile.documentAvailable' : 'admin.companyProfile.documentMissing')}</span></div>{profile.has_verification_document && <button className="button-primary h-10 px-4 text-sm" type="button" onClick={onDownload} disabled={isDownloading}>{isDownloading && <LoaderCircle className="me-2 inline h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />}{t('companyProfileUploads.document.download')}</button>}</div>
          </div>
        </section>
      </div>

      <section className={card} aria-labelledby="company-contact-title">
        <h3 id="company-contact-title" className="mb-4 text-lg font-semibold text-[#1C221E]">{t('admin.companyProfile.contactTitle')}</h3>
        <dl className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2">{fields.map(([key, value]) => <div key={key} className="min-w-0 text-start"><dt className="text-xs font-medium text-[#1C221E]/65">{t(`admin.companyProfile.${key}`)}</dt><dd className="mt-1 min-w-0 [overflow-wrap:anywhere] text-sm text-[#1C221E]"><bdi dir={['email', 'website'].includes(key) ? 'ltr' : 'auto'}>{key === 'website' && website ? <a className="break-all underline underline-offset-2 hover:text-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" href={website} target="_blank" rel="noreferrer">{value}</a> : value || t('admin.companyProfile.notProvided')}</bdi></dd></div>)}</dl>
      </section>

      <section className={card} aria-labelledby="company-jobs-title" aria-busy={isJobsLoading}>
        <div className="mb-6 flex flex-wrap items-center gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#A37E5E]/12 text-[#A37E5E]"><BriefcaseBusiness className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" /></span><div className="min-w-0 flex-1"><h3 id="company-jobs-title" className="text-lg font-semibold text-[#1C221E]">{t('admin.companyProfile.jobs')}</h3><p className="text-xs text-[#1C221E]/70">{t('admin.companyProfile.jobsSubtitle')}</p></div></div>
        <div className="mb-6 flex flex-wrap gap-3 text-xs text-[#1C221E]/75"><span>{t('admin.companyProfile.totalJobs')}: <strong className="tabular-nums text-[#1C221E]"><bdi dir="ltr">{number.format(jobs.total ?? 0)}</bdi></strong></span><span>{t('admin.companyProfile.activeJobs')}: <strong className="tabular-nums text-[#1C221E]"><bdi dir="ltr">{number.format(jobs.active ?? 0)}</bdi></strong></span><span>{t('admin.companyProfile.closedJobs')}: <strong className="tabular-nums text-[#1C221E]"><bdi dir="ltr">{number.format(jobs.closed ?? 0)}</bdi></strong></span></div>
        {isJobsLoading ? (
          <div className="space-y-4" role="status" aria-label={t('common.loading')}>
            {[1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-lg bg-[#E5E2D9]/60" />)}
          </div>
        ) : posted.items.length ? (
          <div className="space-y-4">
            {posted.items.map((job) => <CompanyJobCard key={job.id} job={job} t={t} language={language} number={number} />)}
          </div>
        ) : (
          <div className="rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-6 text-center">
            <BriefcaseBusiness className="mx-auto h-8 w-8 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
            <p className="mt-3 text-sm text-[#1C221E]/70">{t('admin.companyProfile.noJobs')}</p>
          </div>
        )}
        <PaginationBar page={posted.pagination.current_page ?? 1} lastPage={posted.pagination.last_page ?? 1} onChange={onJobsPageChange} disabled={isJobsLoading} />
      </section>
    </div>
  );
}
