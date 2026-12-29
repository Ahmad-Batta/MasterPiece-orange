import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import i18next from 'i18next';
import { displayNumber, displayDigits, displayDate } from './displayFormat.js';
import { displayCompanyLocation } from './profileOptions.js';

test('numbers follow the UI language and keep payment precision', () => {
  assert.equal(displayNumber(0, 'ar'), '٠');
  assert.equal(displayNumber(0, 'en'), '0');
  assert.equal(displayNumber('1234567.875', 'ar', 3), '١٬٢٣٤٬٥٦٧٫٨٧٥');
  assert.equal(displayNumber('1234567.875', 'en', 3), '1,234,567.875');
  assert.equal(displayNumber(5, 'ar', 2), '٥٫٠٠');
  assert.equal(displayNumber(5, 'en', 3), '5.000');
  assert.equal(displayDigits('12:00–13:30', 'ar'), '١٢:٠٠–١٣:٣٠');
  assert.equal(displayDigits('١ / ٦', 'en'), '1 / 6');
});

test('calendar dates keep their Gregorian day and year', () => {
  const options = { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Los_Angeles' };
  assert.equal(displayDate('2026-01-01', 'ar', options), '١ كانون الثاني ٢٠٢٦');
  assert.equal(displayDate('2026-01-01', 'en', options), 'January 1, 2026');
  assert.equal(displayDate('invalid', 'ar'), null);
});

test('switching languages updates catalog names and plural counts without altering free text', async () => {
  const resources = {};
  for (const language of ['ar', 'en']) {
    const file = new URL(`../locales/${language}.json`, import.meta.url);
    resources[language] = { translation: JSON.parse(readFileSync(file, 'utf8')) };
  }
  const i18n = i18next.createInstance();
  await i18n.init({ resources, lng: 'ar' });
  i18n.services.formatter.add('digits', displayDigits);
  assert.equal(displayCompanyLocation('Amman, Area 12', i18n.t), 'عمّان، Area 12');
  assert.equal(displayCompanyLocation('Free text, Amman', i18n.t), 'Free text, Amman');
  assert.match(i18n.t('academic.completedCount', { count: 4 }), /٤/);
  await i18n.changeLanguage('en');
  assert.equal(displayCompanyLocation('عمّان', i18n.t), 'Amman');
  assert.equal(displayCompanyLocation('عمان، Area 12', i18n.t), 'Amman, Area 12');
  assert.match(i18n.t('academic.completedCount', { count: 4 }), /4/);
});

test('cover guidance, technology limits and phone examples use localized digits in reading order', () => {
  for (const language of ['ar', 'en']) {
    const file = new URL(`../locales/${language}.json`, import.meta.url);
    const { provider, companyOnboarding, validation } = JSON.parse(readFileSync(file, 'utf8'));
    const hint = provider.coverHint;
    const limits = provider.technologyLimit;
    assert.ok(hint.includes(displayDigits('16:9', language)));
    assert.ok(hint.includes(displayDigits('2 MB', language)));
    assert.ok(provider.coverInvalid.includes(displayDigits('2 MB', language)));
    assert.deepEqual(limits.match(/[0-9٠-٩]+/g), ['1', '50', '20'].map((n) => displayDigits(n, language)));
    assert.ok(companyOnboarding.phoneRule.includes(displayDigits('07', language)));
    assert.ok(validation.tenDigitPhone.includes(displayDigits('0791234567', language)));
    if (language === 'ar') {
      assert.ok(hint.includes('\u2066١٦:٩\u2069'));
      assert.ok(companyOnboarding.phoneInvalid.includes('\u2066+٩٦٢\u2069'));
    }
  }
});
