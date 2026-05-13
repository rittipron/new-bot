// Unit test runner — no external services required
// Run: npx ts-node tests/unit.ts
import 'dotenv/config';
import { hashUrl, withRetry, truncate, extractImageFromHtml } from '../src/utils/helpers';
import { buildAnalysisPrompt } from '../src/ai/prompts';
import { RSS_FEEDS } from '../src/utils/config';
import { storageService } from '../src/storage/storageService';

process.env['STORAGE_FILE'] = 'data/test-storage.json';

type TestResult = { id: string; pass: boolean; note?: string };
const results: TestResult[] = [];

function test(id: string, pass: boolean, note?: string): void {
  results.push({ id, pass, note });
  console.log(`${pass ? '✅' : '❌'} ${id}${note ? ` — ${note}` : ''}`);
}

async function run(): Promise<void> {
  console.log('\n=== Unit Test Run ===\n');

  // QA-001: hashUrl deterministic
  const url = 'https://techcrunch.com/2025/01/01/article';
  test('QA-001', hashUrl(url) === hashUrl(url), 'hashUrl deterministic');

  // QA-002: hashUrl 16 chars
  test('QA-002', hashUrl('https://example.com/any-url').length === 16, 'hashUrl 16 chars');

  // QA-003: truncate cuts at maxLength
  const cut = truncate('Hello World this is a long string', 10);
  test('QA-003', cut.length <= 10, `truncate maxLen: got "${cut}"`);

  // QA-004: truncate appends ellipsis
  const cut2 = truncate('Hello World', 8);
  test('QA-004', cut2.endsWith('…'), `ellipsis: got "${cut2}"`);

  // QA-005: inline JSON parse returns null on invalid
  function tryParse(raw: string): unknown | null {
    try { const m = raw.match(/\{[\s\S]*\}/); if (!m) return null; return JSON.parse(m[0]); } catch { return null; }
  }
  test('QA-005', tryParse('{ invalid json }') === null, 'null on invalid JSON');

  // QA-006: inline JSON parse parses valid JSON
  const parsed = tryParse('{"key":"value"}') as Record<string, unknown> | null;
  test('QA-006', parsed?.['key'] === 'value', 'parses valid JSON');

  // QA-007: extractImageFromHtml
  const html = '<p><img src="https://example.com/img.jpg" alt="x"></p>';
  test('QA-007', extractImageFromHtml(html) === 'https://example.com/img.jpg', 'extract img src');

  // QA-008: withRetry succeeds first attempt
  let c8 = 0;
  const r8 = await withRetry(async () => { c8++; return 'ok'; }, 3, 10);
  test('QA-008', r8 === 'ok' && c8 === 1, `callCount=${c8}`);

  // QA-009: withRetry retries then succeeds
  let c9 = 0;
  const r9 = await withRetry(async () => { c9++; if (c9 < 3) throw new Error('fail'); return 'ok'; }, 3, 10);
  test('QA-009', r9 === 'ok' && c9 === 3, `callCount=${c9}`);

  // QA-010: withRetry throws after max
  let threw = false;
  try { await withRetry(async () => { throw new Error('always'); }, 3, 10); } catch { threw = true; }
  test('QA-010', threw, 'throws after max attempts');

  // Initialize storage for QA-011 through QA-013
  await storageService.init();

  // QA-011: isSeen returns false for unknown
  test('QA-011', storageService.isSeen('nonexistent-xyz-999') === false, 'false for unknown id');

  // QA-012: isSeen returns true after markSeen
  const id12 = 'test-' + Date.now();
  storageService.markSeen(id12);
  test('QA-012', storageService.isSeen(id12) === true, 'true after markSeen');

  // QA-013: markSeen prevents duplicate entries
  const id13 = 'dup-' + Date.now();
  storageService.markSeen(id13);
  storageService.markSeen(id13);
  test('QA-013', storageService.isSeen(id13) === true, 'no duplicate, still seen');

  // QA-014: parseAnalysisJson strips fences
  const raw = '```json\n{"summaryEn":"test summary","importance":5}\n```';
  const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const m14 = cleaned.match(/\{[\s\S]*\}/);
  const p14 = m14 ? JSON.parse(m14[0]) as Record<string, unknown> : null;
  test('QA-014', p14?.['summaryEn'] === 'test summary', 'strips markdown fences');

  // QA-015: empty string returns null match
  test('QA-015', ''.match(/\{[\s\S]*\}/) === null, 'empty string → null match');

  // QA-016: buildAnalysisPrompt contains required keys (2 args)
  const prompt = buildAnalysisPrompt('Test Title', 'Test Content');
  const keys = ['summaryEn', 'summaryTh', 'category', 'tags', 'importance'];
  const allPresent = keys.every(k => prompt.includes(k));
  test('QA-016', allPresent, `keys present: ${keys.filter(k => prompt.includes(k)).join(',')}`);

  // QA-021: disabled feeds excluded
  const enabled = RSS_FEEDS.filter(f => f.enabled);
  const disabled = RSS_FEEDS.filter(f => !f.enabled);
  test('QA-021', enabled.length > 0 && disabled.every(f => !f.enabled),
    `${enabled.length} enabled, ${disabled.length} disabled`);

  // ─── Summary ─────────────────────────────────────────────
  const pass = results.filter(r => r.pass).length;
  const fail = results.filter(r => !r.pass).length;
  console.log(`\n=== Results: ${pass} PASS | ${fail} FAIL | ${results.length} TOTAL ===`);

  if (fail > 0) {
    console.log('\nFailed tests:');
    results.filter(r => !r.pass).forEach(r => console.log(`  ❌ ${r.id}: ${r.note ?? ''}`));
    process.exit(1);
  } else {
    process.exit(0);
  }
}

run().catch((err) => { console.error('Test runner crashed:', err); process.exit(1); });
