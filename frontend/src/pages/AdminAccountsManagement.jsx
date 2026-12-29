import { displayIndustry } from '../utils/profileOptions';
import { useConfirm } from '../components/ConfirmProvider';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, m as motion } from 'motion/react';
import { BadgeCheck, Building2, Check, CircleAlert, Eye, LoaderCircle, Pencil, Plus, RefreshCw, Search, ShieldCheck, Trash2, UserRound, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ModalShell from '../components/ModalShell';
import StatusPill from '../components/StatusPill';
import PaginationBar from '../components/PaginationBar';
import PasswordStrength from '../components/PasswordStrength';
import { getApiData, getApiItems } from '../utils/apiResponse';
import { getValidationErrors } from '../utils/validationErrors';
import { isStrongPassword } from '../utils/passwordValidation';
import { useAdminPreferences } from '../utils/adminPreferences';
import { downloadVerificationDocument as downloadDocument } from '../utils/verificationDocument';

const fieldClass = 'h-10 w-full rounded-lg border border-[#E5E2D9] bg-white px-4 text-sm text-[#1C221E] transition-colors duration-150 placeholder:text-[#1C221E]/60 focus:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]';
const compactButton = 'inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#E5E2D9] bg-white px-3 text-sm font-medium text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

function SkeletonRows() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="animate-pulse rounded-xl border border-[#E5E2D9] bg-white p-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-[#E5E2D9]/60" />
            <div className="min-w-48 flex-1 space-y-2"><div className="h-3 w-1/3 rounded-lg bg-[#E5E2D9]/60" /><div className="h-3 w-2/3 rounded-lg bg-[#E5E2D9]/60" /></div>
            <div className="h-6 w-24 rounded-full bg-[#E5E2D9]/60" />
            <div className="h-9 w-28 rounded-lg bg-[#E5E2D9]/60" />
          </div>
        </div>
      ))}
    </div>
  );
}

