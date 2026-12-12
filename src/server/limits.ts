// Fast path for every request. Worker isolates may be recycled or run in
// parallel, so enforce the more expensive admissions centrally in D1 too.
export const ROOM_LIMIT = 50;
export const IDLE_MS = 15 * 60_000;
const MINUTE = 60_000;
const MAX_ENTRIES = 4096;
const budgets = {
  page: {burst: 24, perSecond: 2},
  turn: {burst: 30, perSecond: 12}
};
const admissions = {create: 6, join: 30};
type Admission = keyof typeof admissions;
type Bucket = {tokens: number, time: number, create: number, join: number};
const buckets = new Map<string, Bucket>();

// Only use the address supplied by the edge, never a client-provided XFF chain.
// Hosts without this header share a conservative fallback bucket.
function address(request: Request) {
  return request.headers.get('CF-Connecting-IP')?.trim().toLowerCase() || 'unknown';
}

export function tooFast(wait: number, scope: Admission | 'page' | 'turn') {
  const retryAfter = Math.max(1, Math.ceil(wait / 1000));
  const label = scope === 'create' ? '建房次数过多' : scope === 'join' ? '加入次数过多' : '请求过于频繁';
  return Response.json({error: label + '，请在 ' + retryAfter + ' 秒后重试', retryAfter, scope}, {
    status: 429,
    headers: {'Retry-After': String(retryAfter), 'Cache-Control': 'no-store, private'}
  });
}

export function checkBurst(request: Request, scope: keyof typeof budgets) {
  const now = Date.now();
  const key = scope + ':' + address(request);
  const {burst, perSecond} = budgets[scope];
  // Insertion order tracks last use. Evict inactive entries as traffic arrives.
  for (const [id, bucket] of buckets) {
    if (bucket.time > now - MINUTE) break;
    buckets.delete(id);
  }
  const bucket = buckets.get(key) ?? {tokens: burst, time: now, create: 0, join: 0};
  bucket.tokens = Math.min(burst, bucket.tokens + Math.max(0, now - bucket.time) * perSecond / 1000);
  bucket.time = now;
  buckets.delete(key);
  if (buckets.size >= MAX_ENTRIES) buckets.delete(buckets.keys().next().value!);
  buckets.set(key, bucket);
  if (bucket.tokens < 1) return tooFast((1 - bucket.tokens) * 1000 / perSecond, scope);
  bucket.tokens--;
  return null;
}

const encoder = new TextEncoder();
async function counterID(ip: string, scope: Admission, end: number, secret?: string) {
  // The key is a runtime secret on the hosted site. Local builds work without
  // secrets but should supply one before being shared over the public Internet.
  const data = encoder.encode([scope, end, ip].join('|'));
  const digest = secret
    ? await crypto.subtle.sign('HMAC', await crypto.subtle.importKey(
        'raw', encoder.encode(secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']), data)
    : await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest, 0, 16), b => b.toString(16).padStart(2, '0')).join('');
}

// A fixed UTC minute per IP and operation. The guarded UPSERT grants the last
// slot to at most one caller, even when concurrent Workers start cold.
export async function checkAdmission(req: Request, db: D1Database, scope: Admission, secret?: string) {
  const ip = address(req);
  const now = Date.now();
  const bucket = buckets.get('turn:' + ip);
  if (bucket && bucket[scope] > now) return tooFast(bucket[scope] - now, scope);
  const end = now - now % MINUTE + MINUTE;
  const id = await counterID(ip, scope, end, secret);
  const [grant] = await db.batch([
    db.prepare(`INSERT INTO puppy_admission (bucket, used, expires) VALUES (?, 1, ?)
      ON CONFLICT(bucket) DO UPDATE SET used = used + 1 WHERE used < ?`)
      .bind(id, end, admissions[scope]),
    db.prepare(`DELETE FROM puppy_admission WHERE bucket IN
      (SELECT bucket FROM puppy_admission WHERE expires <= ? ORDER BY expires LIMIT 32)`).bind(now)
  ]);
  if (grant.meta.changes === 1) return null;
  if (bucket) bucket[scope] = end;
  return tooFast(end - now, scope);
}
