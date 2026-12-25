import type {
  AiConfig,
  CopyResultItem,
  GenerationBatch,
  GlossaryTerm,
  MarketConfig,
  PlatformConfig,
  WorkbenchInput
} from '../../types';
import { AiRequestError, generateAiCopyItem } from '../ai-provider/aiClient';
import { generateLocalCopyItem } from '../local-engine/localGenerator';
import { getAllMarkets } from '../market-adaptation/marketService';
import { getAllPlatforms } from '../platform-adaptation/platformService';

export interface ComboPair {
  market: MarketConfig;
  platform: PlatformConfig;
  pairKey: string;
}

export function resolveTargetPairs(
  input: WorkbenchInput,
  customMarkets: MarketConfig[] = []
): ComboPair[] {
  const allMarkets = getAllMarkets(customMarkets);
  const allPlatforms = getAllPlatforms();

  const markets = input.selectedMarketIds
    .map((id) => allMarkets.find((m) => m.id === id))
    .filter((m): m is MarketConfig => Boolean(m));
  const platforms = input.selectedPlatformIds
    .map((id) => allPlatforms.find((p) => p.id === id))
    .filter((p): p is PlatformConfig => Boolean(p));

  const pairs: ComboPair[] = [];
  for (const market of markets) {
    for (const platform of platforms) {
      const pairKey = `${market.id}::${platform.id}`;
      if (input.generationScope === 'by_market' && input.focusMarketId && market.id !== input.focusMarketId) {
        continue;
      }
      if (input.generationScope === 'by_platform' && input.focusPlatformId && platform.id !== input.focusPlatformId) {
        continue;
      }
      if (
        input.generationScope === 'selected_pairs' &&
        input.selectedPairs.length > 0 &&
        !input.selectedPairs.includes(pairKey)
      ) {
        continue;
      }
      pairs.push({ market, platform, pairKey });
    }
  }
  return pairs;
}

export function shouldUseAiEngine(aiConfig: AiConfig, forceEngine?: 'local' | 'ai'): boolean {
  if (forceEngine === 'local') return false;
  const hasCreds = Boolean(aiConfig.apiKey.trim() && aiConfig.baseUrl.trim() && aiConfig.model.trim());
  if (forceEngine === 'ai') return hasCreds;
  if (!hasCreds) return false;

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  if (aiConfig.enginePriority === 'local_first') return false;
  if (aiConfig.enginePriority === 'ai_when_online') return isOnline;
  return true; // ai_default
}

export interface BatchGenerationProgress {
  completed: number;
  total: number;
  currentLabel: string;
}

