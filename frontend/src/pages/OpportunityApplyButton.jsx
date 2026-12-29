import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Button from '../components/Button';

export default function OpportunityApplyButton({
  opportunityId, onApplied, isCourse = false, isUniversityRequirement = false, completedCredits = null, fullWidth = false,
}) {
  const { t } = useTranslation();
  const action = isCourse ? 'opportunities.enrollment' : 'opportunities';
  const { role } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false);
  const creditsLocked = role === 'seeker' && isUniversityRequirement && completedCredits !== null && completedCredits < 90;

  async function apply() {
    if (creditsLocked) return;
    if (!role) {
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }
    if (role !== 'seeker') {
      notify(t('opportunities.seekerOnly'), 'error');
      return;
    }

    setLoading(true);
    try {
      await api.post(`/jobs/${opportunityId}/apply`);
      setApplied(true);
      onApplied?.();
      notify(t(action + '.applied'));
    } catch (error) {
      if (error.response?.status === 409) {
        notify(t(action + '.alreadyApplied'));
      } else if (error.response?.data?.errors?.completed_credit_hours) {
        notify(t('opportunities.creditRequirement'), 'error');
      } else {
        notify(t(action + '.applyError'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }

  return <div className={`${fullWidth ? 'w-full' : ''} space-y-2`}><Button className={fullWidth ? 'w-full' : ''} onClick={apply} loading={loading} disabled={applied || creditsLocked}>
    {loading ? t(action + '.applying') : applied ? t(action + '.appliedButton') : t(action + '.apply')}
  </Button>{creditsLocked && <p className="text-sm text-[#8E6B4D]">{t('opportunities.creditRequirement')}</p>}</div>;
}
