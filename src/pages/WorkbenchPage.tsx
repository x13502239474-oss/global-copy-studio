import { useState } from 'react';
import { Globe2, Play } from 'lucide-react';
import { BUILTIN_MARKETING_MODES, GLOBAL_COMPARISONS } from '../data';
import type {
  AiConfig,
  CopyResultItem,
  GenerationBatch,
  IndustryModeId,
  MarketConfig,
  WorkbenchInput
} from '../types';
import type { BatchGenerationProgress } from '../modules/copy-generator/orchestrator';
import { StepInput } from '../components/workbench/StepInput';
import { StepMarkets } from '../components/workbench/StepMarkets';
import { StepPlatforms } from '../components/workbench/StepPlatforms';
import { ResultsWorkspace } from '../components/workbench/ResultsWorkspace';
import { QualityModal } from '../components/workbench/QualityModal';

interface WorkbenchPageProps {
  input: WorkbenchInput;
  customMarkets: MarketConfig[];
  aiConfig: AiConfig;
  isOnline: boolean;
  isGenerating: boolean;
  progress: BatchGenerationProgress | null;
  currentBatch: GenerationBatch | null;
  savedIds: Set<string>;
  regeneratingId: string | null;
  onChangeInput: (patch: Partial<WorkbenchInput>) => void;
  onAddCustomMarket: (market: MarketConfig) => Promise<void>;
  onGenerate: (forceEngine?: 'local' | 'ai') => void;
  onCancelGenerate: () => void;
  onUpdateResultItem: (updated: CopyResultItem) => void;
  onRegenerateItem: (item: CopyResultItem) => void;
  onToggleFavorite: (item: CopyResultItem) => void;
  onBatchFavorite: (items: CopyResultItem[]) => void;
  onDeleteResultItem: (id: string) => void;
  onClearBatch: () => void;
  onSendToRepurpose: (item: CopyResultItem) => void;
  onSendToCompare: (item: CopyResultItem) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function WorkbenchPage({
  input,
  customMarkets,
  aiConfig,
  isOnline,
  isGenerating,
  progress,
  currentBatch,
  savedIds,
  regeneratingId,
  onChangeInput,
  onAddCustomMarket,
  onGenerate,
  onCancelGenerate,
  onUpdateResultItem,
  onRegenerateItem,
  onToggleFavorite,
  onBatchFavorite,
  onDeleteResultItem,
  onClearBatch,
  onSendToRepurpose,
  onSendToCompare,
  onNotify
}: WorkbenchPageProps) {
  const [inspectingItem, setInspectingItem] = useState<CopyResultItem | null>(null);
  const [showcaseIndex, setShowcaseIndex] = useState(0);

  const handleApplyMarketingMode = (modeId: IndustryModeId | '') => {
    if (!modeId) {
      onChangeInput({ industryMarketingMode: '' });
      return;
    }
    const mode = BUILTIN_MARKETING_MODES.find((m) => m.id === modeId);
    if (!mode) return;
    onChangeInput({
      industryMarketingMode: modeId,
      industryId: mode.defaultIndustryId,
      targetAudience: mode.defaultAudience,
      contentGoal: mode.defaultGoal,
      expressionStyle: mode.defaultTone
    });
    onNotify(`已切换至「${mode.nameZh}」，已联动对应行业词库与表达侧重`, 'info');
  };

  const activeShowcase = GLOBAL_COMPARISONS[showcaseIndex] || GLOBAL_COMPARISONS[0];

  return (
    <div className="space-y-5">
      {/* Compact Workbench Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            全球化文案裂变工作台
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            输入一条产品卖点或原始文案，按目标国家的文化表达习惯与社媒平台结构，一键裂变多语言原生发布方案。
          </p>
        </div>

        {!currentBatch && (
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => onGenerate('local')}
            className="gcs-btn-secondary text-xs py-2 px-3.5 border-brand-200 bg-brand-50/70 text-brand-700 hover:bg-brand-100 self-start shrink-0"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            一键体验 20 组定制门窗全球演示（离线）
          </button>
        )}
      </div>

      {/* 3-Step Core Workflow */}
      <StepInput
        input={input}
        onChange={onChangeInput}
        onApplyMarketingMode={handleApplyMarketingMode}
      />

      <StepMarkets
        input={input}
        customMarkets={customMarkets}
        onChange={onChangeInput}
        onAddCustomMarket={onAddCustomMarket}
      />

      <StepPlatforms
        input={input}
        customMarkets={customMarkets}
        aiConfig={aiConfig}
        isOnline={isOnline}
        isGenerating={isGenerating}
        progress={progress}
        onChange={onChangeInput}
        onGenerate={onGenerate}
        onCancel={onCancelGenerate}
      />

      {/* Results Workspace OR Global Expression Comparison Learning Showcase */}
      {currentBatch ? (
        <ResultsWorkspace
          batch={currentBatch}
          savedIds={savedIds}
          regeneratingId={regeneratingId}
          onUpdateItem={onUpdateResultItem}
          onRegenerateItem={onRegenerateItem}
          onToggleFavorite={onToggleFavorite}
          onBatchFavorite={onBatchFavorite}
          onDeleteItem={onDeleteResultItem}
          onClearBatch={onClearBatch}
          onInspectQuality={setInspectingItem}
          onSendToRepurpose={onSendToRepurpose}
          onSendToCompare={onSendToCompare}
          onNotify={onNotify}
        />
      ) : (
        <section className="gcs-panel p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Globe2 className="h-4 w-4 text-brand-600" />
                同一卖点，全球表达对照（先看懂跨文化差异，再一键生成你的专属矩阵）
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                点击下方行业样板，一眼看懂为什么同一个卖点在不同国家需要完全不同的表达切入点。
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GLOBAL_COMPARISONS.map((cmp, idx) => (
                <button
                  key={cmp.id}
                  type="button"
                  onClick={() => setShowcaseIndex(idx)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    idx === showcaseIndex
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cmp.sellingPointZh.split('：')[0].slice(0, 8)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs">
            <span className="text-slate-700">
              <strong className="text-slate-900">示例原始卖点：</strong>
              {activeShowcase.sellingPointZh}
            </span>
            <button
              type="button"
              onClick={() => {
                onChangeInput({
                  sourceContent: activeShowcase.sourceDemoText,
                  industryId: activeShowcase.industryId,
                  industryMarketingMode: activeShowcase.industryModeId
                });
                onNotify('已载入该示例卖点到 STEP 01，点击「立即生成」即可完整裂变', 'info');
              }}
              className="font-medium text-brand-700 hover:underline shrink-0"
            >
              载入此卖点到工作台 →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {activeShowcase.entries.slice(0, 4).map((entry) => (
              <div
                key={`${entry.marketId}_${entry.platformId}`}
                className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2 flex flex-col"
              >
                <div className="flex items-center justify-between gap-1 text-xs">
                  <span className="font-semibold text-slate-900">
                    {entry.countryNameZh} · {entry.platformNameZh}
                  </span>
                  <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700">
                    {entry.focusLabelZh}
                  </span>
                </div>
                <p className="text-xs font-medium leading-relaxed text-slate-800 flex-1">
                  “{entry.sampleCopy}”
                </p>
                <div className="rounded bg-slate-50 p-2 text-[11px] text-slate-600">
                  <strong>中文意译：</strong>
                  {entry.zhMeaning}
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  <strong className="text-slate-700">策略拆解：</strong>
                  {entry.whyItWorksZh}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-brand-100 bg-brand-50/40 px-3.5 py-2.5 text-xs leading-relaxed text-brand-900">
            <strong>策略要点总结：</strong>
            {activeShowcase.takeawayZh}
          </div>
        </section>
      )}

      {/* Inline Quality Check Modal */}
      <QualityModal item={inspectingItem} onClose={() => setInspectingItem(null)} />
    </div>
  );
}
