function hasText(value) {
  return typeof value === 'string' ? value.trim().length > 0 : typeof value === 'number' && Number.isFinite(value);
}

export function profileChecklist(profile) {
  const edit = '/seeker/profile';
  return [
    { key: 'firstName', complete: hasText(profile.first_name), to: edit },
    { key: 'lastName', complete: hasText(profile.last_name), to: edit },
    { key: 'photo', complete: hasText(profile.image_url), to: edit },
    { key: 'major', complete: hasText(profile.major), to: edit },
    { key: 'location', complete: hasText(profile.city) || hasText(profile.location), to: edit },
    { key: 'phone', complete: hasText(profile.phone), to: edit },
    { key: 'biography', complete: hasText(profile.bio), to: edit },
  ];
}

export function profileCompleteness(profile) {
  const checklist = profileChecklist(profile);
  const completed = checklist.filter((field) => field.complete).length;
  return Math.round(completed / checklist.length * 100);
}

export function hasActivePro(profile) {
  return profile?.plan === 'pro' && Date.parse(profile.plan_expires_at) > Date.now();
}

export function openBilling() {
  window.dispatchEvent(new Event('careerhub:open-billing'));
}
