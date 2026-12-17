/**
 * CMS password policy — keep credentials strong without blocking legitimate staff.
 */
const MIN_LENGTH = 8
const MAX_LENGTH = 128

export function validatePasswordStrength(password) {
  const value = String(password ?? '')

  if (value.length < MIN_LENGTH) {
    return {
      ok: false,
      message: `Password must be at least ${MIN_LENGTH} characters.`,
    }
  }

  if (value.length > MAX_LENGTH) {
    return {
      ok: false,
      message: `Password must be at most ${MAX_LENGTH} characters.`,
    }
  }

  if (/\s/.test(value)) {
    return {
      ok: false,
      message: 'Password must not contain spaces.',
    }
  }

  if (!/[a-zA-Z]/.test(value) || !/[0-9]/.test(value)) {
    return {
      ok: false,
      message: 'Password must include at least one letter and one number.',
    }
  }

  return { ok: true, message: '' }
}
