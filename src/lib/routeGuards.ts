import type { NextApiRequest } from 'next';
import { createClient } from '@supabase/supabase-js';
import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

// True when the request carries a Supabase sign-in token whose email is on the ADMIN_EMAILS list.
export async function isAdminRequest(req: NextApiRequest): Promise<boolean> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !supabaseUrl || !anonKey) return false;
  try {
    const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await authClient.auth.getUser(token);
    if (error || !data?.user) return false;
    const allowed = (process.env.ADMIN_EMAILS || process.env.ADMIN_EMAIL || '')
      .split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
    if (allowed.length === 0) return false;
    return allowed.includes((data.user.email || '').toLowerCase());
  } catch {
    return false;
  }
}

// Per-IP rate limit. If Upstash is unreachable the request is allowed, so a Redis outage never
// locks real stakeholders out of their survey.
export async function rateLimitOk(
  req: NextApiRequest,
  prefix: string,
  max: number,
  window: Parameters<typeof Ratelimit.slidingWindow>[1]
): Promise<boolean> {
  try {
    const redis = Redis.fromEnv();
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    const limiter = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(max, window), prefix: 'rl:' + prefix });
    const { success } = await limiter.limit(ip);
    return success;
  } catch {
    return true;
  }
}
