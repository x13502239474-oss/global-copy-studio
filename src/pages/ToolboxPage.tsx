import { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  Bookmark,
  CheckCircle2,
  Copy,
  GitCompareArrows,
  Globe,
  ShieldCheck,
  Wand2
} from 'lucide-react';
import { BUILTIN_INDUSTRIES, BUILTIN_MARKETS, BUILTIN_PLATFORMS } from '../data';
import type { CopyResultItem, GlossaryTerm } from '../types';
import {
  polishOriginalText,
  repurposeCopyToPlatform,
  reverseLocalizeOverseasCopy,
  type PolishStyle,
  type ReverseLocalizationResult
} from '../modules/local-engine/extraTools';
import { checkCopyQuality, compareTwoCopies } from '../modules/quality-checker/checker';
import { RECOMMENDED_REPURPOSE_ROUTES } from '../modules/platform-adaptation/platformService';
import { GLOBAL_LANGUAGE_OPTIONS } from '../modules/market-adaptation/marketService';
import { copyTextToClipboard, formatSingleCopyText } from '../services/export/exporters';

export type ToolboxTabId = 'polish' | 'reverse' | 'repurpose' | 'quality' | 'compare';

interface ToolboxPageProps {
  initialTab?: ToolboxTabId;
  availableCopies: CopyResultItem[];
  preselectedRepurposeItem: CopyResultItem | null;
  preselectedCompareItems: CopyResultItem[];
  customGlossary: GlossaryTerm[];
  onSaveCopyToCollection: (item: CopyResultItem) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

const POLISH_STYLES: PolishStyle[] = ['更专业', '更自然', '更有说服力', '更简洁', '更有感染力'];

export function ToolboxPage({
  initialTab = 'polish',
  availableCopies,
  preselectedRepurposeItem,
  preselectedCompareItems,
  customGlossary,
  onSaveCopyToCollection,
  onNotify
}: ToolboxPageProps) {
  const [activeTab, setActiveTab] = useState<ToolboxTabId>(initialTab);

  // 1. Original Polish state
  const [polishInput, setPolishInput] = useState(
    '我们公司成立于多年以前，专注于做门窗，质量非常好，性价比很高，欢迎各位老板联系我们了解详情！'
  );
  const [polishStyle, setPolishStyle] = useState<PolishStyle>('更专业');
  const [polishOutput, setPolishOutput] = useState(() =>
    polishOriginalText(
      '我们公司成立于多年以前，专注于做门窗，质量非常好，性价比很高，欢迎各位老板联系我们了解详情！',
      '更专业'
    )
  );

  // 2. Reverse Localization state
  const [overseasInput, setOverseasInput] = useState(
    'Tired of street noise and drafty rooms disrupting your home? Discover custom-fitted windows engineered for acoustic comfort, year-round thermal balance, and clean curb appeal. Save this checklist before comparing quotes!'
  );
  const [reversePlatform, setReversePlatform] = useState<'xiaohongshu' | 'douyin' | 'wechat_channels'>(
    'xiaohongshu'
  );
  const [reverseIndustry, setReverseIndustry] = useState('windows_doors');
  const [reverseResult, setReverseResult] = useState<ReverseLocalizationResult | null>(null);

  // 3. Cross-Platform Repurpose state
  const [selectedSourceId, setSelectedSourceId] = useState<string>(
    preselectedRepurposeItem?.id || availableCopies[0]?.id || ''
  );
  const [repurposeTargetPlatform, setRepurposeTargetPlatform] = useState<string>('xiaohongshu');
  const [repurposeTargetMarket, setRepurposeTargetMarket] = useState<string>('cn');
  const [repurposeResult, setRepurposeResult] = useState<CopyResultItem | null>(null);

  // 4. Standalone Quality Check state
  const [qcTitle, setQcTitle] = useState('全网第一！100%隔音门窗闭眼冲，欢迎联系我们！！！');
  const [qcBody, setQcBody] = useState(
    'With the rapid development of society, our company provides world-class quality and high cost performance windows. Buy now before it is gone forever!'
  );
  const [qcCta, setQcCta] = useState('');
  const [qcPlatform, setQcPlatform] = useState('xiaohongshu');
  const [qcLanguage, setQcLanguage] = useState('en-US');

  // 5. Copy Comparison state
  const [leftCompareId, setLeftCompareId] = useState<string>(
    preselectedCompareItems[0]?.id || availableCopies[0]?.id || ''
  );
  const [rightCompareId, setRightCompareId] = useState<string>(
    preselectedCompareItems[1]?.id || availableCopies[1]?.id || ''
  );

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (preselectedRepurposeItem) {
      setSelectedSourceId(preselectedRepurposeItem.id);
      const suggestedRoute = RECOMMENDED_REPURPOSE_ROUTES.find(
        (r) => r.from === preselectedRepurposeItem.platformId
      );
      if (suggestedRoute) {
        setRepurposeTargetPlatform(suggestedRoute.to);
        setRepurposeTargetMarket(
          ['xiaohongshu', 'douyin', 'wechat_channels'].includes(suggestedRoute.to) ? 'cn' : 'us'
        );
      }
    }
  }, [preselectedRepurposeItem]);

  useEffect(() => {
    if (preselectedCompareItems[0]) setLeftCompareId(preselectedCompareItems[0].id);
    if (preselectedCompareItems[1]) setRightCompareId(preselectedCompareItems[1].id);
  }, [preselectedCompareItems]);

  const handleRunPolish = () => {
    setPolishOutput(polishOriginalText(polishInput, polishStyle));
    onNotify(`已按「${polishStyle}」完成本地规则润色`, 'success');
  };

  const handleRunReverse = () => {
    if (!overseasInput.trim()) return;
    const res = reverseLocalizeOverseasCopy({
      overseasText: overseasInput,
      targetDomesticPlatformId: reversePlatform,
      industryId: reverseIndustry,
      customGlossary
    });
    setReverseResult(res);
    onNotify('已完成海外文案拆解与国内平台反向本地化', 'success');
  };

  const handleRunRepurpose = () => {
    const src = availableCopies.find((c) => c.id === selectedSourceId) || preselectedRepurposeItem;
    if (!src) {
      onNotify('请先在工作台生成文案或从收藏中选择来源文案', 'warning');
      return;
    }
    const rebuilt = repurposeCopyToPlatform({
      sourceCopy: src,
      targetPlatformId: repurposeTargetPlatform,
      targetMarketId: repurposeTargetMarket,
      customGlossary
    });
    setRepurposeResult(rebuilt);
    onNotify(`已将「${src.platform}」文案二次改写为「${rebuilt.platform}」版本`, 'success');
  };

  const qcReport = checkCopyQuality({
    title: qcTitle,
    body: qcBody,
    cta: qcCta,
    platformId: qcPlatform,
    language: qcLanguage
  });

  const leftCopy = availableCopies.find((c) => c.id === leftCompareId);
  const rightCopy = availableCopies.find((c) => c.id === rightCompareId);
  const comparisonReport = leftCopy && rightCopy ? compareTwoCopies(leftCopy, rightCopy) : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">文案实用工具箱</h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          涵盖原文润色、海外文案反向本地化、跨平台二次改写、8 维质量体检与双文策略对比，全部支持纯本地离线运行。
        </p>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {(
          [
            { id: 'polish', label: '1. 原文润色', icon: Wand2 },
            { id: 'reverse', label: '2. 反向本地化', icon: Globe },
            { id: 'repurpose', label: '3. 多平台二次改写', icon: ArrowRightLeft },
            { id: 'quality', label: '4. 文案质量检查', icon: ShieldCheck },
            { id: 'compare', label: '5. 双文策略对比', icon: GitCompareArrows }
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'bg-brand-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Original Polish */}
      {activeTab === 'polish' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="gcs-panel p-4 sm:p-5 space-y-3.5">
            <h2 className="text-sm font-semibold text-slate-900">输入需要润色的原始文案（无需跨市场）</h2>
            <textarea
              rows={6}
              value={polishInput}
              onChange={(e) => setPolishInput(e.target.value)}
              placeholder="粘贴一段中文或英文原始草稿，快速去除模板腔、翻译腔并调整语气…"
              className="gcs-input text-sm leading-relaxed"
            />
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-700">选择润色方向</div>
              <div className="flex flex-wrap gap-1.5">
                {POLISH_STYLES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPolishStyle(st)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                      polishStyle === st
                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" onClick={handleRunPolish} className="gcs-btn-primary text-xs">
              <Wand2 className="h-3.5 w-3.5" />
              立即润色（本地规则）
            </button>
          </div>

          <div className="gcs-panel p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">润色结果（{polishOutput.style}）</h2>
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyTextToClipboard(polishOutput.polished);
                  onNotify(ok ? '已复制润色结果' : '复制失败', ok ? 'success' : 'error');
                }}
                className="gcs-btn-secondary text-xs py-1 px-2.5"
              >
                <Copy className="h-3.5 w-3.5" />
                复制结果
              </button>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap min-h-[140px]">
              {polishOutput.polished || '请在左侧输入文本后点击润色。'}
            </div>
            {polishOutput.changesMade.length > 0 && (
              <div className="rounded-lg border border-brand-100 bg-brand-50/40 p-3 space-y-1">
                <div className="text-xs font-semibold text-brand-900">本次具体优化项：</div>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                  {polishOutput.changesMade.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Reverse Localization */}
      {activeTab === 'reverse' && (
        <div className="space-y-4">
          <div className="gcs-panel p-4 sm:p-5 space-y-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              输入海外原文（英/德/日等），拆解其营销逻辑并重构为国内平台原生文案
            </h2>
            <textarea
              rows={5}
              value={overseasInput}
              onChange={(e) => setOverseasInput(e.target.value)}
              placeholder="粘贴一段海外品牌官网、YouTube、TikTok 或 Instagram 英文/德文/日文文案…"
              className="gcs-input text-sm leading-relaxed"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">目标国内平台</label>
                <select
                  value={reversePlatform}
                  onChange={(e) =>
                    setReversePlatform(e.target.value as 'xiaohongshu' | 'douyin' | 'wechat_channels')
                  }
                  className="gcs-input text-xs"
                >
                  <option value="xiaohongshu">小红书（真实经验/种草）</option>
                  <option value="douyin">抖音（3秒钩子+强节奏口播）</option>
                  <option value="wechat_channels">微信视频号（专业信任+转发分享）</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">所属行业参考</label>
                <select
                  value={reverseIndustry}
                  onChange={(e) => setReverseIndustry(e.target.value)}
                  className="gcs-input text-xs"
                >
                  {BUILTIN_INDUSTRIES.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.nameZh}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button type="button" onClick={handleRunReverse} className="gcs-btn-primary text-xs w-full py-2">
                  <Globe className="h-3.5 w-3.5" />
                  分析并反向本地化
                </button>
              </div>
            </div>
          </div>

          {reverseResult && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="gcs-panel p-4 sm:p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">海外原文深度拆解</h3>
                <dl className="space-y-2.5 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <dt className="font-medium text-slate-500">识别语种与可能面向市场</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {reverseResult.detectedLanguageLabel} · {reverseResult.likelyMarketZh}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <dt className="font-medium text-slate-500">原文表达逻辑</dt>
                    <dd className="mt-0.5 text-slate-800">{reverseResult.expressionLogicZh}</dd>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <dt className="font-medium text-slate-500">源平台内容特征推断</dt>
                    <dd className="mt-0.5 text-slate-800">{reverseResult.sourcePlatformTraitsZh}</dd>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <dt className="font-medium text-slate-500">提炼核心卖点</dt>
                    <dd className="mt-1 flex flex-wrap gap-1.5">
                      {reverseResult.extractedSellingPointsZh.map((pt, i) => (
                        <span key={i} className="rounded bg-white border border-slate-200 px-2 py-0.5 text-slate-700">
                          {pt}
                        </span>
                      ))}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="gcs-panel p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    已重构为：{reverseResult.adaptedCopy.platform} 原生文案
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyTextToClipboard(formatSingleCopyText(reverseResult.adaptedCopy));
                        onNotify(ok ? '已复制反向本地化文案' : '复制失败', ok ? 'success' : 'error');
                      }}
                      className="gcs-btn-secondary text-xs py-1 px-2.5"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      复制
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveCopyToCollection(reverseResult.adaptedCopy)}
                      className="gcs-btn-secondary text-xs py-1 px-2.5"
                    >
                      <Bookmark className="h-3.5 w-3.5 text-brand-600" />
                      收藏
                    </button>
                  </div>
                </div>
                <div className="text-sm font-semibold text-slate-900">{reverseResult.adaptedCopy.title}</div>
                <div className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {reverseResult.adaptedCopy.body}
                </div>
                <div className="text-xs text-brand-800 bg-brand-50/50 rounded-lg p-2.5">
                  <strong>行动引导：</strong>
                  {reverseResult.adaptedCopy.cta}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {reverseResult.adaptedCopy.hashtags.map((tag) => (
                    <span key={tag} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Cross-Platform Repurposing */}
      {activeTab === 'repurpose' && (
        <div className="space-y-4">
          <div className="gcs-panel p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">多平台二次改写（保留核心事实，彻底重构平台结构）</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                支持一键套用高频跨平台转换路线，例如 Instagram → 小红书、YouTube → 视频号、TikTok → 抖音、X → 小红书。
              </p>
            </div>

            {availableCopies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                当前工作区和收藏夹中暂无可选文案。请先在「文案工作台」生成一批文案，再回到此处一键转换平台。
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">1. 选择已生成的源文案</label>
                    <select
                      value={selectedSourceId}
                      onChange={(e) => setSelectedSourceId(e.target.value)}
                      className="gcs-input text-xs"
                    >
                      {availableCopies.map((c) => (
                        <option key={c.id} value={c.id}>
                          [{c.country} · {c.platform}] {c.title.slice(0, 26)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">2. 目标发布平台</label>
                    <select
                      value={repurposeTargetPlatform}
                      onChange={(e) => setRepurposeTargetPlatform(e.target.value)}
                      className="gcs-input text-xs"
                    >
                      {BUILTIN_PLATFORMS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nameZh}（{p.category === 'overseas' ? '海外' : '国内'}）
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">3. 目标受众市场</label>
                    <select
                      value={repurposeTargetMarket}
                      onChange={(e) => setRepurposeTargetMarket(e.target.value)}
                      className="gcs-input text-xs"
                    >
                      {BUILTIN_MARKETS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.countryNameZh}（{m.regionNameZh}）
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">常用路线速选：</span>
                  {RECOMMENDED_REPURPOSE_ROUTES.slice(0, 4).map((route) => (
                    <button
                      key={route.labelZh}
                      type="button"
                      onClick={() => {
                        setRepurposeTargetPlatform(route.to);
                        setRepurposeTargetMarket(
                          ['xiaohongshu', 'douyin', 'wechat_channels'].includes(route.to) ? 'cn' : 'us'
                        );
                      }}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600 hover:border-brand-300 hover:text-brand-700"
                    >
                      {route.labelZh}
                    </button>
                  ))}
                </div>

                <button type="button" onClick={handleRunRepurpose} className="gcs-btn-primary text-xs">
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  生成新平台版本
                </button>
              </>
            )}
          </div>

          {repurposeResult && (
            <div className="gcs-panel p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="text-sm font-semibold text-slate-900">
                  改写成品：{repurposeResult.country} · {repurposeResult.platform}（{repurposeResult.languageLabel}）
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextToClipboard(formatSingleCopyText(repurposeResult));
                      onNotify(ok ? '已复制改写后的文案' : '复制失败', ok ? 'success' : 'error');
                    }}
                    className="gcs-btn-secondary text-xs py-1 px-2.5"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    一键复制
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveCopyToCollection(repurposeResult)}
                    className="gcs-btn-secondary text-xs py-1 px-2.5"
                  >
                    <Bookmark className="h-3.5 w-3.5 text-brand-600" />
                    收藏到素材库
                  </button>
                </div>
              </div>
              <div className="text-sm font-semibold text-slate-900">{repurposeResult.title}</div>
              <div className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                {repurposeResult.body}
              </div>
              <div className="rounded-lg border border-brand-100 bg-brand-50/40 p-2.5 text-xs text-slate-700">
                <strong>CTA：</strong>
                {repurposeResult.cta}
              </div>
              <div className="text-xs text-slate-500 whitespace-pre-line">{repurposeResult.localization_reason}</div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Standalone Quality Checker */}
      {activeTab === 'quality' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="gcs-panel p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">粘贴任意待发布文案进行 8 维体检</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">发布平台</label>
                <select
                  value={qcPlatform}
                  onChange={(e) => setQcPlatform(e.target.value)}
                  className="gcs-input text-xs"
                >
                  {BUILTIN_PLATFORMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameZh}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">目标语言</label>
                <select
                  value={qcLanguage}
                  onChange={(e) => setQcLanguage(e.target.value)}
                  className="gcs-input text-xs"
                >
                  {GLOBAL_LANGUAGE_OPTIONS.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.labelZh}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">标题</label>
              <input value={qcTitle} onChange={(e) => setQcTitle(e.target.value)} className="gcs-input text-xs" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">正文</label>
              <textarea
                rows={6}
                value={qcBody}
                onChange={(e) => setQcBody(e.target.value)}
                className="gcs-input text-xs leading-relaxed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">行动引导（CTA）</label>
              <input
                value={qcCta}
                onChange={(e) => setQcCta(e.target.value)}
                placeholder="填写结尾行动引导（留空会提示缺少 CTA）"
                className="gcs-input text-xs"
              />
            </div>
          </div>

          <div className="gcs-panel p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="text-sm font-semibold text-slate-900">实时体检结果</h2>
              <span
                className={`font-mono text-lg font-bold ${
                  qcReport.score >= 85
                    ? 'text-emerald-600'
                    : qcReport.score >= 65
                      ? 'text-amber-600'
                      : 'text-rose-600'
                }`}
              >
                {qcReport.score} / 100
              </span>
            </div>
            <p className="text-xs text-slate-600">{qcReport.summaryZh}</p>

            {qcReport.passedDimensions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {qcReport.passedDimensions.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] text-emerald-700"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {d}
                  </span>
                ))}
              </div>
            )}

            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {qcReport.issues.map((issue) => (
                <div key={issue.id} className="rounded-lg border border-slate-200 p-3 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{issue.dimensionLabelZh}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        issue.severity === 'high'
                          ? 'bg-rose-50 text-rose-700'
                          : issue.severity === 'medium'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {issue.severity === 'high' ? '高风险' : issue.severity === 'medium' ? '建议改' : '提示'}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">命中：{issue.excerpt}</div>
                  <div className="text-slate-600">{issue.reasonZh}</div>
                  <div className="text-brand-700">
                    <strong>建议：</strong>
                    {issue.suggestionZh}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-slate-500">
              {qcReport.disclaimerZh}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Copy Comparison */}
      {activeTab === 'compare' && (
        <div className="space-y-4">
          <div className="gcs-panel p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">选择两份文案进行跨市场 / 跨平台深度对比</h2>
            {availableCopies.length < 2 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                需要至少 2 份已生成的文案才能进行对比。请先到「文案工作台」一键生成多市场文案。
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">左侧文案 A</label>
                  <select
                    value={leftCompareId}
                    onChange={(e) => setLeftCompareId(e.target.value)}
                    className="gcs-input text-xs"
                  >
                    {availableCopies.map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.country} · {c.platform} · {c.languageLabel}] {c.title.slice(0, 28)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">右侧文案 B</label>
                  <select
                    value={rightCompareId}
                    onChange={(e) => setRightCompareId(e.target.value)}
                    className="gcs-input text-xs"
                  >
                    {availableCopies.map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.country} · {c.platform} · {c.languageLabel}] {c.title.slice(0, 28)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {leftCopy && rightCopy && comparisonReport && (
            <>
              {/* Side by side text preview */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {[leftCopy, rightCopy].map((item, idx) => (
                  <div key={`${item.id}_${idx}`} className="gcs-panel p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-brand-700">
                        文案 {idx === 0 ? 'A' : 'B'}：{item.country} · {item.platform}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                        {item.languageLabel} · {item.body.length} 字符
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                    <div className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap max-h-56 overflow-y-auto">
                      {item.body}
                    </div>
                    <div className="text-xs text-slate-600">
                      <strong>CTA：</strong>
                      {item.cta}
                    </div>
                  </div>
                ))}
              </div>

              {/* 5-Dimension Strategy Diff */}
              <div className="gcs-panel p-4 sm:p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">五维表达策略差异对比</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                    <div className="font-semibold text-slate-800">1. 标题差异</div>
                    <p className="text-slate-600 leading-relaxed">{comparisonReport.titleDiffZh}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                    <div className="font-semibold text-slate-800">2. 表达逻辑差异</div>
                    <p className="text-slate-600 leading-relaxed">{comparisonReport.logicDiffZh}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                    <div className="font-semibold text-slate-800">3. 受众定位差异</div>
                    <p className="text-slate-600 leading-relaxed">{comparisonReport.audienceDiffZh}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                    <div className="font-semibold text-slate-800">4. 卖点强调差异</div>
                    <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                      {comparisonReport.sellingPointDiffZh}
                    </p>
                  </div>
                  <div className="rounded-lg bg-brand-50/40 border border-brand-100 p-3 space-y-1 md:col-span-2">
                    <div className="font-semibold text-brand-900">5. 行动引导（CTA）差异</div>
                    <p className="text-slate-700 leading-relaxed">{comparisonReport.ctaDiffZh}</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
