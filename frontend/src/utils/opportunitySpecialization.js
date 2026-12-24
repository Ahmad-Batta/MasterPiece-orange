import { displayCourseValue } from './profileOptions.js';

const specializationKeys = {
  'artificial intelligence': 'ai',
  'computer science': 'cs',
  'software engineering': 'se',
  'information and cyber security': 'cyber',
  cybersecurity: 'cyber',
  'data science and machine learning': 'data_ml',
  'computer information systems': 'cis',
};

export function localizedSpecialization(value, t) {
  if (!value) return '';
  const key = specializationKeys[value.trim().toLowerCase()];
  if (key) return t(`admin.charts.specializations.${key}`);
  return t(`opportunities.catalogFallback.${value}`, { defaultValue: value });
}

function courseDomain(details) {
  if (!details?.startsWith('Course / دورة:')) return '';
  const line = details.split('\n').find((entry) => entry.startsWith('Domain / المجال: '));
  return line ? line.slice('Domain / المجال: '.length).split(' / ')[0].trim() : '';
}

export function opportunitySpecialization(item, t) {
  const category = item.category?.trim();
  const domain = item.provider_type === 'course_provider' ? courseDomain(item.course_details) : '';

  if (domain) return displayCourseValue(domain, 'domains', t);

  if (category && category.toLowerCase() !== 'engineering') {
    const key = specializationKeys[category.toLowerCase()];
    return key ? t(`admin.charts.specializations.${key}`) : category;
  }

  if (item.target_major_codes?.length) {
    return item.target_major_codes.map((code) => t(`opportunities.catalogFallback.${code}`, { defaultValue: '' }))
      .filter(Boolean).join('، ');
  }

  const providerSpecialization = item.company?.specialization?.trim();
  if (!providerSpecialization || providerSpecialization.toLowerCase() === 'engineering') return '';
  const key = specializationKeys[providerSpecialization.toLowerCase()];
  return key ? t(`admin.charts.specializations.${key}`)
    : displayCourseValue(providerSpecialization, 'domains', t);
}