export async function runCopyGenerationBatch(params: {
  input: WorkbenchInput;
  aiConfig: AiConfig;
  customMarkets?: MarketConfig[];
  customGlossary?: GlossaryTerm[];
  forceEngine?: 'local' | 'ai';
  signal?: AbortSignal;
  onProgress?: (progress: BatchGenerationProgress) => void;
}): Promise<GenerationBatch> {
  const {
    input,
    aiConfig,
    customMarkets = [],
    customGlossary = [],
    forceEngine,
    signal,
    onProgress
  } = params;

  const pairs = resolveTargetPairs(input, customMarkets);
  const batchId = `batch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const useAi = shouldUseAiEngine(aiConfig, forceEngine);
  const total = pairs.length;
  const results: (CopyResultItem | null)[] = new Array(total).fill(null);

  let completed = 0;
  let aiCount = 0;
  let fallbackCount = 0;
  let localCount = 0;

  if (!useAi) {
    // Fast, synchronous-feeling offline local generation with progressive yielding for UI smoothness
    for (let i = 0; i < pairs.length; i++) {
      if (signal?.aborted) break;
      const { market, platform } = pairs[i];
      onProgress?.({
        completed,
        total,
        currentLabel: `${market.countryNameZh} · ${platform.nameZh}（本地规则引擎）`
      });
      results[i] = generateLocalCopyItem({
        batchId,
        input,
        market,
        platform,
        customGlossary
      });
      localCount++;
      completed++;
      onProgress?.({
        completed,
        total,
        currentLabel: `${market.countryNameZh} · ${platform.nameZh}`
      });
    }
  } else {
    // Bounded concurrency worker pool for BYOK AI calls with graceful automatic fallback to local engine
    const concurrency = Math.max(1, Math.min(4, aiConfig.concurrency || 2));
    let cursor = 0;

    const worker = async () => {
      while (cursor < pairs.length) {
        if (signal?.aborted) return;
        const idx = cursor++;
        const { market, platform } = pairs[idx];
        onProgress?.({
          completed,
          total,
          currentLabel: `${market.countryNameZh} · ${platform.nameZh}（AI 智能改写中…）`
        });

        try {
          const aiItem = await generateAiCopyItem({
            batchId,
            config: aiConfig,
            input,
            market,
            platform,
            customGlossary,
            signal
          });
          results[idx] = aiItem;
          aiCount++;
        } catch (err) {
          if (signal?.aborted) return;
          const reason =
            err instanceof AiRequestError
              ? err.diagnostic.messageZh
              : err instanceof Error
                ? err.message
                : 'AI 接口调用异常';
          const fallbackItem = generateLocalCopyItem({
            batchId,
            input,
            market,
            platform,
            customGlossary
          });
          fallbackItem.engineSource = 'ai_fallback_local';
          fallbackItem.fallbackReason = reason;
          results[idx] = fallbackItem;
          fallbackCount++;
        }

        completed++;
        onProgress?.({
          completed,
          total,
          currentLabel: `${market.countryNameZh} · ${platform.nameZh}`
        });
      }
    };

    await Promise.all(Array.from({ length: Math.min(concurrency, pairs.length) }, () => worker()));
  }

  const finalizedItems = results.filter((item): item is CopyResultItem => item !== null);
  const distinctMarkets = new Set(finalizedItems.map((i) => i.marketId)).size;
  const distinctPlatforms = new Set(finalizedItems.map((i) => i.platformId)).size;

  const engineSummary =
    aiCount > 0 && fallbackCount > 0
      ? `AI 智能生成 ${aiCount} 组 · 异常回退本地 ${fallbackCount} 组`
      : aiCount > 0
        ? `AI 智能生成（${aiConfig.model}）`
        : fallbackCount > 0
          ? `AI 不可用已回退本地规则生成（${fallbackCount} 组）`
          : `本地规则生成（${localCount} 组 · 离线可用）`;

  return {
    id: batchId,
    createdAt: new Date().toISOString(),
    sourceContent: input.sourceContent.trim(),
    inputSnapshot: JSON.parse(JSON.stringify(input)) as WorkbenchInput,
    marketCount: distinctMarkets,
    platformCount: distinctPlatforms,
    resultCount: finalizedItems.length,
    engineSummary,
    items: finalizedItems
  };
}

export async function regenerateSingleCopyItem(params: {
  existing: CopyResultItem;
  input: WorkbenchInput;
  aiConfig: AiConfig;
  customMarkets?: MarketConfig[];
  customGlossary?: GlossaryTerm[];
  forceEngine?: 'local' | 'ai';
  variationSeed?: number;
  signal?: AbortSignal;
}): Promise<CopyResultItem> {
  const {
    existing,
    input,
    aiConfig,
    customMarkets = [],
    customGlossary = [],
    forceEngine,
    variationSeed = Math.floor(Math.random() * 1000) + 1,
    signal
  } = params;

  const market = getAllMarkets(customMarkets).find((m) => m.id === existing.marketId);
  const platform = getAllPlatforms().find((p) => p.id === existing.platformId);
  if (!market || !platform) {
    return existing;
  }

  const useAi = shouldUseAiEngine(aiConfig, forceEngine);
  if (!useAi) {
    const regenerated = generateLocalCopyItem({
      batchId: existing.batchId,
      input,
      market,
      platform,
      customGlossary,
      variationSeed
    });
    return { ...regenerated, id: existing.id };
  }

  try {
    const aiRegenerated = await generateAiCopyItem({
      batchId: existing.batchId,
      config: aiConfig,
      input,
      market,
      platform,
      customGlossary,
      signal
    });
    return { ...aiRegenerated, id: existing.id };
  } catch (err) {
    const fallback = generateLocalCopyItem({
      batchId: existing.batchId,
      input,
      market,
      platform,
      customGlossary,
      variationSeed
    });
    fallback.id = existing.id;
    fallback.engineSource = 'ai_fallback_local';
    fallback.fallbackReason =
      err instanceof AiRequestError ? err.diagnostic.messageZh : 'AI 调用异常，已自动回退本地规则生成';
    return fallback;
  }
}
