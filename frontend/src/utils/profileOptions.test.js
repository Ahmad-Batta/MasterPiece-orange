import test from 'node:test';
import assert from 'node:assert/strict';
import { countries, industries, isTenDigitPhone, splitLocation } from './profileOptions.js';

test('profile options keep location values and validate ten-digit phone numbers', () => {
  assert.deepEqual(splitLocation('Amman, Jordan'), { city: 'Amman', country: 'Jordan' });
  assert.deepEqual(splitLocation('Amman,Jordan'), { city: 'Amman', country: 'Jordan' });
  assert.deepEqual(splitLocation('Legacy city'), { city: 'Legacy city', country: '' });
  assert.ok(countries.includes('Jordan'));
  assert.ok(industries.some(([value]) => value === 'Healthcare'));
  for (const value of ['0791234567', '1234567890', '9876543210']) {
    assert.equal(isTenDigitPhone(value), true);
  }
  for (const value of ['079123456', '07912345678', '+96279123456', '079 1234567', '123456789a']) {
    assert.equal(isTenDigitPhone(value), false);
  }
});
