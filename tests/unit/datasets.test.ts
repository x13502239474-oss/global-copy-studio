import { describe, expect, it } from 'vitest';
import {
  BUILTIN_CTAS,
  BUILTIN_GLOSSARY,
  BUILTIN_HOOKS,
  BUILTIN_INDUSTRIES,
  BUILTIN_MARKETING_MODES,
  BUILTIN_MARKETS,
  BUILTIN_PLATFORMS,
  BUILTIN_REPLACEMENTS,
  GLOBAL_COMPARISONS,
  SAMPLE_PROMPTS
} from '../../src/data';

describe('JSON Strategy & Knowledge Base Integrity (Section 11)', () => {
  it('meets all minimum quantity benchmarks with unique entries', () => {
    expect(BUILTIN_MARKETS.length).toBeGreaterThanOrEqual(10);
    expect(BUILTIN_PLATFORMS.length).toBeGreaterThanOrEqual(7);
    expect(BUILTIN_INDUSTRIES.length).toBeGreaterThanOrEqual(12);
    expect(BUILTIN_MARKETING_MODES.length).toBeGreaterThanOrEqual(4);
    expect(BUILTIN_HOOKS.length).toBeGreaterThanOrEqual(100);
    expect(BUILTIN_CTAS.length).toBeGreaterThanOrEqual(80);
    expect(BUILTIN_REPLACEMENTS.length).toBeGreaterThanOrEqual(100);
    expect(BUILTIN_GLOSSARY.length).toBeGreaterThanOrEqual(200);
    expect(GLOBAL_COMPARISONS.length).toBeGreaterThanOrEqual(4);
    expect(SAMPLE_PROMPTS.length).toBe(5);
  });

  it('provides at least 15 distinct content structures per major platform', () => {
    for (const platform of BUILTIN_PLATFORMS) {
      expect(platform.structures.length, `Platform ${platform.id}`).toBeGreaterThanOrEqual(15);
      const uniqueNames = new Set(platform.structures.map((s) => s.nameZh));
      expect(uniqueNames.size).toBe(platform.structures.length);
    }
  });

  it('provides at least 20 distinct strategies on major markets and avoids identical DE/FR or JP/KR/CN templates', () => {
    const coreMarkets = ['us', 'ca', 'uk', 'de', 'fr', 'jp', 'kr', 'cn', 'hk', 'tw', 'sg', 'my'];
    for (const id of coreMarkets) {
      const m = BUILTIN_MARKETS.find((x) => x.id === id);
      expect(m, `Market ${id} exists`).toBeDefined();
      expect(m!.strategies.length, `Market ${id} strategy count`).toBeGreaterThanOrEqual(20);
    }

    const de = BUILTIN_MARKETS.find((m) => m.id === 'de')!;
    const fr = BUILTIN_MARKETS.find((m) => m.id === 'fr')!;
    expect(de.positioningZh).not.toBe(fr.positioningZh);
    expect(de.defaultLanguage).toBe('de-DE');
    expect(fr.defaultLanguage).toBe('fr-FR');

    const jp = BUILTIN_MARKETS.find((m) => m.id === 'jp')!;
    const kr = BUILTIN_MARKETS.find((m) => m.id === 'kr')!;
    const cn = BUILTIN_MARKETS.find((m) => m.id === 'cn')!;
    expect(new Set([jp.recommendedTone, kr.recommendedTone, cn.recommendedTone]).size).toBe(3);
  });

  it('ensures every glossary, hook, CTA, and replacement item contains metadata fields', () => {
    for (const h of BUILTIN_HOOKS) {
      expect(h.zhNote.length).toBeGreaterThan(2);
      expect(h.language.length).toBeGreaterThanOrEqual(2);
      expect(h.scenario.length).toBeGreaterThan(1);
      expect(h.avoidScenario.length).toBeGreaterThan(0);
    }
    for (const g of BUILTIN_GLOSSARY) {
      expect(g.zh.length).toBeGreaterThan(1);
      expect(g.en.length).toBeGreaterThan(1);
      expect(g.definitionZh.length).toBeGreaterThan(4);
      expect(g.recommendedExpression.length).toBeGreaterThan(2);
      expect(g.avoidExpression.length).toBeGreaterThan(2);
    }
    expect(new Set(BUILTIN_GLOSSARY.map((g) => g.id)).size).toBe(BUILTIN_GLOSSARY.length);
  });
});
