import { Bell, BookOpen, BriefcaseBusiness, CalendarDays, ShieldCheck } from 'lucide-react';

export function notificationIcon(type) {
  if (type === 'new_opportunity') return BriefcaseBusiness;
  if (['course_enrolled_student', 'course_enrolled_provider', 'course_review_created'].includes(type)) return BookOpen;
  if (type === 'interview_updated') return CalendarDays;
  if (type === 'verification_requested' || type === 'verification_decided') return ShieldCheck;
  return Bell;
}

export function notificationText(item, t) {
  const values = {
    title: item.data?.opportunity_title || '',
    company: item.data?.company_name || '',
    status: t(`notifications.status.${item.data?.status}`, { defaultValue: '' }),
  };
  return {
    title: t(`notifications.types.${item.type}.title`, { defaultValue: t('notifications.unknown') }),
    message: t(`notifications.types.${item.type}.message`, { ...values, defaultValue: t('notifications.unknown') }),
  };
}

export function notificationTarget(item, role) {
  if (item.type === 'course_review_created' && role === 'company' && /^[1-9]\d*$/.test(item.data?.opportunity_id)) {
    return `/company/jobs/${item.data.opportunity_id}/reviews`;
  }
  if (item.type === 'new_opportunity' && role === 'seeker') {
    return `/seeker/opportunities/${item.data?.opportunity_id}`;
  }
  if (['application_status', 'interview_updated', 'course_enrolled_student'].includes(item.type) && role === 'seeker') {
    return '/seeker/applications';
  }
  if (['training_application', 'course_enrolled_provider'].includes(item.type) && role === 'company') {
    return `/company/applicants/${item.data?.application_id}`;
  }
  if (item.type === 'verification_decided' && role === 'company') {
    return '/company/profile';
  }
  if (item.type === 'verification_requested' && role === 'admin') {
    return `/admin/companies/${item.data?.company_id}`;
  }
  return null;
}
