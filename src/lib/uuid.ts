/**
 * UUID v4 generator. Used for idempotency keys on payment intents.
 * Uses crypto.randomUUID where available (all modern browsers + node 19+),
 * falls back to a manual implementation otherwise.
 */
export function uuidv4(): string {
  // The `'randomUUID' in crypto` narrowing collides with the outer
  // `typeof crypto !== 'undefined'` check — TS narrows crypto to `never`
  // in the fallback branch. Hoisting the global to a local with an explicit
  // type fixes that without the runtime semantics changing.
  const c: Crypto | undefined =
    typeof crypto !== 'undefined' ? crypto : undefined;
  if (c?.randomUUID) {
    return c.randomUUID();
  }
  if (!c) {
    // Both modern Edge runtimes and every browser we support expose
    // `crypto`; falling through here means we're in a stripped-down env
    // (some old test harnesses). Throw clearly rather than emit a
    // not-actually-random id.
    throw new Error('uuidv4: no Web Crypto API available');
  }
  const bytes = new Uint8Array(16);
  c.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
