// Small pure helpers for the 6-digit email code box, kept apart so they are easy to test.
export const cleanCode = (s) => s.replace(/\D/g, '').slice(0, 6);
export const isCompleteCode = (s) => /^\d{6}$/.test(s);

export function friendlyOtpError(error) {
  const text = `${error?.code || ''} ${error?.message || ''}`.toLowerCase();
  if (/expired|invalid/.test(text)) return 'That code is wrong or has expired. Check it, or request a new code.';
  return error?.message || 'Something went wrong. Please try again.';
}
