const DEFAULT_LIMIT = 100
const MAX_LIMIT = 200

/**
 * Cap list endpoints so unbounded queries cannot be used as a DoS vector.
 */
export function parseListLimit(query, { defaultLimit = DEFAULT_LIMIT, maxLimit = MAX_LIMIT } = {}) {
  const raw = Number(query?.limit)
  if (!Number.isFinite(raw) || raw <= 0) return defaultLimit
  return Math.min(Math.floor(raw), maxLimit)
}

export function parseListSkip(query, { maxSkip = 10_000 } = {}) {
  const raw = Number(query?.skip ?? query?.offset ?? 0)
  if (!Number.isFinite(raw) || raw <= 0) return 0
  return Math.min(Math.floor(raw), maxSkip)
}
