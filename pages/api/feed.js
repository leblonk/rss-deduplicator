import { processFeeds } from '../../lib/deduplicator';
import { buildRssFeed } from '../../lib/feed-builder';

const DEFAULT_FEEDS = [
  'https://feeds.npr.org/1001/rss.xml',  // News
  'https://feeds.npr.org/1002/rss.xml',  // Politics
  'https://feeds.npr.org/1003/rss.xml',  // Business
  'https://feeds.npr.org/1004/rss.xml',  // Technology
  'https://feeds.npr.org/1005/rss.xml',  // Science
  'https://feeds.npr.org/1011/rss.xml',  // Opinion
  'https://feeds.npr.org/1013/rss.xml',  // World
  'https://feeds.npr.org/1014/rss.xml',  // National
  'https://feeds.npr.org/1016/rss.xml',  // Education
  'https://feeds.npr.org/1017/rss.xml',  // Environment
];

function getFeeds(req) {
  if (process.env.RSS_FEEDS) {
    return process.env.RSS_FEEDS.split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (req.query.feeds) {
    return req.query.feeds.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return DEFAULT_FEEDS;
}

export default async function handler(req, res) {
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const path = '/api/feed';
  const feedUrl = `${proto}://${req.headers.host}${path}`;
  const feeds = getFeeds(req);

  try {
    const { entries, duplicatesRemoved, totalFetched, errors } = await processFeeds(feeds);

    if (entries.length === 0) {
      return res.status(200)
        .setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
        .send(buildRssFeed([], feedUrl, feeds));
    }

    const xml = buildRssFeed(entries, feedUrl, feeds);
    res.status(200)
      .setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
      .setHeader('X-Duplicates-Removed', duplicatesRemoved)
      .setHeader('X-Total-Fetched', totalFetched)
      .setHeader('X-Feed-Errors', errors.length)
      .send(xml);
  } catch (error) {
    res.status(500).send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Error</title>
    <description>${error.message}</description>
  </channel>
</rss>`);
  }
}
