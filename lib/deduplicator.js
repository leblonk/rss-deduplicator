import Parser from 'rss-parser';
import stringSimilarity from 'string-similarity';

const parser = new Parser();

function normalize(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isDuplicate(a, b, threshold) {
  if (a.link && b.link && a.link === b.link) return true;
  if (a.guid && b.guid && a.guid === b.guid) return true;

  const titleA = normalize(a.title || '');
  const titleB = normalize(b.title || '');
  if (!titleA || !titleB) return false;

  if (titleA === titleB) return true;

  const similarity = stringSimilarity.compareTwoStrings(titleA, titleB);
  return similarity >= threshold;
}

function pickBest(a, b) {
  const aLen = (a.content || a.contentSnippet || '').length;
  const bLen = (b.content || b.contentSnippet || '').length;
  return aLen >= bLen ? a : b;
}

export async function fetchFeeds(urls) {
  const results = await Promise.allSettled(
    urls.map(async (url) => {
      const feed = await parser.parseURL(url);
      return feed.items.map((item) => ({
        ...item,
        _feedTitle: feed.title || url,
        _feedUrl: url,
      }));
    })
  );

  const entries = [];
  const errors = [];

  results.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      entries.push(...result.value);
    } else {
      errors.push({ url: urls[i], error: result.reason.message });
    }
  });

  return { entries, errors };
}

export function deduplicate(entries, threshold = 0.8) {
  const unique = [];

  for (const entry of entries) {
    let matched = false;

    for (let i = 0; i < unique.length; i++) {
      if (isDuplicate(entry, unique[i], threshold)) {
        unique[i] = pickBest(entry, unique[i]);
        matched = true;
        break;
      }
    }

    if (!matched) {
      unique.push(entry);
    }
  }

  const duplicatesRemoved = entries.length - unique.length;

  unique.sort((a, b) => {
    const dateA = a.isoDate ? new Date(a.isoDate) : new Date(0);
    const dateB = b.isoDate ? new Date(b.isoDate) : new Date(0);
    return dateB - dateA;
  });

  return { entries: unique, duplicatesRemoved };
}

export async function processFeeds(urls, threshold = 0.8) {
  const { entries, errors } = await fetchFeeds(urls);
  const { entries: unique, duplicatesRemoved } = deduplicate(entries, threshold);
  return { entries: unique, duplicatesRemoved, totalFetched: entries.length, errors };
}
