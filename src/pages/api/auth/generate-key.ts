import type { NextApiRequest, NextApiResponse } from 'next';

// Closed Dec 9, 2026. No caller in the code and no traffic in logs.
export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  res.status(410).json({ error: 'Gone' });
}
