import type { NextApiRequest, NextApiResponse } from 'next';

// Closed Dec 14, 2026. Only unused components called this route, and the logs showed no traffic in 30 days.
export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  res.status(410).json({ error: 'Gone' });
}