function AccountModal({ mode, account, defaultRole, defaultProviderType, allowedRole, ownAccount, onClose, onSubmit, t }) {
  const isEditing = mode === 'edit';
  const initialValues = {
    role: account?.role || allowedRole || defaultRole || 'seeker',
    provider_type: account?.provider_type || defaultProviderType || 'internship_provider',
    name: account?.company_name || account?.name || '',
    email: account?.email || '',
    password: '',
    industry: account?.industry || account?.company_profile?.industry || '',
    description: account?.description || account?.company_profile?.description || '',
    location: account?.location || account?.company_profile?.location || '',
    major: account?.major || '',
    website: account?.website || '',
    biography: account?.biography || '',
    skills: (account?.skills || []).join(', '),
    linkedin_url: account?.linkedin_url || '',
    github_url: account?.github_url || '',
    status: account?.is_active === false ? 'inactive' : 'active',
  };
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const updateValue = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!values.name.trim()) nextErrors.name = t('admin.usersCompanies.modal.required');
    if (!values.email.trim()) nextErrors.email = t('admin.usersCompanies.modal.required');
    else if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) nextErrors.email = t('admin.usersCompanies.modal.emailInvalid');
    if ((!isEditing || values.password) && !isStrongPassword(values.password)) nextErrors.password = t('validation.passwordRequirements');
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      const result = await onSubmit({ ...values, name: values.name.trim(), email: values.email.trim() });
      if (result?.fieldErrors) setErrors(result.fieldErrors);
      else if (result?.ok) onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const field = (name, label, options = {}) => (
    <label className="block text-sm font-medium text-[#1C221E]" htmlFor={`account-${name}`}>
      {label}{options.required && <span aria-hidden="true"> *</span>}
      {options.multiline ? (
        <textarea
          id={`account-${name}`}
          className="mt-1 block min-h-20 w-full resize-y rounded-lg border border-[#E5E2D9] bg-white px-4 py-2 text-sm text-[#1C221E] transition-colors duration-150 focus:border-[#A37E5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]"
          value={values[name]}
          onChange={updateValue(name)}
          disabled={isSaving}
          dir={name === 'email' || options.type === 'url' ? 'ltr' : 'auto'}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `account-${name}-error` : undefined}
        />
      ) : (
        <input
          id={`account-${name}`}
          className={`mt-1 ${fieldClass} ${errors[name] ? 'border-[#B91C1C] focus:border-[#B91C1C] focus-visible:ring-[#B91C1C]' : ''}`}
          type={options.type || 'text'}
          value={values[name]}
          onChange={updateValue(name)}
          disabled={isSaving}
          required={options.required}
          autoComplete={options.autoComplete}
          placeholder={options.placeholder}
          dir={name === 'email' || options.type === 'url' ? 'ltr' : 'auto'}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `account-${name}-error` : undefined}
        />
      )}
      {errors[name] && <span id={`account-${name}-error`} className="mt-1 block text-xs text-[#B91C1C]">{errors[name]}</span>}
    </label>
  );

  return (
    <ModalShell className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#1C221E]/45 p-4" onClose={onClose} canClose={!isSaving}>
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        className="my-auto w-full max-w-2xl rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm"
        initial={{ opacity: 0, y: 8, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 5, scale: 0.99 }}
        transition={{ duration: 0.18 }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="account-modal-title" className="text-lg font-semibold text-[#1C221E]">{t(isEditing ? 'admin.usersCompanies.modal.editTitle' : `admin.usersCompanies.modal.create${values.role === 'company' ? 'Company' : 'Seeker'}Title`)}</h2>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-[#1C221E]/70">{t(isEditing ? 'admin.usersCompanies.modal.editBody' : `admin.usersCompanies.modal.create${values.role === 'company' ? 'Company' : 'Seeker'}Body`)}</p>
          </div>
          <button className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#2B362E] transition-colors duration-150 hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] disabled:cursor-not-allowed disabled:opacity-50" type="button" onClick={onClose} disabled={isSaving} aria-label={t('common.close')}>
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <form className="mt-6 grid gap-6 border-t border-[#E5E2D9] pt-6 sm:grid-cols-2" onSubmit={submit} noValidate>
          {!isEditing && !allowedRole ? (
            <label className="block text-xs font-medium text-[#1C221E] sm:col-span-2" htmlFor="account-role">
              {t('admin.usersCompanies.modal.roleLabel')}<span aria-hidden="true"> *</span>
              <select id="account-role" className={`mt-1 ${fieldClass} ${errors.role ? 'border-[#B91C1C]' : ''}`} value={values.role} onChange={updateValue('role')} disabled={isSaving} aria-invalid={Boolean(errors.role)}>
                <option value="seeker">{t('admin.usersCompanies.roles.seeker')}</option>
                <option value="company">{t('admin.usersCompanies.roles.company')}</option>
              </select>
              {errors.role && <span className="mt-1 block text-xs text-[#B91C1C]">{errors.role}</span>}
            </label>
          ) : (
            <div className="rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] px-3 py-2 text-xs text-[#1C221E] sm:col-span-2">
              <span className="font-medium">{t('admin.usersCompanies.modal.roleLabel')}: </span>{t(`admin.usersCompanies.roles.${values.role}`)}
            </div>
          )}

          {field('name', t('admin.usersCompanies.modal.nameLabel'), { required: true, placeholder: t('admin.usersCompanies.modal.namePlaceholder'), autoComplete: 'name' })}
          {field('email', t('admin.usersCompanies.modal.emailLabel'), { required: true, type: 'email', placeholder: t('admin.usersCompanies.modal.emailPlaceholder'), autoComplete: 'email' })}
          {field('password', t(isEditing ? 'admin.usersCompanies.modal.newPasswordLabel' : 'admin.usersCompanies.modal.passwordLabel'), { required: !isEditing, type: 'password', placeholder: t(isEditing ? 'admin.usersCompanies.modal.newPasswordPlaceholder' : 'admin.usersCompanies.modal.passwordPlaceholder'), autoComplete: isEditing ? 'new-password' : 'new-password' })}
          <PasswordStrength value={values.password} />

          {values.role === 'company' ? (
            <>
              {!isEditing && <label className="block text-xs font-medium text-[#1C221E]" htmlFor="account-provider-type">{t('admin.usersCompanies.providerType')}<select id="account-provider-type" className={`mt-1 ${fieldClass}`} value={values.provider_type} onChange={updateValue('provider_type')} disabled={isSaving || Boolean(defaultProviderType)}><option value="internship_provider">{t('admin.usersCompanies.providerTypes.internship_provider')}</option><option value="course_provider">{t('admin.usersCompanies.providerTypes.course_provider')}</option></select></label>}
              {field('industry', t('admin.usersCompanies.modal.industryLabel'), { placeholder: t('admin.usersCompanies.modal.industryPlaceholder') })}
              {field('description', t('admin.usersCompanies.modal.descriptionLabel'), { multiline: true })}
              {isEditing && field('website', t('admin.usersCompanies.modal.website'), { type: 'url' })}
              {field('location', t('admin.usersCompanies.modal.locationLabel'), { placeholder: t('admin.usersCompanies.modal.locationPlaceholder') })}
            </>
          ) : values.role === 'seeker' ? (
            <>
              {field('major', t('admin.usersCompanies.modal.majorLabel'), { placeholder: t('admin.usersCompanies.modal.majorPlaceholder') })}
              {isEditing && <>{field('biography', t('admin.usersCompanies.modal.biography'), { multiline: true })}{field('skills', t('admin.usersCompanies.modal.skills'))}{field('linkedin_url', t('admin.usersCompanies.modal.linkedin'), { type: 'url' })}{field('github_url', t('admin.usersCompanies.modal.github'), { type: 'url' })}</>}
              {field('location', t('admin.usersCompanies.modal.locationLabel'), { placeholder: t('admin.usersCompanies.modal.locationPlaceholder') })}
            </>
          ) : null}

          {isEditing && !ownAccount && (
            <label className="block text-xs font-medium text-[#1C221E]" htmlFor="account-status">
              {t('admin.usersCompanies.modal.statusLabel')}
              <select id="account-status" className={`mt-1 ${fieldClass}`} value={values.status} onChange={updateValue('status')} disabled={isSaving}>
                <option value="active">{t('admin.usersCompanies.accountStatuses.active')}</option>
                <option value="inactive">{t('admin.usersCompanies.accountStatuses.inactive')}</option>
              </select>
            </label>
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t border-[#E5E2D9] pt-6 sm:col-span-2">
            <button className={compactButton} type="button" onClick={onClose} disabled={isSaving}>{t('common.cancel')}</button>
            <button className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#2B362E] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1F2822] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" type="submit" disabled={isSaving}>
              {isSaving ? <LoaderCircle className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" /> : <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
              {t(isEditing ? 'common.save' : 'admin.usersCompanies.modal.createAction')}
            </button>
          </div>
        </form>
      </motion.section>
    </ModalShell>
  );
}

export default function AdminAccountsManagement({ view = 'users', providerType }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { notify } = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const location = useLocation();
  const isCompanyView = view === 'companies';
  const preferences = useAdminPreferences();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState(view === 'users' ? 'seeker' : 'all');
  const [accountStatus, setAccountStatus] = useState('all');
  const [searchParams, setSearchParams] = useSearchParams();
  const verificationFilter = searchParams.get('verification_status');
  const companyStatus = ['unverified', 'pending', 'verified'].includes(verificationFilter) ? verificationFilter : 'all';
  const isVerificationQueue = isCompanyView && companyStatus === 'pending';
  function setCompanyStatus(value) {
    const next = new URLSearchParams(searchParams);
    if (value === 'all') next.delete('verification_status');
    else next.set('verification_status', value);
    setSearchParams(next);
  }
  const [page, setPage] = useState(1);
  const [companies, setCompanies] = useState([]);
  const [users, setUsers] = useState([]);
  const [lastPage, setLastPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const actionInProgress = useRef(false);
  const [documentId, setDocumentId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [accountModal, setAccountModal] = useState(null);
  const [query, setQuery] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [view, providerType, query, role, accountStatus, companyStatus]);

  const loadCompanyList = useCallback(async (signal) => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const companyResponse = await api.get('/admin/users', { params: { role: 'company', provider_type: providerType, search: query || undefined, verification_status: companyStatus === 'all' ? undefined : companyStatus, status: accountStatus === 'all' ? undefined : accountStatus, per_page: 25, page }, signal });
      const companyPayload = getApiData(companyResponse);
      const merged = getApiItems(companyPayload).map((company) => {
        const profile = company.company_profile ?? {};
        return {
          ...company,
          company_name: profile.company_name || company.name,
          verification_status: profile.verification_status || company.verification_status,
          industry: profile.industry || company.industry || '',
          company_profile: profile,
          is_active: company.is_active !== false,
        };
      });
      setCompanies(merged);
      const last = Number(companyPayload.pagination?.last_page ?? 1);
      setLastPage(last);
      if (page > last) setPage(last);
    } catch (error) {
      if (error.code !== 'ERR_CANCELED') setLoadError(true);
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [providerType, query, page, companyStatus, accountStatus]);

  const loadUsers = useCallback(async (signal) => {
    setIsLoading(true);
    setLoadError(false);
    const params = { search: query || undefined, per_page: 25, page };
    if (role !== 'all') params.role = role;
    if (accountStatus !== 'all') params.status = accountStatus;
    try {
      const { data } = await api.get('/admin/users', { params, signal });
      const payload = data?.data ?? {};
      setUsers(getApiItems(payload));
      const last = Number(payload.pagination?.last_page ?? 1);
      setLastPage(last);
      if (page > last) setPage(last);
    } catch (error) {
      if (error.code !== 'ERR_CANCELED') setLoadError(true);
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [query, page, role, accountStatus]);

  useEffect(() => {
    const controller = new AbortController();
    if (isCompanyView) loadCompanyList(controller.signal);
    else loadUsers(controller.signal);
    return () => controller.abort();
  }, [isCompanyView, loadCompanyList, loadUsers, loadAttempt]);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = window.setTimeout(() => setFeedback(''), 4500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const downloadVerificationDocument = async (company) => {
    const companyId = company.company_profile?.id ?? company.id;
    setDocumentId(company.id);
    try {
      await downloadDocument(companyId);
    } catch (error) {
      notify(t(error.response?.status === 404 ? 'companyProfileUploads.document.missing' : 'companyProfileUploads.document.downloadError'), 'error');
    } finally {
      setDocumentId(null);
    }
  };

  const updateCompany = async (company, verificationStatus) => {
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    const confirmationKey = verificationStatus === 'verified' ? 'approveConfirm' : 'rejectConfirm';
    const approved = await confirm(t(`admin.usersCompanies.${confirmationKey}`, { name: company.company_name || company.name || company.email }));
    if (!approved) { actionInProgress.current = false; return; }
    const companyId = company.company_profile?.id ?? company.id;
    setBusyId(company.id);
    try {
      const { data } = await api.patch(`/admin/companies/${companyId}/verify`, { verification_status: verificationStatus });
      const updated = data?.data ?? {};
      setCompanies((current) => current.map((item) => String(item.company_profile?.id ?? item.id) === String(companyId) ? {
        ...item,
        ...updated,
        id: item.id,
        company_name: updated.company_name || item.company_name,
        industry: updated.industry || item.industry,
        verification_status: updated.verification_status || verificationStatus,
        company_profile: { ...item.company_profile, ...updated, id: updated.id ?? companyId, verification_status: updated.verification_status || verificationStatus },
      } : item));
      const message = t(verificationStatus === 'verified' ? 'admin.usersCompanies.approved' : 'admin.usersCompanies.rejected');
      setLoadAttempt((attempt) => attempt + 1);
      setFeedback(message);
      notify(message);
      window.dispatchEvent(new CustomEvent('careerhub:company-verifications-updated'));
    } catch {
      notify(t('admin.usersCompanies.actionError'), 'error');
    } finally {
      setBusyId(null);
      actionInProgress.current = false;
    }
  };

  const updateAccountStatus = async (account, nextStatus) => {
    if (actionInProgress.current || isSelf(account)) return;
    actionInProgress.current = true;
    const confirmationKey = nextStatus === 'inactive' ? 'suspendConfirm' : 'activateConfirm';
    const approved = await confirm(t(`admin.usersCompanies.${confirmationKey}`, { name: account.company_name || account.name || account.email }));
    if (!approved) { actionInProgress.current = false; return; }
    setBusyId(account.id);
    try {
      const { data } = await api.patch(`/admin/users/${account.id}`, { role: account.role, status: nextStatus });
      const updated = data?.data ?? {};
      const active = updated.is_active ?? nextStatus === 'active';
      const updater = (items) => items.flatMap((item) => {
        if (String(item.id) !== String(account.id) || item.role !== account.role) return [item];
        if (accountStatus !== 'all' && accountStatus !== (active ? 'active' : 'inactive')) return [];
        return [{ ...item, ...updated, is_active: active }];
      });
      setUsers(updater);
      setCompanies(updater);
      const message = t(active ? 'admin.usersCompanies.activated' : 'admin.usersCompanies.suspended');
      setLoadAttempt((attempt) => attempt + 1);
      setFeedback(message);
      notify(message);
    } catch {
      notify(t('admin.usersCompanies.actionError'), 'error');
    } finally {
      setBusyId(null);
      actionInProgress.current = false;
    }
  };

  const saveAccount = async (values) => {
    const isEditing = accountModal?.mode === 'edit';
    const role = isEditing ? accountModal.account.role : values.role;
    if (isEditing && role !== 'admin') return { ok: false };
    const payload = { role, name: values.name, email: values.email };
    if (values.password) payload.password = values.password;
    if (isEditing && !accountModal.ownAccount) payload.status = values.status;
    if (!isEditing) payload.password = values.password;
    if (role === 'company') {
      payload.provider_type = values.provider_type;
      for (const key of ['industry', 'description', 'location']) payload[key] = values[key].trim();
    } else if (role === 'seeker') {
      for (const key of ['major', 'location']) payload[key] = values[key].trim();
    }

    try {
      const accountId = accountModal?.account?.id;
      const response = isEditing
        ? await api.patch(`/admin/users/${accountId}`, payload)
        : await api.post('/admin/users', payload);
      const saved = getApiData(response);
      if (isEditing) {
        const active = saved.is_active ?? values.status === 'active';
        const applyUpdate = (items) => items.map((item) => String(item.id) === String(accountId) && item.role === role ? {
          ...item,
          ...saved,
          id: item.id,
          role,
          name: values.name,
          email: values.email,
          is_active: accountModal.ownAccount ? item.is_active : active,
        } : item);
        setUsers(applyUpdate);
        setCompanies(applyUpdate);
      } else {
        setRole(role === 'company' ? 'all' : role);
        setCompanyStatus('all');
        setAccountStatus('all');
        setSearch('');
        setQuery('');
        setPage(1);
      }
      const key = isEditing ? 'updated' : 'created';
      const message = t(`admin.usersCompanies.modal.${key}`);
      setLoadAttempt((attempt) => attempt + 1);
      setFeedback(message);
      notify(message);
      setLoadAttempt((attempt) => attempt + 1);
      return { ok: true };
    } catch (error) {
      const fieldErrors = getValidationErrors(error, { fallbackMessage: t('admin.usersCompanies.modal.validationError') });
      if (fieldErrors) return { fieldErrors };
      notify(t('admin.usersCompanies.actionError'), 'error');
      return { ok: false };
    }
  };

  const openCreateModal = () => setAccountModal({ mode: 'create', defaultRole: isCompanyView ? 'company' : 'seeker', defaultProviderType: providerType });
  const openEditModal = async (account) => {
    if (account.role !== 'admin') return;
    setBusyId(account.id);
    try {
      const response = await api.get(`/admin/users/${account.role}/${account.id}`);
      setAccountModal({ mode: 'edit', account: getApiData(response), ownAccount: isSelf(account) });
    } catch { notify(t('admin.usersCompanies.loadError'), 'error'); }
    finally { setBusyId(null); }
  };
  const openViewProfile = (account) => {
    if (account.role === 'company') {
      navigate(`/admin/companies/${account.company_profile?.id ?? account.id}`, { state: { returnTo: location.pathname + location.search, providerType: account.provider_type } });
      return;
    }
    if (account.role === 'seeker') {
      navigate(`/admin/seekers/${account.id}`, { state: { returnTo: location.pathname + location.search } });
    }
  };

  const isSelf = (account) => account.role === 'admin' && String(account.id) === String(user?.id);
  const activeList = isCompanyView ? companies : users;
  const cellPadding = preferences.tableDensity === 'compact' ? 'px-4 py-2' : 'px-4 py-4';

  const deleteAccount = async (account) => {
    if (isSelf(account) || actionInProgress.current) return;
    actionInProgress.current = true;
    const approved = await confirm(t('admin.usersCompanies.deleteConfirm', { name: account.name || account.email }));
    if (!approved) { actionInProgress.current = false; return; }
    setBusyId(account.id);
    try {
      await api.delete(`/admin/users/${account.role}/${account.id}`);
      const deactivate = (items) => items.flatMap((item) => {
        if (String(item.id) !== String(account.id) || item.role !== account.role) return [item];
        return accountStatus === 'active' ? [] : [{ ...item, is_active: false }];
      });
      setUsers(deactivate);
      setCompanies(deactivate);
      const message = t('admin.usersCompanies.deleted');
      setLoadAttempt((attempt) => attempt + 1);
      setFeedback(message);
      notify(message);
    } catch {
      notify(t('admin.usersCompanies.actionError'), 'error');
    } finally {
      setBusyId(null);
      actionInProgress.current = false;
    }
  };

  const renderActions = (account) => {
    const isCompany = isCompanyView;
    const isPending = account.verification_status === 'pending';
    const isVerified = account.verification_status === 'verified';
    const ownAccount = isSelf(account);
    const isBusy = busyId != null && String(busyId) === String(account.id);
    return <>
      <div className="flex flex-wrap items-center gap-2">
                              {account.role !== 'admin' ? <button className={compactButton} type="button" onClick={() => openViewProfile(account)} disabled={isBusy}>
                                <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('profileView.viewProfile')}
                              </button> : <button className={compactButton} type="button" onClick={() => openEditModal(account)} disabled={isBusy}>
                                <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('common.edit')}
                              </button>}
                              {isCompany && <>
                                <button className={compactButton} type="button" onClick={() => downloadVerificationDocument(account)} disabled={!account.company_profile?.has_verification_document || documentId !== null} title={!account.company_profile?.has_verification_document ? t('companyProfileUploads.document.missing') : undefined}>
                                  {documentId === account.id && <LoaderCircle className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />}
                                  {t(account.company_profile?.has_verification_document ? 'companyProfileUploads.document.download' : 'companyProfileUploads.document.missing')}
                                </button>
                                {isVerificationQueue && <><button className="button-primary h-10 px-3 text-sm" type="button" onClick={() => updateCompany(account, 'verified')} disabled={isBusy || isVerified}>
                                  {isBusy ? <LoaderCircle className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" /> : <BadgeCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}{t(isPending ? 'admin.usersCompanies.approve' : 'admin.usersCompanies.verify')}
                                </button>
                                <button className={compactButton} type="button" onClick={() => updateCompany(account, 'unverified')} disabled={isBusy}>
                                  <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('admin.usersCompanies.reject')}
                                </button></>}
                                <button className={compactButton} type="button" onClick={() => updateAccountStatus(account, account.is_active ? 'inactive' : 'active')} disabled={isBusy}>
                                  {isBusy ? <LoaderCircle className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" /> : <ShieldCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
                                  {t(account.is_active ? 'admin.usersCompanies.suspend' : 'admin.usersCompanies.activate')}
                                </button>
                              </>}
                              {!isCompany && <button className={compactButton} type="button" onClick={() => updateAccountStatus(account, account.is_active ? 'inactive' : 'active')} disabled={isBusy || ownAccount} title={ownAccount ? t('admin.usersCompanies.selfSuspendBlocked') : undefined}>
                                {isBusy ? <LoaderCircle className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" /> : <ShieldCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
                                {t(account.is_active ? 'admin.usersCompanies.suspend' : 'admin.usersCompanies.activate')}
                              </button>}
                              {!isCompany && <button className={compactButton} type="button" onClick={() => deleteAccount(account)} disabled={isBusy || ownAccount || !account.is_active} title={ownAccount ? t('admin.usersCompanies.selfSuspendBlocked') : undefined}>
                                {isBusy ? <LoaderCircle className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" /> : <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
                                {t('admin.usersCompanies.deleteAccount')}
                              </button>}
                            </div>
                            {ownAccount && <p className="mt-2 text-[10px] text-[#1C221E]/60">{t('admin.usersCompanies.selfSuspendBlocked')}</p>}
    </>;
  };

  return (
    <section className="space-y-8" aria-labelledby="admin-users-title">
      <header className="flex flex-col gap-4 border-b border-[#E5E2D9] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold tracking-wide text-[#A37E5E]">{t(isCompanyView ? 'admin.companies.eyebrow' : 'admin.users.eyebrow')}</p>
          <h1 id="admin-users-title" className="text-xl font-semibold text-[#1C221E] sm:text-2xl">{t(isVerificationQueue && providerType === 'internship_provider' ? 'admin.companies.trainingRequestsTitle' : isVerificationQueue && providerType === 'course_provider' ? 'admin.companies.courseRequestsTitle' : isVerificationQueue ? 'admin.companies.requestsTitle' : providerType === 'internship_provider' ? 'admin.companies.trainingTitle' : providerType === 'course_provider' ? 'admin.companies.coursesTitle' : isCompanyView ? 'admin.companies.title' : 'admin.users.title')}</h1>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-[#1C221E]/70">{t(isVerificationQueue ? 'admin.companies.requestsSubtitle' : providerType === 'internship_provider' ? 'admin.companies.trainingSubtitle' : providerType === 'course_provider' ? 'admin.companies.coursesSubtitle' : isCompanyView ? 'admin.companies.subtitle' : 'admin.users.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          {isCompanyView && <button className={compactButton} type="button" onClick={() => { setAccountStatus('all'); setCompanyStatus(isVerificationQueue ? 'all' : 'pending'); }}>
            <BadgeCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t(isVerificationQueue ? 'admin.companies.allCompanies' : 'admin.companies.requestsButton')}
          </button>}
          {!isVerificationQueue && <button className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 self-start whitespace-nowrap rounded-lg bg-[#2B362E] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1F2822] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto" type="button" onClick={openCreateModal}>
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t(isCompanyView ? 'admin.companies.addCompany' : 'admin.users.addSeeker')}
          </button>}
        </div>
      </header>

      <AnimatePresence initial={false}>
        {feedback && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }} className="flex items-center gap-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm text-[#15803D]" role="status" aria-live="polite">
            <Check className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{feedback}
            <button className="ms-auto inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E]" type="button" onClick={() => setFeedback('')} aria-label={t('common.close')}><X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <label className="block text-sm font-medium text-[#1C221E]" htmlFor="admin-users-search">
            {t('common.search')}
            <span className="relative mt-1 block">
              <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#1C221E]/60" strokeWidth={1.75} aria-hidden="true" />
              <input id="admin-users-search" className={`${fieldClass} ps-9`} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t(isCompanyView ? 'admin.usersCompanies.companySearchPlaceholder' : 'admin.usersCompanies.userSearchPlaceholder')} />
            </span>
          </label>
          {isCompanyView ? (
            <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium text-[#1C221E]" htmlFor="company-verification-filter">
              {t('admin.usersCompanies.verificationFilter')}
              <select id="company-verification-filter" className={`${fieldClass} mt-1`} value={companyStatus} onChange={(event) => setCompanyStatus(event.target.value)}>
                {['all', 'unverified', 'pending', 'verified'].map((value) => <option key={value} value={value}>{t(`admin.usersCompanies.companyStatuses.${value}`)}</option>)}
              </select>
            </label><label className="block text-sm font-medium text-[#1C221E]" htmlFor="company-account-status">{t('admin.usersCompanies.accountFilter')}<select id="company-account-status" className={`${fieldClass} mt-1`} value={accountStatus} onChange={(event) => setAccountStatus(event.target.value)}>{['all', 'active', 'inactive'].map((value) => <option key={value} value={value}>{t(`admin.usersCompanies.accountStatuses.${value}`)}</option>)}</select></label></div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-[#1C221E]" htmlFor="user-role-filter">{t('admin.usersCompanies.roleFilter')}
                <select id="user-role-filter" className={`${fieldClass} mt-1`} value={role} onChange={(event) => setRole(event.target.value)}>
                  {['seeker', 'admin'].map((value) => <option key={value} value={value}>{t(`admin.usersCompanies.roles.${value}`)}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-[#1C221E]" htmlFor="user-status-filter">{t('admin.usersCompanies.accountFilter')}
                <select id="user-status-filter" className={`${fieldClass} mt-1`} value={accountStatus} onChange={(event) => setAccountStatus(event.target.value)}>
                  {['all', 'active', 'inactive'].map((value) => <option key={value} value={value}>{t(`admin.usersCompanies.accountStatuses.${value}`)}</option>)}
                </select>
              </label>
            </div>
          )}
        </div>

        <div id="admin-users-panel" role="region" aria-label={t(isVerificationQueue ? 'admin.companies.requestsTitle' : isCompanyView ? 'admin.companies.title' : 'admin.users.title')} className="mt-6" aria-busy={isLoading}>
          {isLoading ? <SkeletonRows /> : loadError ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-8 text-center" role="alert">
              <CircleAlert className="h-6 w-6 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
              <p className="text-sm text-[#1C221E]/70">{t('admin.usersCompanies.loadError')}</p>
              <button className={`${compactButton} bg-[#2B362E] text-white hover:bg-[#1F2822]`} type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>{t('admin.usersCompanies.retry')}</button>
            </div>
          ) : activeList.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-[#E5E2D9] bg-[#FAF9F5] p-8 text-center">
              {isCompanyView ? <Building2 className="h-6 w-6 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /> : <UserRound className="h-6 w-6 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />}
              <h2 className="text-sm font-semibold text-[#2B362E]">{t('admin.usersCompanies.emptyTitle')}</h2>
              <p className="max-w-prose text-xs leading-relaxed text-[#1C221E]/70">{t('admin.usersCompanies.emptyBody')}</p>
              <button className={`${compactButton} border-[#2B362E] bg-white text-[#2B362E] hover:bg-[#FAF9F5]`} type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}><RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('admin.usersCompanies.refresh')}</button>
              {(query || companyStatus !== 'all' || role !== 'seeker' || accountStatus !== 'all') && <button className={compactButton} type="button" onClick={() => { setSearch(''); setCompanyStatus('all'); setRole('seeker'); setAccountStatus('all'); }}>{t('admin.usersCompanies.clearFilters')}</button>}
            </div>
          ) : (
            <>
              <div className="grid gap-6 md:hidden">
                {activeList.map((account) => {
                  const isCompany = isCompanyView;
                  const isPending = account.verification_status === 'pending';
                  const isVerified = account.verification_status === 'verified';
                  return <article key={`mobile-${account.role || 'company'}-${account.id}`} className="min-w-0 rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm">
                    <p className="break-words text-sm font-semibold text-[#1C221E]"><bdi dir="auto">{account.company_name || account.name || t('admin.usersCompanies.unnamed')}</bdi></p>
                    <p className="mt-1 break-all text-xs text-[#1C221E]/70"><bdi dir="ltr">{account.email}</bdi></p>
                    <p className="mt-4 text-xs text-[#1C221E]/70">{isCompany ? <>{t(`admin.usersCompanies.providerTypes.${account.provider_type || 'untyped'}`)} · <bdi>{displayIndustry(account.industry, t) || t('admin.usersCompanies.focusUnavailable')}</bdi></> : t(`admin.usersCompanies.roles.${account.role}`)}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {isCompany ? <><StatusPill tone={isPending ? 'warning' : isVerified ? 'success' : 'neutral'}>{t(`admin.usersCompanies.companyStatuses.${account.verification_status}`)}</StatusPill>{!account.is_active && <StatusPill tone="error">{t('admin.usersCompanies.accountStatuses.inactive')}</StatusPill>}</> : <StatusPill tone={account.is_active ? 'success' : 'error'}>{t(`admin.usersCompanies.accountStatuses.${account.is_active ? 'active' : 'inactive'}`)}</StatusPill>}
                    </div>
                    <div className="mt-4 border-t border-[#E5E2D9] pt-4">{renderActions(account)}</div>
                  </article>;
                })}
              </div>
              <div className="hidden max-w-full overflow-x-auto rounded-xl border border-[#E5E2D9] md:block">
                <table className="w-full min-w-[720px] border-collapse text-start">
                  <thead className="bg-[#FAF9F5] text-xs text-[#1C221E]/70"><tr>
                    <th className="px-4 py-3 font-semibold text-start">{t('admin.usersCompanies.columns.account')}</th>
                    <th className="px-4 py-3 font-semibold text-start">{isCompanyView ? t('admin.usersCompanies.providerType') : t('admin.usersCompanies.columns.role')}</th>
                    <th className="px-4 py-3 font-semibold text-start">{t(isCompanyView ? 'admin.usersCompanies.columns.verification' : 'admin.usersCompanies.columns.status')}</th>
                    <th className="px-4 py-3 font-semibold text-start">{t('common.actions')}</th>
                  </tr></thead>
                  <tbody className="divide-y divide-[#E5E2D9]">
                    {activeList.map((account) => {
                      const isCompany = isCompanyView;
                      const isPending = account.verification_status === 'pending';
                      const isVerified = account.verification_status === 'verified';
                      return (
                        <tr key={`${account.role || 'company'}-${account.id}`} className="align-top transition-colors duration-150 hover:bg-[#FAF9F5]">
                          <td className={cellPadding}>
                            <p className="text-sm font-semibold text-[#1C221E]"><bdi dir="auto">{account.company_name || account.name || t('admin.usersCompanies.unnamed')}</bdi></p>
                            <p className="mt-1 text-xs text-[#1C221E]/70"><bdi dir="ltr">{account.email}</bdi></p>
                          </td>
                          <td className={`${cellPadding} text-xs text-[#1C221E]/70`}>{isCompany ? <><span className="block font-medium">{t(`admin.usersCompanies.providerTypes.${account.provider_type || 'untyped'}`)}</span><span><bdi>{displayIndustry(account.industry, t) || t('admin.usersCompanies.focusUnavailable')}</bdi></span></> : t(`admin.usersCompanies.roles.${account.role}`)}</td>
                          <td className={cellPadding}>
                            {isCompany ? <div className="flex flex-wrap gap-2"><StatusPill tone={isPending ? 'warning' : isVerified ? 'success' : 'neutral'}>{t(`admin.usersCompanies.companyStatuses.${account.verification_status}`)}</StatusPill>{!account.is_active && <StatusPill tone="error">{t('admin.usersCompanies.accountStatuses.inactive')}</StatusPill>}</div> : <StatusPill tone={account.is_active ? 'success' : 'error'}>{t(`admin.usersCompanies.accountStatuses.${account.is_active ? 'active' : 'inactive'}`)}</StatusPill>}
                          </td>
                          <td className={cellPadding}>
                            {renderActions(account)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-4">
                <PaginationBar page={page} lastPage={lastPage} onChange={setPage} disabled={isLoading} />
              </div>
            </>
          )}
        </div>
      </div>
      <AnimatePresence>
        {accountModal && <AccountModal key={`${accountModal.mode}-${accountModal.account?.role || accountModal.defaultRole}-${accountModal.account?.id || 'new'}`} mode={accountModal.mode} account={accountModal.account} defaultRole={accountModal.defaultRole} defaultProviderType={accountModal.defaultProviderType} allowedRole={accountModal.mode === 'create' ? (isCompanyView ? 'company' : 'seeker') : undefined} ownAccount={accountModal.ownAccount} onClose={() => setAccountModal(null)} onSubmit={saveAccount} t={t} />}
      </AnimatePresence>
    </section>
  );
}
