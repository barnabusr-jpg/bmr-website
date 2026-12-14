import type { NextApiRequest, NextApiResponse } from 'next';
import { isAdminRequest } from '@/lib/routeGuards';

// Tells a page whether the caller is the signed-in admin. Returns nothing else.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!(await isAdminRequest(req))) return res.status(401).json({ admin: false });
  return res.status(200).json({ admin: true });
}
