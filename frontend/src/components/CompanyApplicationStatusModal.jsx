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
import ProfileAvatar from './ProfileAvatar';
import { localizedSpecialization } from '../utils/opportunitySpecialization';

const statuses = ['Applied', 'Shortlisted', 'Interview Scheduled', 'Offered', 'Rejected'];

export default function CompanyApplicationStatusModal({ application, onClose, onSaved }) {
  const { t, i18n } = useTranslation();
  const { notify } = useToast();
  const candidate = application.candidate_profile || application.candidate || {};
  const majorFallback = /^[A-Za-z0-9_]+$/.test(candidate.major || '') ? t('companyApplicants.noHeadline') : candidate.major;
  const translatedMajor = localizedSpecialization(candidate.major, t);
  const [status, setStatus] = useState(statuses.includes(application.status) ? application.status : 'Applied');
  const [interviewDate, setInterviewDate] = useState(application.interview_date?.slice(0, 16) || '');
  const [interviewLink, setInterviewLink] = useState(application.interview_link || '');
  const [notes, setNotes] = useState(application.company_notes || '');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const fieldAlignment = { textAlign: i18n.language === 'ar' ? 'right' : 'left' };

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

  return <ModalShell className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C221E]/50 p-3 sm:p-4" onClose={() => !saving && onClose()} canClose={!saving}>
    <section role="dialog" aria-modal="true" aria-labelledby="candidate-title" className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[#E5E2D9] bg-white shadow-sm">
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#E5E2D9] px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3"><ProfileAvatar src={candidate.image_url} name={candidate.name} className="h-12 w-12 shrink-0" /><div className="min-w-0 space-y-1" style={fieldAlignment}><h2 id="candidate-title" className="break-words text-lg font-semibold text-[#2B362E]"><bdi dir="auto">{candidate.name || t('companyApplicants.unknown')}</bdi></h2><p className="text-sm text-[#1C221E]/70"><bdi dir="auto">{candidate.major ? translatedMajor === candidate.major ? majorFallback : translatedMajor : t('companyApplicants.noHeadline')}</bdi></p>{candidate.email && <a className="block break-all text-xs text-[#2B362E] underline" href={`mailto:${candidate.email}`}><bdi dir="ltr">{candidate.email}</bdi></a>}</div></div>
        <button type="button" className="button-secondary h-10 w-10 px-0" aria-label={t('common.close')} onClick={onClose} disabled={saving}><X className="h-4 w-4" strokeWidth={1.75} /></button>
      </div>
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={save}><div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
        <div><label className="mb-2 block text-sm font-medium text-[#2B362E]" htmlFor="candidate-status">{t('common.status')}</label><select id="candidate-status" className="control-input" value={status} onChange={(event) => setStatus(event.target.value)}>{statuses.map((item) => <option key={item} value={item}>{t(`companyApplicants.status.${item}`)}</option>)}</select>{fieldErrors.status && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.status}</p>}</div>
        {status === 'Interview Scheduled' && <div className="grid gap-3 sm:grid-cols-2"><FormField label={t('companyApplicants.interviewDate')} type="datetime-local" dir="ltr" value={interviewDate} onChange={(event) => setInterviewDate(event.target.value)} error={fieldErrors.interview_date} required /><FormField label={t('companyApplicants.interviewLink')} type="url" dir="ltr" value={interviewLink} onChange={(event) => setInterviewLink(event.target.value)} error={fieldErrors.interview_link} /></div>}
        <FormField as="textarea" inputClassName="h-20 min-h-20 resize-y py-2" label={t('companyApplicants.notes')} value={notes} onChange={(event) => setNotes(event.target.value)} error={fieldErrors.company_notes} />
        </div><div className="flex shrink-0 flex-wrap gap-2 border-t border-[#E5E2D9] bg-white px-4 py-3 sm:px-6"><Button type="submit" loading={saving}>{t('common.save')}</Button><Button variant="secondary" onClick={onClose} disabled={saving}>{t('common.cancel')}</Button></div>
      </form>
    </section>
  </ModalShell>;
}
