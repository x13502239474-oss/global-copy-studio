import { describe, expect, it } from 'vitest';
import { DEMO_DEFAULT_INPUT } from '../../src/data';
import { DEFAULT_AI_CONFIG } from '../../src/modules/ai-provider/presets';
import { runCopyGenerationBatch } from '../../src/modules/copy-generator/orchestrator';
import {
  polishOriginalText,
  repurposeCopyToPlatform,
  reverseLocalizeOverseasCopy
} from '../../src/modules/local-engine/extraTools';
import type { WorkbenchInput } from '../../src/types';

function makeDemoInput(overrides: Partial<WorkbenchInput> = {}): WorkbenchInput {
  return {
    workbenchMode: 'quick',
    industryMarketingMode: 'foreign_trade_home',
    sourceContent: DEMO_DEFAULT_INPUT.sourceContent,
    industryId: 'windows_doors',
    brandOrProductName: '',
    targetAudience: '普通消费者',
    contentGoal: '产品推广',
    expressionStyle: '专业可信',
    creativityLevel: 'balanced',
    factAnchors: { ...DEMO_DEFAULT_INPUT.factAnchors },
    selectedMarketIds: ['us', 'de', 'jp', 'sg'],
    marketLanguageOverrides: {},
    selectedPlatformIds: ['youtube', 'tiktok', 'instagram', 'xiaohongshu', 'douyin'],
    platformContentTypes: {
      youtube: 'standard_video',
      x: 'thread',
      tiktok: 'short_script',
      instagram: 'carousel',
      douyin: 'short_video',
      xiaohongshu: 'pitfall',
      wechat_channels: 'trust_talk'
    },
    generationScope: 'all',
    focusMarketId: 'us',
    focusPlatformId: 'youtube',
    selectedPairs: [],
    ...overrides
  };
}

describe('Local Rule Generation Engine — Core 20-Combo Matrix & Multilingual Adaptation', () => {
  it('generates 20 distinct market x platform copies offline without any API key', async () => {
    const batch = await runCopyGenerationBatch({
      input: makeDemoInput(),
      aiConfig: { ...DEFAULT_AI_CONFIG, apiKey: '' }
    });

    expect(batch.resultCount).toBe(20);
    expect(batch.marketCount).toBe(4);
    expect(batch.platformCount).toBe(5);

    // Every single copy must be honestly labeled as local rule generated & have all required fields
    for (const item of batch.items) {
      expect(item.engineSource).toBe('local');
      expect(item.title.length).toBeGreaterThan(4);
      expect(item.body.length).toBeGreaterThan(30);
      expect(item.cta.length).toBeGreaterThan(6);
      expect(item.hashtags.length).toBeGreaterThanOrEqual(1);
      expect(item.chinese_translation.length).toBeGreaterThan(10);
      expect(item.localization_reason.length).toBeGreaterThan(20);
      // 3 distinct variants must genuinely differ
      expect(item.variants.professional).not.toBe(item.variants.natural);
      expect(item.variants.natural).not.toBe(item.variants.creative);
    }

    // Verify genuine language differentiation from Chinese source input
    const usYt = batch.items.find((i) => i.marketId === 'us' && i.platformId === 'youtube')!;
    const deIg = batch.items.find((i) => i.marketId === 'de' && i.platformId === 'instagram')!;
    const jpTt = batch.items.find((i) => i.marketId === 'jp' && i.platformId === 'tiktok')!;
    const sgDy = batch.items.find((i) => i.marketId === 'sg' && i.platformId === 'douyin')!;

    expect(usYt.language).toBe('en-US');
    expect(usYt.platformExtras?.seoKeywords?.length).toBeGreaterThan(2);

    expect(deIg.language).toBe('de-DE');
    expect(deIg.body).toMatch(/Fenster|Schallschutz|Wärmedämmung|Maßanfertigung|Qualität/i);
    expect(deIg.body).toContain('Slide 1'); // Carousel mode respected!

    expect(jpTt.language).toBe('ja-JP');
    expect(jpTt.body).toMatch(/[\u3040-\u30ff]/);
    expect(jpTt.body).toContain('[0-3s Hook]');

    expect(sgDy.language).toBe('en-SG');
    expect(sgDy.body).toContain('【3秒开场钩子】');
  });

  it('supports manual language override per market (e.g. Singapore -> Simplified Chinese)', async () => {
    const batch = await runCopyGenerationBatch({
      input: makeDemoInput({
        selectedMarketIds: ['sg'],
        marketLanguageOverrides: { sg: 'zh-CN' },
        selectedPlatformIds: ['xiaohongshu']
      }),
      aiConfig: DEFAULT_AI_CONFIG
    });

    expect(batch.items.length).toBe(1);
    expect(batch.items[0].language).toBe('zh-CN');
    expect(batch.items[0].body).toMatch(/[\u4e00-\u9fff]/);
  });

  it('honestly flags out-of-glossary custom Chinese phrases when generating foreign language offline', async () => {
    const batch = await runCopyGenerationBatch({
      input: makeDemoInput({
        sourceContent: '我们研发了一款火星探测器用钛合金自清洁咖啡杯，支持太空零重力磁吸防洒。',
        industryId: 'other',
        selectedMarketIds: ['de'],
        selectedPlatformIds: ['x']
      }),
      aiConfig: DEFAULT_AI_CONFIG
    });

    expect(batch.items[0].language).toBe('de-DE');
    expect(batch.items[0].untranslatedNotes?.length).toBeGreaterThan(0);
    expect(batch.items[0].body).toContain('1/5'); // X Thread mode respected!
  });

  it('supports Original Polishing, Reverse Localization, and Cross-Platform Repurposing offline', async () => {
    const polished = polishOriginalText(
      'Our company offers world-class quality and high cost performance. Welcome to inquire us!',
      '更专业'
    );
    expect(polished.polished).not.toContain('high cost performance');
    expect(polished.changesMade.length).toBeGreaterThan(0);

    const reversed = reverseLocalizeOverseasCopy({
      overseasText:
        'Tired of street noise and drafty rooms? Discover bespoke acoustic windows designed for everyday calm.',
      targetDomesticPlatformId: 'xiaohongshu',
      industryId: 'windows_doors'
    });
    expect(reversed.likelyMarketZh).toContain('英国');
    expect(reversed.adaptedCopy.language).toBe('zh-CN');
    expect(reversed.adaptedCopy.platformId).toBe('xiaohongshu');

    const batch = await runCopyGenerationBatch({
      input: makeDemoInput({
        selectedMarketIds: ['us'],
        selectedPlatformIds: ['instagram']
      }),
      aiConfig: DEFAULT_AI_CONFIG
    });
    const repurposed = repurposeCopyToPlatform({
      sourceCopy: batch.items[0],
      targetPlatformId: 'xiaohongshu',
      targetMarketId: 'cn'
    });
    expect(repurposed.platformId).toBe('xiaohongshu');
    expect(repurposed.language).toBe('zh-CN');
    expect(repurposed.localization_reason).toContain('多平台二次改写');
  });
});
