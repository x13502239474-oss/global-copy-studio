import { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  BUILTIN_INDUSTRIES,
  BUILTIN_MARKETING_MODES,
  SAMPLE_PROMPTS
} from '../../data';
import type { CreativityLevel, IndustryModeId, WorkbenchInput } from '../../types';

interface StepInputProps {
  input: WorkbenchInput;
  onChange: (patch: Partial<WorkbenchInput>) => void;
  onApplyMarketingMode: (modeId: IndustryModeId | '') => void;
}

const AUDIENCES = ['普通消费者', '企业采购商', '经销商', '专业人士', '年轻群体', '高消费群体', '创业者', '不指定'];
const GOALS = ['品牌曝光', '产品推广', '获取询盘', '促进购买', '涨粉引流', '知识分享', '建立专业形象', '用户互动'];
const STYLES = ['专业可信', '轻松自然', '高级质感', '热情有感染力', '直接有冲击力', '故事叙述', '幽默风趣'];
const CREATIVITY_OPTIONS: { id: CreativityLevel; label: string; desc: string }[] = [
  { id: 'conservative', label: '保守', desc: '严格保留原始信息' },
  { id: 'balanced', label: '平衡', desc: '允许优化叙事与表达' },
  { id: 'creative', label: '创意', desc: '重构角度但绝不捏造事实' }
];

