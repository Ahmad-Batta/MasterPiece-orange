import { useEffect, useState } from 'react';
import { ArrowLeft, CircleAlert, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import CompanyProfileView from '../components/CompanyProfileView';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import { downloadVerificationDocument } from '../utils/verificationDocument';

export default function AdminCompanyProfilePage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState(null);
  const returnTo = /^\/admin\/(?:companies|training-providers|course-providers)(?:\?|$)|^\/admin\/jobs\/\d+$/.test(location.state?.returnTo ?? '')
    ? location.state.returnTo
    : profile?.provider_type === 'course_provider' ? '/admin/course-providers'
      : profile?.provider_type === 'internship_provider' ? '/admin/training-providers' : '/admin/companies';
  const backLabel = returnTo.startsWith('/admin/jobs/') ? 'admin.jobDetails.backToJob' : 'admin.companyProfile.back';
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/admin/users/company/${id}`, { params: { jobs_page: page }, signal: controller.signal })
      .then((response) => {
        setProfile(getApiData(response));
        setErrorStatus(null);
      })
      .catch((failure) => {
        if (failure.code !== 'ERR_CANCELED') setErrorStatus(failure.response?.status ?? 'network');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, page, retry]);

  const refresh = () => {
    setLoading(true);
    setErrorStatus(null);
    setRetry((value) => value + 1);
  };

  const download = async () => {
    setDownloading(true);
    try {
      await downloadVerificationDocument(id);
    } catch (failure) {
      notify(t(failure.response?.status === 404
        ? 'companyProfileUploads.document.missing'
        : 'companyProfileUploads.document.downloadError'), 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="mx-auto min-w-0 max-w-7xl space-y-8 pb-8" aria-labelledby="company-profile-page-title">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E2D9] pb-6">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-[#A37E5E]">{t('admin.companies.eyebrow')}</p>
          <h1 id="company-profile-page-title" className="mt-1 text-xl font-semibold text-[#1C221E] sm:text-2xl">{t('admin.companyProfile.pageTitle')}</h1>
        </div>
        <button
          className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#E5E2D9] bg-white px-4 text-sm font-medium text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2"
          type="button" onClick={() => navigate(returnTo)}
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
          {t(backLabel)}
        </button>
      </div>

      {loading && !profile && (
        <div className="space-y-6" role="status" aria-label={t('common.loading')}>
          <div className="h-32 animate-pulse rounded-xl border border-[#E5E2D9] bg-white p-6"><div className="h-12 w-12 rounded-lg bg-[#E5E2D9]/60" /><div className="mt-4 h-5 w-1/3 rounded-lg bg-[#E5E2D9]/60" /></div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="h-48 animate-pulse rounded-xl border border-[#E5E2D9] bg-white p-6 lg:col-span-2"><div className="h-5 w-1/3 rounded-lg bg-[#E5E2D9]/60" /><div className="mt-6 h-16 rounded-lg bg-[#E5E2D9]/60" /></div>
            <div className="h-48 animate-pulse rounded-xl border border-[#E5E2D9] bg-white p-6"><div className="h-5 w-1/2 rounded-lg bg-[#E5E2D9]/60" /><div className="mt-6 h-16 rounded-lg bg-[#E5E2D9]/60" /></div>
          </div>
          <div className="h-64 animate-pulse rounded-xl border border-[#E5E2D9] bg-white p-6"><div className="h-5 w-1/4 rounded-lg bg-[#E5E2D9]/60" /><div className="mt-6 h-20 rounded-lg bg-[#E5E2D9]/60" /></div>
        </div>
      )}
      {!loading && errorStatus && !profile && (
        <div className="rounded-xl border border-[#E5E2D9] bg-white p-6 text-center" role="alert">
          <CircleAlert className="mx-auto h-10 w-10 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
          <p className="mt-3 text-sm text-[#1C221E]">{t(errorStatus === 404 ? 'admin.companyProfile.notFound' : 'admin.companyProfile.loadError')}</p>
          {errorStatus !== 404 && <button className="button-primary mt-4 h-10 px-4 text-sm" type="button" onClick={refresh}>
            <RefreshCw className="me-2 inline h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('admin.usersCompanies.retry')}
          </button>}
        </div>
      )}
      {profile && <>
        <CompanyProfileView
          profile={profile}
          onDownload={download}
          isDownloading={downloading}
          isJobsLoading={loading}
          onJobsPageChange={(next) => { setLoading(true); setPage(next); }}
        />
        {errorStatus && <p className="rounded-xl border border-[#E6D7C8] bg-[#F5EFEA] p-4 text-sm text-[#8E6B4D]" role="alert">
          {t('admin.companyProfile.jobsLoadError')}
          <button className="ms-2 cursor-pointer underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" type="button" onClick={refresh}>{t('admin.usersCompanies.retry')}</button>
        </p>}
      </>}
    </section>
  );
}
