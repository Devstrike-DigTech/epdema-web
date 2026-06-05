/**
 * Reject anything that isn't a relative same-origin path. Prevents
 * open-redirect attacks like `?redirect=https://evil.com`.
 *
 * Accepts:
 *   /dashboard
 *   /events/abc/room
 *   /invitations/abc?foo=bar
 *
 * Rejects:
 *   https://evil.com
 *   //evil.com
 *   javascript:alert(1)
 *   (anything not starting with a single `/`)
 */
export function safeRedirectPath(input: string | null | undefined, fallback: string): string {
  if (!input) return fallback;
  // Must start with a single slash, not `//` (protocol-relative URL).
  if (!input.startsWith('/') || input.startsWith('//')) return fallback;
  // No control characters / unusual schemes hiding in there.
  if (/[\x00-\x1f]/.test(input)) return fallback;
  return input;
}
