function cdata(str) {
  return `<![CDATA[${String(str)}]]>`;
}

export function buildRssFeed(entries, feedUrl, sourceFeeds) {
  const now = new Date().toUTCString();

  const items = entries.map((entry) => {
    const title = entry.title || 'Untitled';
    const link = entry.link || '';
    const guid = entry.guid || entry.link || '';
    const pubDate = entry.isoDate
      ? new Date(entry.isoDate).toUTCString()
      : now;
    const description = entry.contentSnippet || entry.content || '';
    const sourceTitle = entry._feedTitle || '';

    return `    <item>
      <title>${cdata(title)}</title>
      <link>${cdata(link)}</link>
      <guid isPermaLink="true">${cdata(guid)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${cdata(description)}</description>
      <source url="${cdata(link)}">${cdata(sourceTitle)}</source>
    </item>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${cdata('Deduplicated RSS Feed')}</title>
    <link>${cdata(feedUrl)}</link>
    <description>${cdata('Aggregated and deduplicated feed from ' + sourceFeeds.length + ' source(s)')}</description>
    <language>en-us</language>
    <lastBuildDate>${now}</lastBuildDate>
    <atom:link href="${cdata(feedUrl)}" rel="self" type="application/rss+xml"/>
${items.join('\n')}
  </channel>
</rss>`;
}
