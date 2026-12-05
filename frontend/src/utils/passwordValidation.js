export function isStrongPassword(value) {
  return typeof value === 'string'
    && value.length >= 8
    && /[a-z]/.test(value)
    && /[A-Z]/.test(value)
    && /[0-9]/.test(value)
    && /[^a-zA-Z0-9\s]/.test(value);
}
