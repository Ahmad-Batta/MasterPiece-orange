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

export function displayIndustry(value, t) {
  if (value === 'Technology') return t('companyWorkspace.technology');
  return displayCourseValue(value, 'domains', t);
}

export function displayCompanyLocation(value, t) {
  if (!value) return '';
  const match = String(value).match(/^([^,،]+)(?:[,،]\s*(.*))?$/);
  if (!match) return value;
  const city = match[1].trim();
  const area = match[2];
  const key = 'companyOnboarding.governorates';
  const arabic = t(key, { lng: 'ar', returnObjects: true });
  const english = t(key, { lng: 'en', returnObjects: true });
  const code = Object.keys(arabic).find((name) => {
    return city === name || city === english[name] || city === arabic[name] || city === arabic[name].replace(/ّ/g, '');
  });
  if (!code) return value;
  const name = t(`${key}.${code}`);
  if (!area) return name;
  const separator = name === english[code] ? ', ' : '، ';
  return name + separator + area;
}
