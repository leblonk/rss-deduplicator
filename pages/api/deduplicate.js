import { processFeeds } from '../../lib/deduplicator';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { feeds, threshold } = req.body;

  if (!feeds || !Array.isArray(feeds) || feeds.length === 0) {
    return res.status(400).json({ error: 'feeds must be a non-empty array of URLs' });
  }

  if (feeds.length > 50) {
    return res.status(400).json({ error: 'Maximum of 50 feeds allowed' });
  }

  try {
    const result = await processFeeds(feeds, threshold ?? 0.8);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
