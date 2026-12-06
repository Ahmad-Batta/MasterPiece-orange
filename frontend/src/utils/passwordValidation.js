export function passwordChecks(value = '') {
  return [
    { key: 'length', met: value.length >= 8 },
    { key: 'uppercase', met: /[A-Z]/.test(value) },
    { key: 'lowercase', met: /[a-z]/.test(value) },
    { key: 'number', met: /[0-9]/.test(value) },
    { key: 'symbol', met: /[^a-zA-Z0-9\s]/.test(value) },
  ];
}

export function isStrongPassword(value) {
  return typeof value === 'string' && passwordChecks(value).every((check) => check.met);
}
