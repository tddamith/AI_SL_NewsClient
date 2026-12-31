/**
 * fetch with a deadline that always holds. Use this instead of `signal: AbortSignal.timeout(ms)` in data modules.
 *
 * During `next build` (Cache Components) a slow API failed the build, for two reasons seen together:
 * - the patched fetch can ignore the abort and settle much later, past Next's 50 s limit for filling a `"use cache"` entry;
 * - Next holds a page open until every fetch it patched has settled, so the abandoned request then broke the 60 s page limit.
 * So the caller is released at `ms` whatever fetch does (body included; it rejects like a timed-out fetch), and during the
 * build only, the request goes through the unpatched fetch Next keeps, which it does not wait for. Data modules call this
 * inside `"use cache"` or per-request code; at run time it is the normal Next fetch.
 */
type Fetch = typeof fetch;

export async function fetchWithin(input: string | URL, ms: number, init: RequestInit = {}): Promise<Response> {
  const signal = AbortSignal.timeout(ms);
  const deadline = new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }));
  const request = process.env.NEXT_PHASE === "phase-production-build" ? (fetch as Fetch & { _nextOriginalFetch?: Fetch })._nextOriginalFetch ?? fetch : fetch;
  const load = async () => {
    const res = await request(input, { ...init, signal });
    const body = [101, 204, 205, 304].includes(res.status) ? null : await res.arrayBuffer();
    return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
  };
  return Promise.race([load(), deadline]);
}
