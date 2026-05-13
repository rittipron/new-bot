// Central pipeline: fetch RSS → AI analysis → dedup → Discord send
import { fetchAllFeeds } from '../rss/rssFetcher';
import { analyzeArticle } from '../ai/ollamaService';
import { buildNewsEmbed, buildBreakingNewsEmbed } from '../discord/embedBuilder';
import { discordService } from '../discord/discordService';
import { storageService } from '../storage/storageService';
import { hashUrl } from '../utils/helpers';
import { logger } from '../utils/logger';
import { BREAKING_NEWS_THRESHOLD, KEYWORD_ALERTS } from '../utils/config';
import type { ProcessedNewsItem, RawNewsItem } from '../types/index';

function detectKeywords(text: string): string[] {
  const lower = text.toLowerCase();
  return KEYWORD_ALERTS.filter((kw) => lower.includes(kw));
}

async function processItem(raw: RawNewsItem): Promise<ProcessedNewsItem | null> {
  const id = hashUrl(raw.link);

  // SKILL-004: Dedup check before any expensive AI call
  if (storageService.isSeen(id)) {
    logger.debug('Processor', `Skipping duplicate: ${raw.title}`);
    await storageService.incrementStat('totalSkipped');
    return null;
  }

  storageService.markSeen(id);
  await storageService.incrementStat('totalFetched');

  try {
    const analysis = await analyzeArticle(raw.title, raw.contentSnippet, raw.feedCategory);
    const matchedKeywords = detectKeywords(`${raw.title} ${raw.contentSnippet}`);
    const isBreaking = analysis.importance >= BREAKING_NEWS_THRESHOLD || matchedKeywords.length > 0;

    return {
      id,
      title: raw.title,
      link: raw.link,
      summaryEn: analysis.summaryEn,
      summaryTh: analysis.summaryTh,
      category: analysis.category,
      tags: analysis.tags,
      importance: analysis.importance,
      thumbnail: raw.thumbnail,
      pubDate: raw.pubDate,
      feedName: raw.feedName,
      processedAt: new Date().toISOString(),
      isBreaking,
      matchedKeywords,
    };
  } catch (err) {
    logger.error('Processor', `AI analysis failed for: ${raw.title}`, err);
    await storageService.incrementStat('totalErrors');
    return null;
  }
}

export async function runNewsCycle(): Promise<void> {
  logger.info('Processor', '=== News cycle started ===');
  const cycleStart = Date.now();

  try {
    const rawItems = await fetchAllFeeds();

    let sent = 0;
    let skipped = 0;
    let errors = 0;

    // Process sequentially to avoid hammering Ollama with concurrent requests
    for (const raw of rawItems) {
      const item = await processItem(raw);

      if (!item) {
        skipped++;
        continue;
      }

      try {
        const embed = item.isBreaking
          ? buildBreakingNewsEmbed(item)
          : buildNewsEmbed(item);

        const messageId = await discordService.sendEmbed(item.category, embed, item.isBreaking);

        if (messageId) {
          await storageService.recordSent({
            id: item.id,
            title: item.title,
            category: item.category,
            sentAt: new Date().toISOString(),
            channelId: discordService.getChannelMap()[item.category] ?? '',
          });
          sent++;
          logger.info('Processor', `Sent [${item.category}] ${item.isBreaking ? '🚨 ' : ''}${item.title}`);
        } else {
          errors++;
        }
      } catch (err) {
        logger.error('Processor', `Failed to send item: ${item.title}`, err);
        errors++;
        await storageService.incrementStat('totalErrors');
      }
    }

    await storageService.updateLastRun();

    const elapsed = ((Date.now() - cycleStart) / 1_000).toFixed(1);
    logger.info('Processor', `=== Cycle done in ${elapsed}s | sent:${sent} skipped:${skipped} errors:${errors} ===`);
  } catch (err) {
    logger.error('Processor', 'Fatal error in news cycle', err);
    await storageService.incrementStat('totalErrors');
  }
}
