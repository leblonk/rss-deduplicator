import { useState } from 'react';

const DEFAULT_FEEDS = [
  'https://feeds.npr.org/1001/rss.xml',  // News
  'https://feeds.npr.org/1002/rss.xml',  // Politics
  'https://feeds.npr.org/1003/rss.xml',  // Business
  'https://feeds.npr.org/1004/rss.xml',  // Technology
  'https://feeds.npr.org/1005/rss.xml',  // Science
  'https://feeds.npr.org/1011/rss.xml',  // Opinion
  'https://feeds.npr.org/1013/rss.xml',  // World
  'https://feeds.npr.org/1014/rss.xml',  // National
  'https://feeds.npr.org/1017/rss.xml',  // Environment
];

export default function Home() {
  const [feeds, setFeeds] = useState(DEFAULT_FEEDS);
  const [threshold, setThreshold] = useState(0.8);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFeedChange = (i, val) => {
    const next = [...feeds];
    next[i] = val;
    setFeeds(next);
  };

  const addFeed = () => setFeeds([...feeds, '']);
  const removeFeed = (i) => setFeeds(feeds.filter((_, j) => j !== i));

  const deduplicate = async () => {
    setLoading(true);
    setError('');
    setResult(null);

    const valid = feeds.filter((f) => f.trim());
    if (valid.length === 0) {
      setError('Enter at least one feed URL');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/deduplicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feeds: valid, threshold }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 24, marginBottom: 8 }}>RSS Deduplicator</h1>
      <p style={{ color: '#666', marginBottom: 8 }}>
        Merge multiple RSS feeds and remove duplicate entries.
      </p>
      <p style={{ marginBottom: 24 }}>
        <a href="/api/feed" style={{ color: '#0070f3' }}>Deduplicated RSS feed</a>
        {' '}(subscribe in your RSS reader) — configure via{' '}
        <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: 4, fontSize: 13 }}>RSS_FEEDS</code>
        {' '}env var or query param <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: 4, fontSize: 13 }}>?feeds=url1,url2</code>
      </p>

      <div style={{ marginBottom: 16 }}>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
          Feed URLs
        </label>
        {feeds.map((url, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <input
              type="url"
              value={url}
              onChange={(e) => handleFeedChange(i, e.target.value)}
              placeholder="https://example.com/feed.xml"
              style={{ flex: 1, padding: '8px 12px', border: '1px solid #ccc', borderRadius: 6 }}
            />
            <button onClick={() => removeFeed(i)} disabled={feeds.length === 1}
              style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: 6, background: '#fff', cursor: 'pointer' }}>
              &times;
            </button>
          </div>
        ))}
        <button onClick={addFeed}
          style={{ padding: '6px 12px', border: '1px solid #ccc', borderRadius: 6, background: '#fff', cursor: 'pointer', fontSize: 13 }}>
          + Add feed
        </button>
      </div>

      <div style={{ marginBottom: 24 }}>
        <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
          Similarity threshold: {threshold}
        </label>
        <input
          type="range"
          min="0.5"
          max="1"
          step="0.05"
          value={threshold}
          onChange={(e) => setThreshold(parseFloat(e.target.value))}
          style={{ width: 200 }}
        />
        <span style={{ marginLeft: 8, fontSize: 13, color: '#666' }}>
          Lower = more aggressive dedup
        </span>
      </div>

      <button onClick={deduplicate} disabled={loading}
        style={{
          padding: '10px 24px', background: '#0070f3', color: '#fff', border: 'none',
          borderRadius: 6, cursor: 'pointer', fontWeight: 600, fontSize: 15,
          opacity: loading ? 0.6 : 1,
        }}>
        {loading ? 'Processing...' : 'Deduplicate'}
      </button>

      {error && (
        <div style={{ marginTop: 16, padding: 12, background: '#fee', borderRadius: 6, color: '#c00' }}>
          {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 24 }}>
          <div style={{
            padding: 12, background: '#f0fdf4', borderRadius: 6, marginBottom: 16,
            border: '1px solid #bbf7d0',
          }}>
            <strong>Results:</strong>{' '}
            {result.totalFetched} entries fetched,{' '}
            {result.duplicatesRemoved} duplicates removed,{' '}
            {result.entries.length} unique entries.
            {result.errors?.length > 0 && (
              <div style={{ marginTop: 8, color: '#d97706' }}>
                <strong>Warnings:</strong> {result.errors.length} feed(s) failed to load.
              </div>
            )}
          </div>

          {result.entries.map((entry, i) => (
            <div key={entry.guid || entry.link || i} style={{
              padding: 12, border: '1px solid #e5e7eb', borderRadius: 6, marginBottom: 8,
            }}>
              <a href={entry.link} target="_blank" rel="noopener noreferrer"
                style={{ fontWeight: 600, color: '#0070f3', textDecoration: 'none', fontSize: 15 }}>
                {entry.title}
              </a>
              <div style={{ fontSize: 13, color: '#666', marginTop: 4 }}>
                {entry._feedTitle}{entry.pubDate ? ` · ${new Date(entry.pubDate).toLocaleDateString()}` : ''}
              </div>
              {entry.contentSnippet && (
                <div style={{ fontSize: 14, color: '#374151', marginTop: 6, lineHeight: 1.4 }}>
                  {entry.contentSnippet.slice(0, 300)}
                  {entry.contentSnippet.length > 300 ? '...' : ''}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
