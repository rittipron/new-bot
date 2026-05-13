import crypto from 'crypto';
import { logger } from './logger';

// SKILL-004: SHA-256 URL hash for deduplication
export function hashUrl(url: string): string {
  return crypto.createHash('sha256').update(url).digest('hex').slice(0, 16);
}

// SKILL-005: Generic retry with exponential backoff
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxAttempts = 3,
  delayMs = 1_000,
  context = 'retry',
): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === maxAttempts) throw err;
      const wait = delayMs * Math.pow(2, attempt - 1); // 1s → 2s → 4s
      logger.warn(context, `Attempt ${attempt}/${maxAttempts} failed, retrying in ${wait}ms`, err);
      await sleep(wait);
    }
  }
  throw new Error('withRetry: unreachable');
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Truncate a string to maxLen, appending ellipsis if cut. Safe for Discord embed fields.
export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 1) + '…';
}

// Strip all HTML tags from a string
export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').replace(/&[a-z]+;/gi, ' ').trim();
}

// Extract the first <img src="..."> from an HTML string
export function extractImageFromHtml(html: string | undefined): string | undefined {
  if (!html) return undefined;
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match?.[1];
}

// Format a date string to a human-readable locale string
export function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC',
    }) + ' UTC';
  } catch {
    return dateStr;
  }
}
