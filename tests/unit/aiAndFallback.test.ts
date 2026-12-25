import { describe, expect, it, vi } from 'vitest';
import { BUILTIN_MARKETS, BUILTIN_PLATFORMS, DEMO_DEFAULT_INPUT } from '../../src/data';
import {
  classifyFetchError,
  parseAndValidateAiPayload
} from '../../src/modules/ai-provider/aiClient';
import { DEFAULT_AI_CONFIG } from '../../src/modules/ai-provider/presets';
import { buildCrossCulturalPrompt } from '../../src/modules/ai-provider/promptBuilder';
import { runCopyGenerationBatch } from '../../src/modules/copy-generator/orchestrator';
import type { WorkbenchInput } from '../../src/types';

const sampleInput: WorkbenchInput = {
  workbenchMode: 'matrix',
  industryMarketingMode: 'foreign_trade_home',
  sourceContent: DEMO_DEFAULT_INPUT.sourceContent,
  industryId: 'windows_doors',
  brandOrProductName: 'TestBrand',
  targetAudience: '企业采购商',
  contentGoal: '获取询盘',
  expressionStyle: '专业可信',
  creativityLevel: 'balanced',
  factAnchors: { ...DEMO_DEFAULT_INPUT.factAnchors },
  selectedMarketIds: ['us'],
  marketLanguageOverrides: {},
  selectedPlatformIds: ['youtube'],
  platformContentTypes: {},
  generationScope: 'all',
  focusMarketId: 'us',
  focusPlatformId: 'youtube',
  selectedPairs: []
};

describe('AI Engine Prompting, JSON Validation, Error Diagnostics & Automatic Fallback', () => {
  it('constructs 12-dimension prompt with strict anti-fabrication guardrails', () => {
    const us = BUILTIN_MARKETS.find((m) => m.id === 'us')!;
    const yt = BUILTIN_PLATFORMS.find((p) => p.id === 'youtube')!;
    const { systemPrompt, userPrompt } = buildCrossCulturalPrompt({
      input: sampleInput,
      market: us,
      platform: yt
    });

    expect(systemPrompt).toContain('严禁虚构');
    expect(userPrompt).toContain('12. 【事实锚点与禁止虚构红线】');
    expect(userPrompt).toContain('外贸 / 家居建材模式');
    expect(userPrompt).toContain('Sound insulation');
  });

  it('parses fenced JSON from model responses and rejects malformed output', () => {
    const valid = parseAndValidateAiPayload(`\`\`\`json
{
  "market": "北美市场",
  "country": "美国",
  "platform": "YouTube",
  "language": "en-US",
  "content_type": "标准视频",
  "title": "Quieter Rooms Without Sacrificing Curb Appeal",
  "body": "Practical breakdown of custom windows.",
  "cta": "Check specs below.",
  "hashtags": ["CustomWindows", "#HomeUpgrade"],
  "chinese_translation": "不牺牲建筑美感的静音门窗方案。",
  "localization_reason": "直击美国居家静音与外观平衡需求。",
  "variants": {
    "professional": "Spec-led version.",
    "natural": "Everyday version.",
    "creative": "Hook-led version."
  }
}
\`\`\``);
    expect(valid.title).toContain('Quieter Rooms');
    expect(valid.hashtags).toEqual(['#CustomWindows', '#HomeUpgrade']);

    expect(() => parseAndValidateAiPayload('Not a JSON response')).toThrow();
  });

  it('classifies CORS, 401 auth, 404 model, and 429 rate-limit errors accurately', () => {
    expect(classifyFetchError(new TypeError('Failed to fetch')).errorType).toBe('cors');
    expect(classifyFetchError(null, 401).errorType).toBe('auth');
    expect(classifyFetchError(null, 404).errorType).toBe('model_not_found');
    expect(classifyFetchError(null, 429).errorType).toBe('rate_limit');
  });

  it('falls back cleanly to local rule engine when BYOK AI fetch fails', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch')) as typeof fetch;

    try {
      const batch = await runCopyGenerationBatch({
        input: sampleInput,
        aiConfig: {
          ...DEFAULT_AI_CONFIG,
          apiKey: 'sk-test-dummy-key-never-real',
          enginePriority: 'ai_default'
        }
      });

      expect(batch.items.length).toBe(1);
      expect(batch.items[0].engineSource).toBe('ai_fallback_local');
      expect(batch.items[0].fallbackReason).toContain('CORS');
      expect(batch.items[0].title.length).toBeGreaterThan(5);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
