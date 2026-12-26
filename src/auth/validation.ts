//src\components\auth\validation.ts

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const common = new Set(['password', 'password1', '12345678', '123456789', '1234567890', 'qwertyuiop', '11111111', 'iloveyou', 'admin123', 'letmein123']);

/** Guidance shown while typing. Only the length is enforced, because length matters most. */
export const passwordRules: {id: string; label: string; test: (password: string) => boolean}[] = [
  {id: 'length', label: 'At least 8 characters', test: p => p.length >= 8},
  {id: 'case', label: 'Upper and lowercase letters', test: p => /[a-z]/.test(p) && /[A-Z]/.test(p)},
  {id: 'number', label: 'A number', test: p => /\d/.test(p)},
  {id: 'symbol', label: 'A symbol', test: p => /[^A-Za-z0-9]/.test(p)},
];

/** Returns an error message, or '' when the password is acceptable. */
export function passwordError(password: string) {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (common.has(password.toLowerCase())) return 'That password is too common. Choose a different one.';
  return '';
}

export const strengthLabels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'] as const;

/** 0 = too short, 4 = strong. */
export function passwordStrength(password: string): 0 | 1 | 2 | 3 | 4 {
  if (password.length < 8) return 0;
  const passed = passwordRules.filter(rule => rule.test(password)).length - 1; // length rule is a given here
  const bonus = password.length >= 12 ? 1 : 0;
  return Math.min(4, Math.max(1, passed + 1 + bonus)) as 1 | 2 | 3 | 4;
}

const authPrefixes = ['/login', '/signup', '/forgot-password', '/reset-password', '/verify-email'];

/** Only allow redirects to paths inside this site, and never back into the auth screens. */
export function safeRedirect(target: unknown, fallback = '/dashboard') {
  if (typeof target !== 'string' || !target.startsWith('/') || target.startsWith('//') || target.includes('\\')) return fallback;
  return authPrefixes.some(prefix => target === prefix || target.startsWith(prefix + '/') || target.startsWith(prefix + '?')) ? fallback : target;
}