import { useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { getApiData } from '../utils/apiResponse';
import { getValidationErrors } from '../utils/validationErrors';
import Button from './Button';
import FormField from './FormField';
import ModalShell from './ModalShell';

const statuses = ['Applied', 'Shortlisted', 'Interview Scheduled', 'Offered', 'Rejected'];

export default function CompanyApplicationStatusModal({ application, onClose, onSaved }) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const candidate = application.candidate_profile || application.candidate || {};
  const majorFallback = /^[A-Za-z0-9_]+$/.test(candidate.major || '') ? t('companyApplicants.noHeadline') : candidate.major;
  const [status, setStatus] = useState(statuses.includes(application.status) ? application.status : 'Applied');
  const [interviewDate, setInterviewDate] = useState(application.interview_date?.slice(0, 16) || '');
  const [interviewLink, setInterviewLink] = useState(application.interview_link || '');
  const [notes, setNotes] = useState(application.company_notes || '');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    try {
      const response = await api.patch(`/company/applications/${application.id}/status`, {
        status,
        interview_date: status === 'Interview Scheduled' ? interviewDate || null : null,
        interview_link: status === 'Interview Scheduled' ? interviewLink || null : null,
        company_notes: notes || null,
      });
      onSaved(getApiData(response));
      notify(t('companyApplicants.saved'));
    } catch (requestError) {
      const fields = getValidationErrors(requestError);
      if (fields) setFieldErrors(fields);
      else notify(t('companyApplicants.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  }

  return <ModalShell className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C221E]/50 p-4" onClose={() => !saving && onClose()} canClose={!saving}>
    <section role="dialog" aria-modal="true" aria-labelledby="candidate-title" className="max-h-[90vh] w-full max-w-2xl space-y-6 overflow-y-auto rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <h2 id="candidate-title" className="text-lg font-semibold text-[#2B362E]" dir="auto">{candidate.name || t('companyApplicants.unknown')}</h2>
        <button type="button" className="button-secondary h-10 w-10 px-0" aria-label={t('common.close')} onClick={onClose} disabled={saving}><X className="h-4 w-4" strokeWidth={1.75} /></button>
      </div>
      <div className="space-y-2">
        <p className="text-sm" dir="auto">{candidate.major ? t(`opportunities.catalogFallback.${candidate.major}`, { defaultValue: majorFallback }) : t('companyApplicants.noHeadline')}</p>
        {candidate.email && <a className="text-sm underline" dir="ltr" href={`mailto:${candidate.email}`}>{candidate.email}</a>}
      </div>
      <form className="space-y-4" onSubmit={save}>
        <div><label className="mb-2 block text-sm font-medium text-[#2B362E]" htmlFor="candidate-status">{t('common.status')}</label><select id="candidate-status" className="control-input" value={status} onChange={(event) => setStatus(event.target.value)}>{statuses.map((item) => <option key={item} value={item}>{t(`companyApplicants.status.${item}`)}</option>)}</select>{fieldErrors.status && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.status}</p>}</div>
        {status === 'Interview Scheduled' && <><FormField label={t('companyApplicants.interviewDate')} type="datetime-local" dir="ltr" value={interviewDate} onChange={(event) => setInterviewDate(event.target.value)} error={fieldErrors.interview_date} required /><FormField label={t('companyApplicants.interviewLink')} type="url" dir="ltr" value={interviewLink} onChange={(event) => setInterviewLink(event.target.value)} error={fieldErrors.interview_link} /></>}
        <FormField as="textarea" inputClassName="h-24 py-3" label={t('companyApplicants.notes')} value={notes} onChange={(event) => setNotes(event.target.value)} error={fieldErrors.company_notes} />
        <Button type="submit" loading={saving}>{t('common.save')}</Button>
      </form>
    </section>
  </ModalShell>;
}
