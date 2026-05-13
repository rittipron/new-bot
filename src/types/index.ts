// ─────────────────────────────────────────────────────────────────────────────
// Core domain types for AI Discord News Bot
// ─────────────────────────────────────────────────────────────────────────────

export type NewsCategory =
  | 'IT'
  | 'AI'
  | 'STOCK'
  | 'ECONOMY'
  | 'DISEASE'
  | 'OIL'
  | 'GOLD'
  | 'LOTTERY';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

// ─── RSS ─────────────────────────────────────────────────────────────────────

export interface RssFeed {
  name: string;
  url: string;
  category: NewsCategory;
  enabled: boolean;
}

export interface RawNewsItem {
  title: string;
  link: string;
  contentSnippet: string;
  pubDate: string;
  thumbnail?: string;
  feedName: string;
  feedCategory: NewsCategory;
}

// ─── AI Analysis ─────────────────────────────────────────────────────────────

export interface AnalysisResult {
  summaryEn: string;
  summaryTh: string;
  category: NewsCategory;
  tags: string[];
  importance: number;
}

export interface OllamaRequest {
  model: string;
  prompt: string;
  stream: boolean;
  options?: {
    temperature?: number;
    num_predict?: number;
  };
}

export interface OllamaResponse {
  response: string;
  done: boolean;
}

// ─── Processed News ──────────────────────────────────────────────────────────

export interface ProcessedNewsItem {
  id: string;
  title: string;
  link: string;
  summaryEn: string;
  summaryTh: string;
  category: NewsCategory;
  tags: string[];
  importance: number;
  thumbnail?: string;
  pubDate: string;
  feedName: string;
  processedAt: string;
  isBreaking: boolean;
  matchedKeywords: string[];
}

// ─── Storage ─────────────────────────────────────────────────────────────────

export interface StorageData {
  seenIds: string[];
  sentItems: SentRecord[];
  lastRunAt: string | null;
  stats: BotStats;
}

export interface SentRecord {
  id: string;
  title: string;
  category: NewsCategory;
  sentAt: string;
  channelId: string;
}

export interface BotStats {
  totalFetched: number;
  totalSent: number;
  totalSkipped: number;
  totalErrors: number;
}

// ─── Discord ─────────────────────────────────────────────────────────────────

export interface CategoryMeta {
  color: `#${string}`;
  emoji: string;
  label: string;
  channelName: string;
}

export interface ChannelMap {
  [category: string]: string; // category -> channel ID
}
