// SKILL-008: Discord Category Embed Colors — color + emoji + Thai label per category
// RULE-014: Embed fields must respect Discord API limits
import { EmbedBuilder, type APIEmbed } from 'discord.js';
import { truncate, formatDate } from '../utils/helpers';
import type { ProcessedNewsItem, NewsCategory, CategoryMeta } from '../types/index';

const CATEGORY_META: Record<NewsCategory, CategoryMeta> = {
  IT:      { color: '#5865F2', emoji: '💻', label: 'เทคโนโลยี',       channelName: 'it-news' },
  AI:      { color: '#00D166', emoji: '🤖', label: 'ปัญญาประดิษฐ์',   channelName: 'ai-news' },
  STOCK:   { color: '#FAA61A', emoji: '📈', label: 'ตลาดหุ้น',        channelName: 'stock-news' },
  ECONOMY: { color: '#EB459E', emoji: '🌏', label: 'เศรษฐกิจ',        channelName: 'world-economy' },
  DISEASE: { color: '#ED4245', emoji: '🦠', label: 'สุขภาพ/โรค',      channelName: 'disease-news' },
  OIL:     { color: '#57F287', emoji: '🛢️',  label: 'น้ำมัน',          channelName: 'oil-news' },
  GOLD:    { color: '#FEE75C', emoji: '🥇', label: 'ทองคำ',           channelName: 'gold-news' },
  LOTTERY: { color: '#FF73FA', emoji: '🎫', label: 'สลากกินแบ่ง',    channelName: 'thai-lottery' },
};

export function getCategoryMeta(category: NewsCategory): CategoryMeta {
  return CATEGORY_META[category];
}

export function buildNewsEmbed(item: ProcessedNewsItem): APIEmbed {
  const meta = CATEGORY_META[item.category];
  const colorHex = parseInt(meta.color.slice(1), 16);

  const tagsLine = item.tags.length > 0
    ? item.tags.map((t) => `\`${t}\``).join(' ')
    : '​';

  // RULE-014: description max 4096 — both summaries side-by-side
  const description = truncate(
    `🇹🇭 ${item.summaryTh}\n\n🇬🇧 ${item.summaryEn}`,
    4_096,
  );

  const embed = new EmbedBuilder()
    .setColor(colorHex)
    // RULE-014: title max 256
    .setTitle(truncate(`${meta.emoji} ${item.title}`, 256))
    .setDescription(description)
    .addFields(
      {
        name: '🏷️ Tags',
        value: truncate(tagsLine, 1_024),
        inline: true,
      },
      {
        name: '⚡ Importance',
        value: buildImportanceBar(item.importance),
        inline: true,
      },
      {
        name: '📅 Published',
        value: formatDate(item.pubDate),
        inline: true,
      },
      {
        name: '📰 Source',
        value: item.feedName,
        inline: true,
      },
    )
    .setURL(item.link)
    .setFooter({
      text: `${meta.label} • ${item.category}${item.isBreaking ? ' 🚨 BREAKING' : ''}`,
    })
    .setTimestamp(new Date(item.processedAt));

  if (item.thumbnail) {
    embed.setThumbnail(item.thumbnail);
  }

  return embed.toJSON();
}

export function buildBreakingNewsEmbed(item: ProcessedNewsItem): APIEmbed {
  const meta = CATEGORY_META[item.category];
  const colorHex = parseInt(meta.color.slice(1), 16);

  const embed = new EmbedBuilder()
    .setColor(colorHex)
    .setTitle(truncate(`🚨 BREAKING: ${meta.emoji} ${item.title}`, 256))
    .setDescription(
      truncate(
        `**ข่าวด่วน!**\n\n${item.summaryTh}\n\n---\n${item.summaryEn}`,
        4_096,
      ),
    )
    .addFields(
      { name: '🏷️ Keywords', value: item.matchedKeywords.join(', ') || '​', inline: true },
      { name: '⚡ Importance', value: buildImportanceBar(item.importance), inline: true },
    )
    .setURL(item.link)
    .setFooter({ text: `${meta.label} • ${item.feedName} • BREAKING NEWS` })
    .setTimestamp(new Date(item.processedAt));

  if (item.thumbnail) {
    embed.setImage(item.thumbnail);
  }

  return embed.toJSON();
}

export function buildStartupEmbed(feedCount: number, schedule: string): APIEmbed {
  return new EmbedBuilder()
    .setColor(0x57F287) // green
    .setTitle('🟢 AI News Bot — เริ่มทำงานแล้ว')
    .setDescription('บอทพร้อมทำงานแล้ว จะดึงข่าวและส่งมาให้อัตโนมัติ')
    .addFields(
      { name: '📡 แหล่งข่าว', value: `${feedCount} feeds`, inline: true },
      { name: '⏱️ รอบดึงข่าว', value: schedule, inline: true },
    )
    .setTimestamp()
    .toJSON();
}

function buildImportanceBar(score: number): string {
  const filled = Math.round(score);
  const bars = '█'.repeat(filled) + '░'.repeat(10 - filled);
  return `${bars} ${score}/10`;
}
