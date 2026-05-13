import 'dotenv/config';
import type { RssFeed, NewsCategory } from '../types/index';

function requireEnv(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required environment variable: ${key}`);
  return val;
}

function optionalEnv(key: string, defaultValue: string): string {
  return process.env[key] ?? defaultValue;
}

// ─── Discord ─────────────────────────────────────────────────────────────────

export const DISCORD_BOT_TOKEN = requireEnv('DISCORD_BOT_TOKEN');
export const DISCORD_GUILD_ID = requireEnv('DISCORD_GUILD_ID');

// ─── LibreTranslate ──────────────────────────────────────────────────────────

// Self-hosted default: http://localhost:5000
// Public free instance: https://translate.argosopentech.com
export const LIBRETRANSLATE_URL = optionalEnv('LIBRETRANSLATE_URL', 'http://localhost:5000');
export const LIBRETRANSLATE_API_KEY = optionalEnv('LIBRETRANSLATE_API_KEY', '');

// ─── Ollama ──────────────────────────────────────────────────────────────────

export const OLLAMA_URL = optionalEnv('OLLAMA_URL', 'http://localhost:11434');
export const OLLAMA_MODEL = optionalEnv('OLLAMA_MODEL', 'qwen3:8b');
export const OLLAMA_TIMEOUT_MS = parseInt(optionalEnv('OLLAMA_TIMEOUT_MS', '120000'), 10);

// ─── Scheduler ───────────────────────────────────────────────────────────────

export const CRON_SCHEDULE = optionalEnv('CRON_SCHEDULE', '*/5 * * * *');
export const MAX_ITEMS_PER_FEED = parseInt(optionalEnv('MAX_ITEMS_PER_FEED', '5'), 10);

// ─── Storage ─────────────────────────────────────────────────────────────────

export const STORAGE_FILE = optionalEnv('STORAGE_FILE', 'data/storage.json');

// ─── Breaking News & Alerts ──────────────────────────────────────────────────

export const BREAKING_NEWS_THRESHOLD = parseInt(optionalEnv('BREAKING_NEWS_THRESHOLD', '8'), 10);
export const KEYWORD_ALERTS = optionalEnv('KEYWORD_ALERTS', 'AI,AGI,breakthrough,crisis,crash,emergency')
  .split(',')
  .map((k) => k.trim().toLowerCase())
  .filter(Boolean);

// ─── RSS Feeds ────────────────────────────────────────────────────────────────
// All feeds. Set enabled: false to temporarily disable a source.

export const RSS_FEEDS: RssFeed[] = [
  // IT
  { name: 'TechCrunch', url: 'https://techcrunch.com/feed/', category: 'IT', enabled: true },
  { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml', category: 'IT', enabled: true },
  { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index', category: 'IT', enabled: true },

  // AI
  { name: 'OpenAI Blog', url: 'https://openai.com/blog/rss.xml', category: 'AI', enabled: true },
  { name: 'Hugging Face', url: 'https://huggingface.co/blog/feed.xml', category: 'AI', enabled: true },
  { name: 'Google AI Blog', url: 'https://blog.research.google/feeds/posts/default', category: 'AI', enabled: true },

  // Stock / Economy
  // Reuters RSS is defunct since 2020 — replaced with Yahoo Finance
  { name: 'Yahoo Finance', url: 'https://finance.yahoo.com/news/rssindex', category: 'STOCK', enabled: true },
  { name: 'CNBC Markets', url: 'https://www.cnbc.com/id/20910258/device/rss/rss.html', category: 'ECONOMY', enabled: true },

  // Disease / Health
  { name: 'WHO News', url: 'https://www.who.int/rss-feeds/news-english.xml', category: 'DISEASE', enabled: true },
  { name: 'CDC Newsroom', url: 'https://tools.cdc.gov/api/v2/resources/media/316422.rss', category: 'DISEASE', enabled: true },

  // Oil
  { name: 'OilPrice.com', url: 'https://oilprice.com/rss/main', category: 'OIL', enabled: true },

  // Gold — Kitco changed RSS path; using Investing.com gold feed instead
  { name: 'Investing.com Gold', url: 'https://www.investing.com/rss/news_301.rss', category: 'GOLD', enabled: true },

  // Thai Lottery — placeholder; replace with actual source when available
  { name: 'Thai Lottery', url: 'https://example.com/lottery-rss-placeholder.xml', category: 'LOTTERY', enabled: false },
];

// ─── Discord Channel Names ─────────────────────────────────────────────────

export const CHANNEL_NAMES: Record<NewsCategory, string> = {
  AI: 'ai-news',
  IT: 'it-news',
  STOCK: 'stock-news',
  ECONOMY: 'world-economy',
  DISEASE: 'disease-news',
  OIL: 'oil-news',
  GOLD: 'gold-news',
  LOTTERY: 'thai-lottery',
};
