function hasText(value) {
  return typeof value === 'string' ? value.trim().length > 0 : typeof value === 'number' && Number.isFinite(value);
}

function hasEntry(items, fields) {
  return Array.isArray(items) && items.some((item) => {
    if (hasText(item)) return true;
    if (!item || typeof item !== 'object') return false;
    return fields.some((field) => hasText(item[field]));
  });
}

export function profileChecklist(profile) {
  const professionalLinks = [profile.linkedin_url, profile.github_url, profile.portfolio_url];
  const groupedSkills = Array.isArray(profile.skills_grouped)
    ? profile.skills_grouped.flatMap((group) => Array.isArray(group?.items) ? group.items : []) : [];
  const profileEdit = '/seeker/profile';
  const careerEdit = '/seeker/onboarding?step=3';

  return [
    { key: 'firstName', complete: hasText(profile.first_name), weight: 5, to: profileEdit },
    { key: 'lastName', complete: hasText(profile.last_name), weight: 5, to: profileEdit },
    { key: 'photo', complete: hasText(profile.image_url), weight: 5, to: profileEdit },
    { key: 'headline', complete: hasText(profile.headline), weight: 8, to: profileEdit },
    { key: 'major', complete: hasText(profile.major), weight: 7, to: profileEdit },
    { key: 'category', complete: Boolean(profile.category_id), weight: 8, to: profileEdit },
    { key: 'location', complete: [profile.city, profile.location].some(hasText), weight: 8, to: profileEdit },
    { key: 'phone', complete: [profile.phone, profile.phone_number].some(hasText), weight: 5, to: profileEdit },
    { key: 'biography', complete: [profile.bio, profile.biography].some(hasText), weight: 12, to: profileEdit },
    { key: 'skills', complete: hasEntry(profile.skills, []) || groupedSkills.some(hasText), weight: 12, to: profileEdit },
    { key: 'education', complete: hasEntry(profile.education, ['degree', 'institution']), weight: 5, to: careerEdit },
    { key: 'experience', complete: hasEntry(profile.experience, ['title', 'role', 'organization', 'company']), weight: 5, to: careerEdit },
    { key: 'projects', complete: hasEntry(profile.projects, ['title', 'name']), weight: 5, to: careerEdit },
    { key: 'links', complete: professionalLinks.some(hasText), weight: 5, to: profileEdit },
    { key: 'cv', complete: Boolean(profile.cv?.has_cv ?? profile.has_cv) || hasText(profile.cv_path), weight: 5, to: '/seeker/onboarding?step=5' },
  ];
}

export function profileCompleteness(profile) {
  return profileChecklist(profile).reduce((score, field) => score + (field.complete ? field.weight : 0), 0);
}

export function hasActivePro(profile) {
  return profile?.plan === 'pro' && Date.parse(profile.plan_expires_at) > Date.now();
}

export function openBilling() {
  window.dispatchEvent(new Event('careerhub:open-billing'));
}
