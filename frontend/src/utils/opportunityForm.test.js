import test from 'node:test';
import assert from 'node:assert/strict';
import { technologyError, opportunityUpload } from './opportunityForm.js';

test('technology names are compared without case and retain punctuation', () => {
  const names = ['.NET', 'C#'];
  assert.equal(technologyError(names, '.net'), 'provider.technologyDuplicate');
  assert.equal(technologyError(names, 'C++'), '');
  assert.equal(technologyError(names, 'تقنية'), '');
  assert.ok(technologyError(names, ''));
  assert.ok(technologyError(names, 'x'.repeat(51)));
  assert.ok(technologyError(Array(20).fill('Git'), 'Java'));
});

test('a replacement upload preserves empty lists, zero fees and technology names', () => {
  const file = new Blob(['cover'], { type: 'image/png' });
  const data = { technologies: ['.NET', 'C#', 'C++'], required_academic_course_codes: [], course_fee_amount: 0 };
  const body = opportunityUpload(data, file, true);
  assert.equal(body.get('_method'), 'PUT');
  assert.equal(body.get('cover_image').size, file.size);
  assert.deepEqual(JSON.parse(body.get('technologies')), data.technologies);
  assert.equal(body.get('required_academic_course_codes'), '[]');
  assert.equal(body.get('course_fee_amount'), '0');
  assert.equal(opportunityUpload(data, file, false).has('_method'), false);
});
