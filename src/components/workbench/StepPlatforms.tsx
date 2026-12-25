import { useMemo } from 'react';
import { Check, Cpu, Play, Sparkles, Square } from 'lucide-react';
import type { AiConfig, GenerationScope, MarketConfig, WorkbenchInput } from '../../types';
import { getAllMarkets } from '../../modules/market-adaptation/marketService';
import { getPlatformsByCategory } from '../../modules/platform-adaptation/platformService';
import {
  resolveTargetPairs,
  type BatchGenerationProgress
} from '../../modules/copy-generator/orchestrator';

interface StepPlatformsProps {
  input: WorkbenchInput;
  customMarkets: MarketConfig[];
  aiConfig: AiConfig;
  isOnline: boolean;
  isGenerating: boolean;
  progress: BatchGenerationProgress | null;
  onChange: (patch: Partial<WorkbenchInput>) => void;
  onGenerate: (forceEngine?: 'local' | 'ai') => void;
  onCancel: () => void;
}

export function StepPlatforms({
  input,
  customMarkets,
  aiConfig,
  isOnline,
  isGenerating,
  progress,
  onChange,
  onGenerate,
  onCancel
}: StepPlatformsProps) {
  const overseasPlatforms = useMemo(() => getPlatformsByCategory('overseas'), []);
  const domesticPlatforms = useMemo(() => getPlatformsByCategory('domestic'), []);
  const allMarkets = useMemo(() => getAllMarkets(customMarkets), [customMarkets]);

  const selectedMarkets = useMemo(
    () =>
      input.selectedMarketIds
        .map((id) => allMarkets.find((m) => m.id === id))
        .filter((m): m is MarketConfig => Boolean(m)),
    [input.selectedMarketIds, allMarkets]
  );

  const selectedPlatforms = useMemo(
    () =>
      [...overseasPlatforms, ...domesticPlatforms].filter((p) =>
        input.selectedPlatformIds.includes(p.id)
      ),
    [overseasPlatforms, domesticPlatforms, input.selectedPlatformIds]
  );

  const targetPairs = useMemo(
    () => resolveTargetPairs(input, customMarkets),
    [input, customMarkets]
  );

  const fullComboCount = selectedMarkets.length * selectedPlatforms.length;
  const aiReady = Boolean(aiConfig.apiKey.trim() && aiConfig.baseUrl.trim() && aiConfig.model.trim());

  const togglePlatform = (platformId: string) => {
    const exists = input.selectedPlatformIds.includes(platformId);
    const next = exists
      ? input.selectedPlatformIds.filter((id) => id !== platformId)
      : [...input.selectedPlatformIds, platformId];
    onChange({ selectedPlatformIds: next });
  };

  const setContentType = (platformId: string, contentTypeId: string) => {
    onChange({
      platformContentTypes: {
        ...input.platformContentTypes,
        [platformId]: contentTypeId
      }
    });
  };

  const togglePair = (pairKey: string) => {
    const exists = input.selectedPairs.includes(pairKey);
    const next = exists
      ? input.selectedPairs.filter((k) => k !== pairKey)
      : [...input.selectedPairs, pairKey];
    onChange({ selectedPairs: next });
  };

  const handleScopeChange = (scope: GenerationScope) => {
    const patch: Partial<WorkbenchInput> = { generationScope: scope };
    if (scope === 'by_market' && !input.focusMarketId && selectedMarkets[0]) {
      patch.focusMarketId = selectedMarkets[0].id;
    }
    if (scope === 'by_platform' && !input.focusPlatformId && selectedPlatforms[0]) {
      patch.focusPlatformId = selectedPlatforms[0].id;
    }
    if (scope === 'selected_pairs' && input.selectedPairs.length === 0) {
      const initialPairs: string[] = [];
      for (const m of selectedMarkets.slice(0, 2)) {
        for (const p of selectedPlatforms.slice(0, 2)) {
          initialPairs.push(`${m.id}::${p.id}`);
        }
      }
      patch.selectedPairs = initialPairs;
    }
    onChange(patch);
  };

  const renderPlatformGroup = (title: string, items: typeof overseasPlatforms) => (
    <div className="space-y-2">
      <div className="text-xs font-medium text-slate-600">{title}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {items.map((platform) => {
          const isSelected = input.selectedPlatformIds.includes(platform.id);
          const activeType = input.platformContentTypes[platform.id] || platform.defaultContentType;
          return (
            <div
              key={platform.id}
              className={`rounded-xl border p-3 transition-colors ${
                isSelected
                  ? 'border-brand-500 bg-brand-50/45 ring-1 ring-brand-500/20'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => togglePlatform(platform.id)}
                className="w-full flex items-start justify-between gap-2 text-left"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">{platform.nameZh}</div>
                  <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">{platform.positioningZh}</p>
                </div>
                <div
                  className={`flex h-5 w-5 items-center justify-center rounded-md border shrink-0 ${
                    isSelected
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-300 bg-white text-transparent'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                </div>
              </button>

              {isSelected && platform.contentTypes.length > 1 && (
                <div className="mt-2.5 pt-2.5 border-t border-brand-100/80">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    内容形式 / 风格模式
                  </label>
                  <select
                    aria-label={`${platform.nameZh}内容形式`}
                    value={activeType}
                    onChange={(e) => setContentType(platform.id, e.target.value)}
                    className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
                  >
                    {platform.contentTypes.map((ct) => (
                      <option key={ct.id} value={ct.id}>
                        {ct.labelZh}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const canRun =
    !isGenerating &&
    input.sourceContent.trim().length > 0 &&
    targetPairs.length > 0;

  return (
    <section className="gcs-panel p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-md bg-brand-50 px-2 text-xs font-semibold text-brand-700">
              STEP 03
            </span>
            <h2 className="text-base font-semibold text-slate-900">选择发布平台与二维组合生成</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            每一份结果 = 原始内容 + 市场文化策略 + 平台原生结构 + 语言习惯 + 表达风格（支持 X Thread、IG 轮播与小红书 7 大内容类型）。
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onChange({
              selectedPlatformIds: ['youtube', 'tiktok', 'instagram', 'xiaohongshu', 'douyin']
            })
          }
          className="gcs-btn-secondary text-xs py-1.5 px-2.5 self-start shrink-0"
        >
          恢复默认五平台
        </button>
      </div>

      {renderPlatformGroup('A. 海外平台', overseasPlatforms)}
      {renderPlatformGroup('B. 国内平台', domesticPlatforms)}

      {/* Combo Counter & Generation Scope */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-xs text-slate-700">
            预计二维组合：
            <strong className="mx-1 text-brand-700">
              {selectedMarkets.length} 个市场 × {selectedPlatforms.length} 个平台 = {fullComboCount} 组文案
            </strong>
            {input.generationScope !== 'all' && (
              <span className="text-slate-500">（本次范围将生成 {targetPairs.length} 组）</span>
            )}
          </div>

          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'all', label: '全部生成' },
                { id: 'by_market', label: '按市场生成' },
                { id: 'by_platform', label: '按平台生成' },
                { id: 'selected_pairs', label: '仅选定组合' }
              ] as const
            ).map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleScopeChange(sc.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  input.generationScope === sc.id
                    ? 'bg-brand-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        {input.generationScope === 'by_market' && selectedMarkets.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-slate-500">聚焦单个市场：</span>
            {selectedMarkets.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChange({ focusMarketId: m.id })}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  input.focusMarketId === m.id
                    ? 'bg-brand-100 text-brand-800 border border-brand-300'
                    : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {m.countryNameZh}（{selectedPlatforms.length} 组）
              </button>
            ))}
          </div>
        )}

        {input.generationScope === 'by_platform' && selectedPlatforms.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-slate-500">聚焦单个平台：</span>
            {selectedPlatforms.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onChange({ focusPlatformId: p.id })}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  input.focusPlatformId === p.id
                    ? 'bg-brand-100 text-brand-800 border border-brand-300'
                    : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {p.nameZh}（{selectedMarkets.length} 组）
              </button>
            ))}
          </div>
        )}

        {input.generationScope === 'selected_pairs' && fullComboCount > 0 && (
          <div className="pt-1 space-y-1.5">
            <div className="text-[11px] text-slate-500">勾选本次要生成的具体「市场 × 平台」组合：</div>
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
              {selectedMarkets.flatMap((m) =>
                selectedPlatforms.map((p) => {
                  const key = `${m.id}::${p.id}`;
                  const checked = input.selectedPairs.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => togglePair(key)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                        checked
                          ? 'border-brand-500 bg-brand-50 text-brand-700'
                          : 'border-slate-200 bg-white text-slate-500'
                      }`}
                    >
                      {m.countryNameZh} × {p.nameZh}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Progress Bar (Visible During Generation) */}
      {isGenerating && progress && (
        <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-brand-900 truncate">
              正在生成：{progress.currentLabel}
            </span>
            <span className="font-mono text-brand-700 shrink-0 ml-2">
              {progress.completed} / {progress.total}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-brand-100">
            <div
              className="h-full rounded-full bg-brand-600 transition-all duration-200"
              style={{
                width: `${progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0}%`
              }}
            />
          </div>
        </div>
      )}

      {/* Primary Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="text-xs text-slate-500">
          当前引擎优先级：
          <span className="font-medium text-slate-700">
            {aiConfig.enginePriority === 'local_first'
              ? '本地规则引擎优先（免费 · 离线可用）'
              : aiConfig.enginePriority === 'ai_when_online'
                ? isOnline && aiReady
                  ? `联网 AI 模式（${aiConfig.model}）`
                  : '本地规则引擎（离线/未配 Key 自动启用）'
                : aiReady
                  ? `默认 AI 模式（${aiConfig.model}，异常自动回退本地）`
                  : '本地规则引擎（未填写 API Key）'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isGenerating ? (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-100"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              取消生成
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={!canRun}
                onClick={() => onGenerate()}
                className="gcs-btn-primary py-2.5 px-5 text-sm flex-1 sm:flex-initial"
              >
                <Play className="h-4 w-4 fill-current" />
                立即生成 {targetPairs.length} 组全球文案
              </button>
              <button
                type="button"
                disabled={!canRun}
                onClick={() => onGenerate('local')}
                className="gcs-btn-secondary py-2.5 px-3 text-xs"
                title="强制使用离线本地规则生成，不消耗 API 额度"
              >
                <Cpu className="h-3.5 w-3.5 text-slate-500" />
                仅本地生成
              </button>
              {aiReady && isOnline && (
                <button
                  type="button"
                  disabled={!canRun}
                  onClick={() => onGenerate('ai')}
                  className="gcs-btn-secondary py-2.5 px-3 text-xs border-brand-200 text-brand-700 hover:bg-brand-50"
                  title="调用你配置的 BYOK AI API 深度改写"
                >
                  <Sparkles className="h-3.5 w-3.5 text-brand-600" />
                  AI 精修生成
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
