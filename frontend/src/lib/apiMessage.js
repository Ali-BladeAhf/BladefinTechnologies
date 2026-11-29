/**
 * Prefer server-provided toast/validation copy from API responses.
 */
export function apiSuccessMessage(
  payload,
  fallback = 'Your changes were saved successfully.',
) {
  if (payload == null) return fallback
  if (typeof payload === 'string' && payload.trim()) return payload.trim()
  if (typeof payload?.message === 'string' && payload.message.trim()) {
    return payload.message.trim()
  }
  if (typeof payload?.payload === 'string' && payload.payload.trim()) {
    return payload.payload.trim()
  }
  if (
    typeof payload?.payload?.message === 'string' &&
    payload.payload.message.trim()
  ) {
    return payload.payload.message.trim()
  }
  return fallback
}

export function apiErrorMessage(
  errorOrPayload,
  fallback = 'Something went wrong. Please try again.',
) {
  if (errorOrPayload == null) return fallback
  if (typeof errorOrPayload === 'string' && errorOrPayload.trim()) {
    return errorOrPayload.trim()
  }
  if (
    typeof errorOrPayload?.message === 'string' &&
    errorOrPayload.message.trim()
  ) {
    return errorOrPayload.message.trim()
  }
  if (
    typeof errorOrPayload?.payload === 'string' &&
    errorOrPayload.payload.trim()
  ) {
    return errorOrPayload.payload.trim()
  }
  if (
    typeof errorOrPayload?.response?.data?.message === 'string' &&
    errorOrPayload.response.data.message.trim()
  ) {
    return errorOrPayload.response.data.message.trim()
  }
  return fallback
}
