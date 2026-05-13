// SKILL-001: Master JSON Analysis Prompt — one call, all fields
// RULE-015: Any change here must also update SKILL.md

const CATEGORIES = 'IT | AI | STOCK | ECONOMY | DISEASE | OIL | GOLD | LOTTERY';

// Master prompt: summarize, translate, classify, tag, and score in one Ollama call
export function buildAnalysisPrompt(title: string, content: string): string {
  const snippet = content.slice(0, 1_500); // cap to keep context manageable

  return `You are a news analyst. Analyze the news article below and respond ONLY with a single valid JSON object — no markdown, no explanation, no code fences.

Article Title: ${title}
Article Content: ${snippet}

Required JSON format (all fields mandatory):
{
  "summaryEn": "2-3 sentence English summary of the article",
  "summaryTh": "สรุป 2-3 ประโยคภาษาไทย",
  "category": "${CATEGORIES}",
  "tags": ["tag1", "tag2", "tag3"],
  "importance": 7
}

Rules:
- category: pick exactly one from the list above
- tags: 3-5 short English keywords
- importance: integer 1-10 (10 = global breaking news, 1 = minor update)
- summaryTh: must be written in Thai language (ภาษาไทย)
- Respond ONLY with the JSON object, nothing else
/no_think`;
}

// Fallback: summary only
export function buildSummaryPrompt(title: string, content: string): string {
  const snippet = content.slice(0, 1_000);
  return `Summarize this news in 2-3 clear English sentences. Return only the summary text, no intro phrases.\n\nTitle: ${title}\nContent: ${snippet}`;
}

// Fallback: Thai translation
export function buildTranslationPrompt(text: string): string {
  return `Translate the following English text to Thai. Return only the Thai translation.\n\n${text}`;
}

// Fallback: classification only
export function buildClassificationPrompt(title: string, content: string): string {
  return `Classify this news article into exactly one category: ${CATEGORIES}
Return only the category name, nothing else.
Title: ${title}
Content: ${content.slice(0, 500)}`;
}

// Fallback: tag generation
export function buildTagPrompt(title: string, content: string): string {
  return `Generate 3-5 short English keyword tags for this news article. Return only the tags separated by commas, no explanation.
Title: ${title}
Content: ${content.slice(0, 500)}`;
}

// Fallback: importance score
export function buildImportancePrompt(title: string, summaryEn: string): string {
  return `Rate the global importance of this news from 1 to 10 (10 = global breaking news, 1 = minor update). Return only the number.
Title: ${title}
Summary: ${summaryEn}`;
}