export function StepInput({ input, onChange, onApplyMarketingMode }: StepInputProps) {
  const [showBackground, setShowBackground] = useState(false);

  const activeMode = BUILTIN_MARKETING_MODES.find((m) => m.id === input.industryMarketingMode);

  const handleApplySample = (sampleId: string) => {
    const sample = SAMPLE_PROMPTS.find((s) => s.id === sampleId);
    if (!sample) return;
    onChange({
      sourceContent: sample.content,
      industryId: sample.industryId,
      industryMarketingMode: sample.industryModeId || '',
      brandOrProductName: sample.brandName,
      targetAudience: sample.audience,
      contentGoal: sample.goal,
      expressionStyle: sample.style
    });
  };

  return (
    <section className="gcs-panel p-4 sm:p-5 space-y-4">
      {/* Header Row + Quick vs Matrix Mode Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-md bg-brand-50 px-2 text-xs font-semibold text-brand-700">
              STEP 01
            </span>
            <h2 className="text-base font-semibold text-slate-900">输入原始内容与行业模式</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            支持一句话卖点、产品介绍、视频主题或长段原文（中/英/多语输入），除原始内容外其余均为可选。
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 self-start shrink-0">
          <button
            type="button"
            onClick={() => onChange({ workbenchMode: 'quick' })}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              input.workbenchMode === 'quick'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            快速裂变模式
          </button>
          <button
            type="button"
            onClick={() => onChange({ workbenchMode: 'matrix' })}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              input.workbenchMode === 'matrix'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            全球内容矩阵模式
          </button>
        </div>
      </div>

      {/* Industry Marketing Mode Selector (Suggestion 1 — Vertical Template Packs) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-700">行业营销模式（可选 · 自动联动词库与表达侧重）</span>
          {input.industryMarketingMode && (
            <button
              type="button"
              onClick={() => onApplyMarketingMode('')}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              取消模式
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
          {BUILTIN_MARKETING_MODES.map((mode) => {
            const selected = input.industryMarketingMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onApplyMarketingMode(selected ? '' : mode.id)}
                className={`text-left rounded-lg border px-3 py-2.5 transition-colors ${
                  selected
                    ? 'border-brand-500 bg-brand-50/70 ring-1 ring-brand-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className={`text-xs font-semibold ${selected ? 'text-brand-700' : 'text-slate-800'}`}>
                    {mode.nameZh}
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 shrink-0">
                    {mode.badgeZh}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500 line-clamp-2">
                  {mode.subtitleZh}
                </p>
              </button>
            );
          })}
        </div>
        {activeMode && (
          <div className="rounded-lg border border-brand-100 bg-brand-50/50 px-3 py-2 text-xs text-brand-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              已启用 <strong>{activeMode.nameZh}</strong>：优先聚焦 {activeMode.focusDimensions.slice(0, 3).join(' · ')}
            </span>
            <button
              type="button"
              onClick={() => onChange({ sourceContent: activeMode.sampleInputZh })}
              className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline shrink-0"
            >
              <Sparkles className="h-3 w-3" />
              填入该行业示例
            </button>
          </div>
        )}
      </div>

      {/* Core Content Input */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="gcs-source-content" className="text-sm font-medium text-slate-800">
            A. 核心内容 <span className="text-brand-600">*</span>
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400">示例填入：</span>
            {SAMPLE_PROMPTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleApplySample(sample.id)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 transition-colors"
              >
                {sample.labelZh}
              </button>
            ))}
          </div>
        </div>

        <textarea
          id="gcs-source-content"
          rows={4}
          value={input.sourceContent}
          onChange={(e) => onChange({ sourceContent: e.target.value })}
          placeholder="输入你的产品卖点、品牌介绍、视频主题、营销文案，或者任何你想发布的内容……"
          className="gcs-input resize-y min-h-[108px] text-sm leading-relaxed"
        />

        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>已输入 {input.sourceContent.trim().length} 字 · 系统不会虚构未提及的参数、销量或认证</span>
          {input.sourceContent && (
            <button
              type="button"
              onClick={() => onChange({ sourceContent: '' })}
              className="text-slate-400 hover:text-slate-600"
            >
              清空内容
            </button>
          )}
        </div>
      </div>

      {/* Global Content Matrix Mode — Unified Fact Anchors (Suggestion 3) */}
      {input.workbenchMode === 'matrix' && (
        <div className="rounded-xl border border-brand-200 bg-slate-50/70 p-3.5 space-y-3">
          <div className="flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-600 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-xs font-semibold text-slate-800">
                全球内容矩阵 · 事实锚点锁定（多市场 × 多平台 × 3风格统一事实基线）
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                填写后所有国家与平台文案都将严格围绕同一套产品事实、场景与红线生成，避免跨平台口径打架。
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">核心客观卖点 / 参数范围</label>
              <input
                type="text"
                value={input.factAnchors.coreSpecs}
                onChange={(e) =>
                  onChange({ factAnchors: { ...input.factAnchors, coreSpecs: e.target.value } })
                }
                placeholder="例如：支持多种材质与非标尺寸定制，兼顾美观、隔音与节能"
                className="gcs-input text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">核心使用场景</label>
              <input
                type="text"
                value={input.factAnchors.targetScenes}
                onChange={(e) =>
                  onChange({ factAnchors: { ...input.factAnchors, targetScenes: e.target.value } })
                }
                placeholder="例如：老房翻新、临街卧室隔音、热带冷气房隔热"
                className="gcs-input text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">品牌统一调性定位</label>
              <input
                type="text"
                value={input.factAnchors.brandPositioning}
                onChange={(e) =>
                  onChange({ factAnchors: { ...input.factAnchors, brandPositioning: e.target.value } })
                }
                placeholder="例如：克制专业、重透明规格与长期居住体验"
                className="gcs-input text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">严禁虚构红线（合规防线）</label>
              <input
                type="text"
                value={input.factAnchors.forbiddenClaims}
                onChange={(e) =>
                  onChange({ factAnchors: { ...input.factAnchors, forbiddenClaims: e.target.value } })
                }
                placeholder="例如：不编造分贝数值、不虚构 CE/NFRC 证书与好评"
                className="gcs-input text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* Optional Background Drawer */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowBackground((v) => !v)}
          className="flex w-full items-center justify-between text-left text-xs font-medium text-slate-700 hover:text-brand-700"
        >
          <span className="flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
            B. 内容背景设置（可选 · 当前：{BUILTIN_INDUSTRIES.find((i) => i.id === input.industryId)?.nameZh || '自动识别'} / {input.targetAudience} / {input.contentGoal} / {input.expressionStyle}）
          </span>
          {showBackground ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
        </button>

        {showBackground && (
          <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">1. 行业类别</label>
              <select
                value={input.industryId}
                onChange={(e) => onChange({ industryId: e.target.value })}
                className="gcs-input text-xs"
              >
                {BUILTIN_INDUSTRIES.map((ind) => (
                  <option key={ind.id} value={ind.id}>
                    {ind.nameZh}（{ind.nameEn}）
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">2. 产品或品牌名称（可选）</label>
              <input
                type="text"
                value={input.brandOrProductName}
                onChange={(e) => onChange({ brandOrProductName: e.target.value })}
                placeholder="留空则不插入品牌名"
                className="gcs-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">3. 目标受众</label>
              <select
                value={input.targetAudience}
                onChange={(e) => onChange({ targetAudience: e.target.value })}
                className="gcs-input text-xs"
              >
                {AUDIENCES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">4. 内容目的</label>
              <select
                value={input.contentGoal}
                onChange={(e) => onChange({ contentGoal: e.target.value })}
                className="gcs-input text-xs"
              >
                {GOALS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">5. 表达风格</label>
              <select
                value={input.expressionStyle}
                onChange={(e) => onChange({ expressionStyle: e.target.value })}
                className="gcs-input text-xs"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">6. 创意发挥程度</label>
              <div className="grid grid-cols-3 gap-1.5">
                {CREATIVITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ creativityLevel: opt.id })}
                    title={opt.desc}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
                      input.creativityLevel === opt.id
                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
