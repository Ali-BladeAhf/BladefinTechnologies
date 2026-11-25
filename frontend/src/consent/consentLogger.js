/**
 * Logs a consent record.
 *
 * Phase 1: no-op.
 *
 * Phase 2 seam: replace body with a fire-and-forget POST.
 * Errors must NEVER block or delay the UI.
 *
 *   fetch('/api/consent', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify(record),
 *   }).catch(() => {});
 *
 * @param {import('./consentStore').ConsentRecord} record
 * @returns {void}
 */
export function logConsent(record) {
  void record
}
