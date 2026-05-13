// SKILL-006: RSS Thumbnail Extraction Priority
// SKILL-007: Parallel Feed Fetch with Concurrency Limit
import Parser from 'rss-parser';
import { RSS_FEEDS, MAX_ITEMS_PER_FEED } from '../utils/config';
import { withRetry, stripHtml, extractImageFromHtml } from '../utils/helpers';
import { logger } from '../utils/logger';
import type { RssFeed, RawNewsItem } from '../types/index';

type CustomFeed = Record<string, unknown>;
type CustomItem = {
  title?: string;
  link?: string;
  contentSnippet?: string;
  content?: string;
  'content:encoded'?: string;
  pubDate?: string;
  isoDate?: string;
  enclosure?: { url?: string };
  'media:content'?: { $?: { url?: string } };
  'media:thumbnail'?: { $?: { url?: string } };
};

const parser = new Parser<CustomFeed, CustomItem>({
  customFields: {
    item: [
      'media:content',
      'media:thumbnail',
      'content:encoded',
    ],
  },
  timeout: 15_000,
});

// SKILL-006: Try thumbnail sources in priority order
function extractThumbnail(item: CustomItem): string | undefined {
  return (
    (item['media:content'] as { $?: { url?: string } } | undefined)?.['$']?.url ||
    (item['media:thumbnail'] as { $?: { url?: string } } | undefined)?.['$']?.url ||
    item.enclosure?.url ||
    extractImageFromHtml(item.content) ||
    extractImageFromHtml(item['content:encoded'])
  );
}

async function fetchFeed(feed: RssFeed, maxItems: number): Promise<RawNewsItem[]> {
  try {
    const parsed = await withRetry(
      () => parser.parseURL(feed.url),
      3,
      2_000,
      `RSS-${feed.name}`,
    );

    const items = parsed.items.slice(0, maxItems);

    return items
      .filter((item) => item.title && item.link)
      .map((item): RawNewsItem => ({
        title: stripHtml(item.title ?? '').trim(),
        link: item.link ?? '',
        contentSnippet: stripHtml(item.contentSnippet ?? item.content ?? '').slice(0, 2_000),
        pubDate: item.isoDate ?? item.pubDate ?? new Date().toISOString(),
        thumbnail: extractThumbnail(item),
        feedName: feed.name,
        feedCategory: feed.category,
      }));
  } catch (err) {
    logger.error('RSS', `Failed to fetch feed: ${feed.name}`, err);
    return [];
  }
}

// SKILL-007: Fetch all enabled feeds in parallel batches
export async function fetchAllFeeds(): Promise<RawNewsItem[]> {
  const enabled = RSS_FEEDS.filter((f) => f.enabled);
  const CONCURRENCY = 5;
  const results: RawNewsItem[] = [];

  for (let i = 0; i < enabled.length; i += CONCURRENCY) {
    const batch = enabled.slice(i, i + CONCURRENCY);
    logger.debug('RSS', `Fetching batch ${Math.floor(i / CONCURRENCY) + 1}: ${batch.map((f) => f.name).join(', ')}`);

    const batchResults = await Promise.all(
      batch.map((feed) => fetchFeed(feed, MAX_ITEMS_PER_FEED)),
    );
    results.push(...batchResults.flat());
  }

  logger.info('RSS', `Fetched ${results.length} total items from ${enabled.length} feeds`);
  return results;
}
