import { useMemo, useState } from 'react';
import { BookOpen, Globe2, Layers, Plus, Search, Trash2, X } from 'lucide-react';
import {
  BUILTIN_GLOSSARY,
  BUILTIN_INDUSTRIES,
  BUILTIN_PLATFORMS,
  BUILTIN_REPLACEMENTS,
  GLOBAL_COMPARISONS
} from '../data';
import type { GlossaryTerm, MarketConfig } from '../types';
import { getAllMarkets } from '../modules/market-adaptation/marketService';

interface KnowledgeBasePageProps {
  customMarkets: MarketConfig[];
  customGlossary: GlossaryTerm[];
  onAddCustomGlossary: (term: GlossaryTerm) => Promise<void>;
  onDeleteCustomGlossary: (id: string) => Promise<void>;
  onDeleteCustomMarket: (id: string) => Promise<void>;
  onLoadDemoIntoWorkbench: (sourceContent: string, industryId: string) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function KnowledgeBasePage({
  customMarkets,
  customGlossary,
  onAddCustomGlossary,
  onDeleteCustomGlossary,
  onDeleteCustomMarket,
  onLoadDemoIntoWorkbench,
  onNotify
}: KnowledgeBasePageProps) {
  const [activeTab, setActiveTab] = useState<'markets' | 'platforms' | 'glossary'>('markets');
  const [selectedMarketId, setSelectedMarketId] = useState<string>('us');
  const [marketSearch, setMarketSearch] = useState('');
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>('youtube');
  const [glossaryIndustry, setGlossaryIndustry] = useState<string>('all');
  const [glossarySearch, setGlossarySearch] = useState('');
  const [glossarySubTab, setGlossarySubTab] = useState<'terms' | 'replacements'>('terms');

  // Add custom glossary modal
  const [showAddTerm, setShowAddTerm] = useState(false);
  const [termInd, setTermInd] = useState('windows_doors');
  const [termZh, setTermZh] = useState('');
  const [termEn, setTermEn] = useState('');
  const [termDe, setTermDe] = useState('');
  const [termJa, setTermJa] = useState('');
  const [termDef, setTermDef] = useState('');
  const [termRec, setTermRec] = useState('');
  const [termAvoid, setTermAvoid] = useState('');

  const allMarkets = useMemo(() => getAllMarkets(customMarkets), [customMarkets]);
  const filteredMarkets = useMemo(() => {
    const q = marketSearch.trim().toLowerCase();
    if (!q) return allMarkets;
    return allMarkets.filter(
      (m) =>
        m.countryNameZh.toLowerCase().includes(q) ||
        m.countryNameEn.toLowerCase().includes(q) ||
        m.regionNameZh.toLowerCase().includes(q)
    );
  }, [allMarkets, marketSearch]);

  const activeMarket =
    allMarkets.find((m) => m.id === selectedMarketId) || allMarkets[0];

  const activePlatform =
    BUILTIN_PLATFORMS.find((p) => p.id === selectedPlatformId) || BUILTIN_PLATFORMS[0];

  const allGlossary = useMemo(
    () => [...customGlossary, ...BUILTIN_GLOSSARY],
    [customGlossary]
  );

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    return allGlossary.filter((g) => {
      if (glossaryIndustry !== 'all' && g.industryId !== glossaryIndustry) return false;
      if (!q) return true;
      const hay = `${g.zh} ${g.en} ${Object.values(g.otherLanguages).join(' ')} ${g.definitionZh} ${g.recommendedExpression}`.toLowerCase();
      return hay.includes(q);
    });
  }, [allGlossary, glossaryIndustry, glossarySearch]);

  const filteredReplacements = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    if (!q) return BUILTIN_REPLACEMENTS;
    return BUILTIN_REPLACEMENTS.filter((r) =>
      `${r.badExpression} ${r.betterExpression} ${r.zhNote} ${r.language}`.toLowerCase().includes(q)
    );
  }, [glossarySearch]);

  const handleCreateTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termZh.trim() || !termEn.trim()) return;
    const otherLanguages: Record<string, string> = {};
    if (termDe.trim()) otherLanguages['de-DE'] = termDe.trim();
    if (termJa.trim()) otherLanguages['ja-JP'] = termJa.trim();
    const entry: GlossaryTerm = {
      id: `gl_custom_${Date.now().toString(36)}`,
      industryId: termInd,
      zh: termZh.trim(),
      en: termEn.trim(),
      otherLanguages,
      definitionZh: termDef.trim() || '自定义行业专业术语',
      scenario: '自定义产品与市场沟通场景',
      recommendedExpression: termRec.trim() || termEn.trim(),
      avoidExpression: termAvoid.trim() || '避免脱离语义的直译或夸大表述',
      language: 'multi',
      recommendation: 'high',
      avoidScenario: '无',
      isCustom: true
    };
    await onAddCustomGlossary(entry);
    setTermZh('');
    setTermEn('');
    setTermDe('');
    setTermJa('');
    setTermDef('');
    setTermRec('');
    setTermAvoid('');
    setShowAddTerm(false);
    onNotify('已添加自定义行业词汇并自动接入生成引擎', 'success');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          策略与行业词库知识中心
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          所有策略、平台结构与专业术语均以开放 JSON Schema 结构化沉淀（共 {allMarkets.length} 个市场 · {BUILTIN_PLATFORMS.length} 个平台 · {allGlossary.length} 组行业术语 · {BUILTIN_REPLACEMENTS.length} 组替换词），支持离线查阅与持续扩展。
        </p>
      </div>

      {/* Top 3 Knowledge Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'markets' as const, label: `A. 市场策略库 (${allMarkets.length})`, icon: Globe2 },
          { id: 'platforms' as const, label: `B. 平台规则库 (${BUILTIN_PLATFORMS.length})`, icon: Layers },
          { id: 'glossary' as const, label: `C. 行业词库与替换词 (${allGlossary.length}+)`, icon: BookOpen }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'bg-brand-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB A: Markets KB + Global Comparisons */}
      {activeTab === 'markets' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4 gcs-panel p-3.5 space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={marketSearch}
                  onChange={(e) => setMarketSearch(e.target.value)}
                  placeholder="搜索国家或区域…"
                  className="gcs-input pl-8 py-1.5 text-xs"
                />
              </div>
              <div className="space-y-1 max-h-[540px] overflow-y-auto pr-1">
                {filteredMarkets.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMarketId(m.id)}
                    className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                      activeMarket.id === m.id
                        ? 'bg-brand-50 text-brand-800 border border-brand-200 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>
                      <span className="font-mono text-[10px] text-slate-400 mr-1.5">{m.flagCode}</span>
                      {m.countryNameZh}
                      {m.isCustom && (
                        <span className="ml-1.5 rounded bg-brand-100 px-1 text-[10px] text-brand-700">自定义</span>
                      )}
                    </span>
                    <span className="text-[11px] text-slate-400">{m.regionNameZh}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8 gcs-panel p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {activeMarket.countryNameZh}（{activeMarket.countryNameEn}）· {activeMarket.regionNameZh}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {activeMarket.positioningZh}
                  </p>
                </div>
                {activeMarket.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomMarket(activeMarket.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    删除自定义市场
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                  <div className="font-semibold text-slate-800">支持语言（可自由覆盖）</div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {activeMarket.supportedLanguages.map((l) => (
                      <span key={l.code} className="rounded bg-white border border-slate-200 px-2 py-0.5 text-[11px] text-slate-700">
                        {l.labelZh} ({l.code})
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                  <div className="font-semibold text-slate-800">推荐表达语气</div>
                  <p className="text-slate-600">{activeMarket.recommendedTone}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                  <div className="font-semibold text-slate-800">消费者沟通偏好</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                    {activeMarket.consumerPreferences.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                  <div className="font-semibold text-slate-800">营销与文化注意事项</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                    {activeMarket.culturalNotes.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-3">
                  <div className="font-semibold text-emerald-900 mb-1">常见推荐 CTA</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                    {activeMarket.recommendedCtas.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-rose-100 bg-rose-50/40 p-3">
                  <div className="font-semibold text-rose-900 mb-1">不推荐表达 / 雷区</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                    {activeMarket.avoidExpressions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  细分表达策略与句式库（共 {activeMarket.strategies.length} 条）
                </div>
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {activeMarket.strategies.map((st) => (
                    <div key={st.id} className="rounded-lg border border-slate-200 p-3 text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-slate-900">{st.expression}</span>
                        <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-700">
                          {st.scenario}
                        </span>
                      </div>
                      <p className="text-slate-600">{st.zhNote}</p>
                      <div className="text-[11px] text-slate-400">
                        语言：{st.language} · 不适用场景：{st.avoidScenario}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-slate-500">
                {activeMarket.assumptionNoteZh}
              </div>
            </div>
          </div>

          {/* Interactive Global Expression Comparison Gallery */}
          <div className="gcs-panel p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                精选学习案例：同一卖点，全球表达对照库（4 大行业）
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                可直接学习各国切入重心差异，或一键载入工作台生成全套 20 组文案。
              </p>
            </div>
            <div className="space-y-4">
              {GLOBAL_COMPARISONS.map((cmp) => (
                <div key={cmp.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{cmp.titleZh}</h3>
                      <p className="text-xs text-slate-500">核心卖点：{cmp.sellingPointZh}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLoadDemoIntoWorkbench(cmp.sourceDemoText, cmp.industryId)}
                      className="gcs-btn-secondary text-xs py-1 px-2.5"
                    >
                      带入工作台实测 →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
                    {cmp.entries.slice(0, 4).map((e) => (
                      <div key={`${cmp.id}_${e.marketId}_${e.platformId}`} className="rounded-lg bg-slate-50 p-3 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-slate-800">
                            {e.countryNameZh} · {e.platformNameZh}
                          </span>
                          <span className="text-[10px] text-brand-700 font-medium">{e.focusLabelZh}</span>
                        </div>
                        <p className="text-slate-900 font-medium leading-relaxed">“{e.sampleCopy}”</p>
                        <p className="text-[11px] text-slate-500">{e.whyItWorksZh}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB B: Platforms KB */}
      {activeTab === 'platforms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-3 gcs-panel p-3.5 space-y-1">
            {BUILTIN_PLATFORMS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlatformId(p.id)}
                className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                  activePlatform.id === p.id
                    ? 'bg-brand-50 text-brand-700 border border-brand-200'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{p.nameZh}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                  {p.category === 'overseas' ? '海外' : '国内'}
                </span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-9 gcs-panel p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {activePlatform.nameZh}（{activePlatform.nameEn}）
                </h2>
                <p className="mt-1 text-xs text-slate-600">{activePlatform.positioningZh}</p>
              </div>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-mono text-slate-500">
                可更新规则配置 v{activePlatform.ruleConfigVersion}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                <div className="font-semibold text-slate-800">典型受众</div>
                <p className="text-slate-600">{activePlatform.typicalAudience}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                <div className="font-semibold text-slate-800">表达语气与字数建议</div>
                <p className="text-slate-600">{activePlatform.toneGuide}</p>
                <p className="text-[11px] text-slate-500">{activePlatform.wordCountGuide}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                <div className="font-semibold text-slate-800">开头 Hook 与标签使用方式</div>
                <p className="text-slate-600">{activePlatform.hookRule}</p>
                <p className="text-slate-600">{activePlatform.hashtagRule}</p>
              </div>
              <div className="rounded-lg border border-amber-100 bg-amber-50/40 p-3 space-y-1">
                <div className="font-semibold text-amber-900">内容限制与注意事项</div>
                <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                  {activePlatform.restrictions.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-800">
                原生内容结构库（共 {activePlatform.structures.length} 套）
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
                {activePlatform.structures.map((st, idx) => (
                  <div key={st.id} className="rounded-lg border border-slate-200 p-3 text-xs space-y-1">
                    <div className="font-semibold text-slate-900">
                      {idx + 1}. {st.nameZh}
                    </div>
                    <div className="text-slate-600">
                      <strong>结构流向：</strong>
                      {st.bodyFlow}
                    </div>
                    <div className="text-slate-600">
                      <strong>CTA 位置：</strong>
                      {st.ctaPlacement}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      适用场景：{st.scenario} · 不适用：{st.avoidScenario}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB C: Industry Glossary & Replacement Rules */}
      {activeTab === 'glossary' && (
        <div className="space-y-4">
          <div className="gcs-panel p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setGlossarySubTab('terms')}
                  className={`rounded-md px-3 py-1 text-xs font-medium ${
                    glossarySubTab === 'terms' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  行业专业术语 ({allGlossary.length})
                </button>
                <button
                  type="button"
                  onClick={() => setGlossarySubTab('replacements')}
                  className={`rounded-md px-3 py-1 text-xs font-medium ${
                    glossarySubTab === 'replacements' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  营销替换词库 ({BUILTIN_REPLACEMENTS.length})
                </button>
              </div>

              {glossarySubTab === 'terms' && (
                <select
                  value={glossaryIndustry}
                  onChange={(e) => setGlossaryIndustry(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                >
                  <option value="all">全部行业 ({BUILTIN_INDUSTRIES.length})</option>
                  {BUILTIN_INDUSTRIES.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.nameZh}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-60">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={glossarySearch}
                  onChange={(e) => setGlossarySearch(e.target.value)}
                  placeholder="搜索中英文术语、释义或替换词…"
                  className="gcs-input pl-8 py-1.5 text-xs"
                />
              </div>
              {glossarySubTab === 'terms' && (
                <button
                  type="button"
                  onClick={() => setShowAddTerm(true)}
                  className="gcs-btn-primary text-xs py-1.5 px-3 shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  自定义词汇
                </button>
              )}
            </div>
          </div>

          {glossarySubTab === 'terms' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredGlossary.slice(0, 90).map((term) => {
                const indName =
                  BUILTIN_INDUSTRIES.find((i) => i.id === term.industryId)?.nameZh || term.industryId;
                return (
                  <div key={term.id} className="gcs-panel p-3.5 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {term.zh} · <span className="text-brand-700">{term.en}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{indName}</div>
                      </div>
                      {term.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomGlossary(term.id)}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="删除自定义词汇"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {Object.keys(term.otherLanguages).length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(term.otherLanguages).map(([code, val]) => (
                          <span key={code} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                            {code}: {val}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-slate-600 leading-relaxed">{term.definitionZh}</p>
                    <div className="rounded bg-emerald-50/60 px-2 py-1 text-[11px] text-emerald-900">
                      <strong>推荐表达：</strong>
                      {term.recommendedExpression}
                    </div>
                    <div className="rounded bg-rose-50/50 px-2 py-1 text-[11px] text-rose-800">
                      <strong>避免表达：</strong>
                      {term.avoidExpression}
                    </div>
                  </div>
                );
              })}
              {filteredGlossary.length > 90 && (
                <div className="md:col-span-2 xl:col-span-3 text-center text-xs text-slate-400 py-2">
                  当前匹配 {filteredGlossary.length} 条术语，已展示前 90 条；请使用搜索框或行业筛选精准定位。
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredReplacements.map((rule) => (
                <div key={rule.id} className="gcs-panel p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-mono text-slate-600">
                      {rule.language} · {rule.category}
                    </span>
                    <span className="text-[11px] text-slate-400">{rule.scenario}</span>
                  </div>
                  <div className="text-rose-700 line-through">× {rule.badExpression}</div>
                  <div className="font-semibold text-emerald-800">✓ {rule.betterExpression}</div>
                  <p className="text-slate-600 leading-relaxed">{rule.zhNote}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Custom Glossary Term Modal */}
      {showAddTerm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={() => setShowAddTerm(false)}
        >
          <form
            onSubmit={handleCreateTerm}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-semibold text-slate-900">添加自定义行业专业词汇</h3>
              <button type="button" onClick={() => setShowAddTerm(false)} className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">所属行业</label>
              <select value={termInd} onChange={(e) => setTermInd(e.target.value)} className="gcs-input text-xs">
                {BUILTIN_INDUSTRIES.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.nameZh}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">中文专业词 *</label>
                <input required value={termZh} onChange={(e) => setTermZh(e.target.value)} placeholder="如：系统窗" className="gcs-input text-xs" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">英文准确译法 *</label>
                <input required value={termEn} onChange={(e) => setTermEn(e.target.value)} placeholder="Architectural window system" className="gcs-input text-xs" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">德语（可选）</label>
                <input value={termDe} onChange={(e) => setTermDe(e.target.value)} placeholder="Systemfenster" className="gcs-input text-xs" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">日语（可选）</label>
                <input value={termJa} onChange={(e) => setTermJa(e.target.value)} placeholder="システム窓" className="gcs-input text-xs" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">专业解释</label>
              <input value={termDef} onChange={(e) => setTermDef(e.target.value)} placeholder="说明词义和专业边界" className="gcs-input text-xs" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">推荐营销表达</label>
              <input value={termRec} onChange={(e) => setTermRec(e.target.value)} placeholder="更自然可信的营销表述" className="gcs-input text-xs" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">不推荐表达</label>
              <input value={termAvoid} onChange={(e) => setTermAvoid(e.target.value)} placeholder="容易失真或违规的说法" className="gcs-input text-xs" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddTerm(false)} className="gcs-btn-secondary text-xs">
                取消
              </button>
              <button type="submit" className="gcs-btn-primary text-xs">
                保存词汇
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
