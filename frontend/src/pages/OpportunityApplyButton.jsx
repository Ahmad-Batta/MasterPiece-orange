import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function OpportunityApplyButton({ opportunityId, isUniversityRequirement = false, completedCredits = null }) {
  const { t } = useTranslation();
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
      notify(t('opportunities.applied'));
    } catch (error) {
      if (error.response?.status === 409) {
        notify(t('opportunities.alreadyApplied'));
      } else if (error.response?.data?.errors?.completed_credit_hours) {
        notify(t('opportunities.creditRequirement'), 'error');
      } else {
        notify(t('opportunities.applyError'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }

  return <div className="space-y-2"><button type="button" onClick={apply} disabled={loading || applied || creditsLocked} className="inline-flex h-10 items-center justify-center rounded-lg bg-[#2B362E] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1F2822] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
    {loading ? t('opportunities.applying') : applied ? t('opportunities.appliedButton') : t('opportunities.apply')}
  </button>{creditsLocked && <p className="text-sm text-[#8E6B4D]">{t('opportunities.creditRequirement')}</p>}</div>;
}
