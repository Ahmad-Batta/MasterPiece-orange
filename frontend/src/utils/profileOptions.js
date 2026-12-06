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

export function splitLocation(value) {
  const [city = '', ...country] = String(value || '').split(/,\s*/);
  return { city, country: country.join(', ') };
}

export function isTenDigitPhone(value) {
  return /^\d{10}$/.test(value);
}
