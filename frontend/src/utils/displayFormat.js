export function displayLocale(language) {
  return language?.startsWith('ar') ? 'ar-JO-u-ca-gregory-nu-arab' : 'en-US-u-ca-gregory-nu-latn';
}

export function displayNumber(value, language, fractionDigits) {
  if (value == null || value === '') return '—';
  const options = {};
  if (fractionDigits !== undefined) {
    options.minimumFractionDigits = fractionDigits;
    options.maximumFractionDigits = fractionDigits;
  }
  return new Intl.NumberFormat(displayLocale(language), options).format(value);
}

// Keep the punctuation of clock ranges and other already formatted values.
export function displayDigits(value, language) {
  if (language?.startsWith('ar')) {
    return String(value).replace(/[0-9]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[digit]);
  }
  return String(value).replace(/[٠-٩]/g, (digit) => '0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(digit)]);
}

export function displayDate(value, language, options = { dateStyle: 'medium' }) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  // A calendar date has no time zone. Keep it on the same day everywhere.
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const settings = dateOnly ? { ...options, timeZone: 'UTC' } : options;
  return new Intl.DateTimeFormat(displayLocale(language), settings).format(date);
}
