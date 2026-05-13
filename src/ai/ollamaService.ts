// SKILL-002: Ollama Fallback Chain
// SKILL-003: Strip Markdown from Ollama JSON response
// SKILL-013: Google Translate for Thai summaries
import axios from 'axios';
import { OLLAMA_URL, OLLAMA_MODEL, OLLAMA_TIMEOUT_MS } from '../utils/config';
import { withRetry } from '../utils/helpers';
import { logger } from '../utils/logger';
import { translateToThai } from '../utils/translator';
import type { AnalysisResult, OllamaRequest, OllamaResponse, NewsCategory } from '../types/index';
import {
  buildAnalysisPrompt,
  buildSummaryPrompt,
  buildTranslationPrompt,
  buildClassificationPrompt,
  buildTagPrompt,
  buildImportancePrompt,
} from './prompts';

const VALID_CATEGORIES = new Set<NewsCategory>([
  'IT', 'AI', 'STOCK', 'ECONOMY', 'DISEASE', 'OIL', 'GOLD', 'LOTTERY',
]);

const DEFAULT_RESULT: AnalysisResult = {
  summaryEn: '',
  summaryTh: '',
  category: 'IT',
  tags: [],
  importance: 5,
};

// Low-level: send a single prompt to Ollama and return the raw response text
async function callOllama(prompt: string): Promise<string> {
  const body: OllamaRequest = {
    model: OLLAMA_MODEL,
    prompt,
    stream: false,
    // num_predict 2048: qwen3 thinking mode consumes tokens before JSON output
    options: { temperature: 0.3, num_predict: 2048 },
  };

  const res = await axios.post<OllamaResponse>(
    `${OLLAMA_URL}/api/generate`,
    body,
    { timeout: OLLAMA_TIMEOUT_MS },
  );

  return res.data.response.trim();
}

// SKILL-003: Strip thinking blocks + markdown fences, then extract the first JSON object
function parseAnalysisJson(raw: string): AnalysisResult | null {
  try {
    const cleaned = raw
      .replace(/<think>[\s\S]*?<\/think>/gi, '') // strip qwen3 thinking blocks
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();

    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;

    const parsed = JSON.parse(match[0]) as Partial<AnalysisResult>;

    const category = (parsed.category as string ?? '').toUpperCase() as NewsCategory;
    const safeCategory: NewsCategory = VALID_CATEGORIES.has(category) ? category : 'IT';

    return {
      summaryEn: String(parsed.summaryEn ?? ''),
      summaryTh: String(parsed.summaryTh ?? ''),
      category: safeCategory,
      tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
      importance: Math.min(10, Math.max(1, Number(parsed.importance ?? 5))),
    };
  } catch {
    return null;
  }
}

// SKILL-002: Three-tier fallback chain
export async function analyzeArticle(
  title: string,
  content: string,
  feedCategory: NewsCategory,
): Promise<AnalysisResult> {
  // Tier 1: Master JSON prompt
  try {
    const raw = await withRetry(
      () => callOllama(buildAnalysisPrompt(title, content)),
      2,
      2_000,
      'Ollama-master',
    );
    const result = parseAnalysisJson(raw);
    if (result) {
      logger.debug('Ollama', `Master prompt succeeded for: ${title}`);
      // SKILL-013: override Ollama Thai with Google Translate if available
      const translated = await translateToThai(result.summaryEn);
      if (translated) result.summaryTh = translated;
      return result;
    }
    logger.warn('Ollama', 'Master prompt returned unparseable JSON, falling back');
  } catch (err) {
    logger.warn('Ollama', 'Master prompt failed, falling back', err);
  }

  // Tier 2: Individual prompts in parallel — allSettled so partial failures are OK
  try {
    const [summaryEnResult, summaryThResult, categoryResult, tagsResult, importanceResult] =
      await Promise.allSettled([
        callOllama(buildSummaryPrompt(title, content)),
        callOllama(buildTranslationPrompt(title)),
        callOllama(buildClassificationPrompt(title, content)),
        callOllama(buildTagPrompt(title, content)),
        callOllama(buildImportancePrompt(title, content.slice(0, 200))),
      ]);

    const summaryEn = summaryEnResult.status === 'fulfilled' ? summaryEnResult.value : title;
    // SKILL-013: prefer Google Translate; fall back to Ollama translation
    const translatedTh = await translateToThai(summaryEn);
    const summaryTh = translatedTh
      ?? (summaryThResult.status === 'fulfilled' ? summaryThResult.value : title);

    const rawCat = (categoryResult.status === 'fulfilled' ? categoryResult.value : feedCategory)
      .trim()
      .toUpperCase() as NewsCategory;
    const category: NewsCategory = VALID_CATEGORIES.has(rawCat) ? rawCat : feedCategory;

    const tagsRaw = tagsResult.status === 'fulfilled' ? tagsResult.value : '';
    const tags = tagsRaw.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 5);

    const importanceRaw = importanceResult.status === 'fulfilled' ? importanceResult.value : '5';
    const importance = Math.min(10, Math.max(1, parseInt(importanceRaw, 10) || 5));

    logger.debug('Ollama', `Fallback chain completed for: ${title}`);
    return { summaryEn, summaryTh, category, tags, importance };
  } catch (err) {
    logger.error('Ollama', 'All fallback tiers failed — using defaults', err);
  }

  // Tier 3: Static defaults — never crash the pipeline
  const tier3Th = await translateToThai(title);
  return { ...DEFAULT_RESULT, summaryEn: title, summaryTh: tier3Th ?? title, category: feedCategory };
}
