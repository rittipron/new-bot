// SKILL-013: LibreTranslate for Thai summaries
// Uses axios (already installed) — no new package required
// Self-hosted (free, no key) or public instance (may need key)
import axios from 'axios';
import { LIBRETRANSLATE_URL, LIBRETRANSLATE_API_KEY } from './config';
import { withRetry } from './helpers';
import { logger } from './logger';

interface LibreTranslateResponse {
  translatedText: string;
}

// Translate English text to Thai via LibreTranslate
// Returns null if URL not configured or request fails — caller uses Ollama fallback
export async function translateToThai(text: string): Promise<string | null> {
  if (!LIBRETRANSLATE_URL || !text.trim()) return null;

  try {
    const result = await withRetry(
      async () => {
        const body: Record<string, string> = {
          q: text,
          source: 'en',
          target: 'th',
          format: 'text',
        };
        if (LIBRETRANSLATE_API_KEY) body['api_key'] = LIBRETRANSLATE_API_KEY;

        const res = await axios.post<LibreTranslateResponse>(
          `${LIBRETRANSLATE_URL}/translate`,
          body,
          { timeout: 15_000 },
        );
        return res.data.translatedText ?? null;
      },
      2,
      1_000,
      'LibreTranslate',
    );
    logger.debug('Translator', `Translated: ${text.slice(0, 60)}…`);
    return result;
  } catch (err) {
    logger.warn('Translator', 'LibreTranslate failed — using Ollama fallback', err);
    return null;
  }
}
