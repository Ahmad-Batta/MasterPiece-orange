import test from 'node:test';
import assert from 'node:assert/strict';
import { isStrongPassword } from './passwordValidation.js';

test('new passwords need length, both letter cases, a number, and a symbol', () => {
  assert.equal(isStrongPassword('StrongPassword1!'), true);
  for (const value of ['A1!b', 'lowercase1!', 'UPPERCASE1!', 'LettersOnly!', 'Letters123']) {
    assert.equal(isStrongPassword(value), false, value);
  }
});
