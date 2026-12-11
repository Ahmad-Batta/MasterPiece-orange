export const countries = [
  'Jordan', 'Palestine', 'Saudi Arabia', 'United Arab Emirates', 'Egypt',
  'Lebanon', 'Iraq', 'Syria', 'Qatar', 'Kuwait', 'Oman', 'Bahrain',
  'United Kingdom', 'United States', 'Canada',
];

export const industries = [
  ['Technology', 'technology'], ['Healthcare', 'healthcare'], ['Education', 'education'],
  ['Engineering', 'engineering'], ['Construction', 'construction'], ['Finance', 'finance'],
  ['Business', 'business'], ['Retail', 'retail'], ['Manufacturing', 'manufacturing'],
  ['Agriculture', 'agriculture'], ['Energy', 'energy'], ['Hospitality', 'hospitality'],
  ['Media', 'media'], ['Arts', 'arts'], ['Law', 'law'], ['Government', 'government'],
  ['Nonprofit', 'nonprofit'], ['Research', 'research'], ['Logistics', 'logistics'], ['Other', 'other'],
];

export const courseDomains = [
  'Web development', 'Mobile development', 'AI and data',
  'Cybersecurity', 'Software engineering and QA', 'UI/UX and product design',
];

export const courseLevels = ['Beginner', 'Intermediate', 'Advanced', 'All levels'];
export const courseOutcomes = ['Practical projects', 'Certificate of completion', 'Practical projects and certificate'];

export function displayCourseValue(value, group, t) {
  if (!value) return '';
  return t(`companyOnboarding.courseOptions.${group}.${value}`, { defaultValue: value });
}

export function displayCompanyHighlight(value, t) {
  const compensation = t(`companyOnboarding.options.compensation.${value}`, { defaultValue: value });
  if (compensation !== value) return compensation;
  const level = displayCourseValue(value, 'levels', t);
  if (level !== value) return level;
  return displayCourseValue(value, 'outcomes', t);
}

export function splitLocation(value) {
  const [city = '', ...country] = String(value || '').split(/,\s*/);
  return { city, country: country.join(', ') };
}

export function isTenDigitPhone(value) {
  return /^\d{10}$/.test(value);
}

export function displayCompanyLocation(value, t) {
  if (!value) return '';
  const [governorate, ...area] = String(value).split(',');
  const known = ['Amman', 'Irbid', 'Zarqa', 'Balqa', 'Madaba', 'Karak', 'Tafilah', 'Maan', 'Aqaba', 'Mafraq', 'Jerash', 'Ajloun'];
  if (!known.includes(governorate.trim())) return value;
  const name = t(`companyOnboarding.governorates.${governorate.trim()}`);
  const separator = name === governorate.trim() ? ', ' : '، ';
  return [name, area.join(',').trim()].filter(Boolean).join(separator);
}
