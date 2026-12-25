import { useMemo, useState } from 'react';
import { Check, Globe, Plus, Search, X } from 'lucide-react';
import type { MarketConfig, RegionId, WorkbenchInput } from '../../types';
import {
  createCustomMarketDraft,
  getAllMarkets,
  getLanguageLabel,
  getRegionGroups,
  GLOBAL_LANGUAGE_OPTIONS,
  searchMarkets
} from '../../modules/market-adaptation/marketService';

interface StepMarketsProps {
  input: WorkbenchInput;
  customMarkets: MarketConfig[];
  onChange: (patch: Partial<WorkbenchInput>) => void;
  onAddCustomMarket: (market: MarketConfig) => Promise<void>;
}

export function StepMarkets({
  input,
  customMarkets,
  onChange,
  onAddCustomMarket
}: StepMarketsProps) {
  const [activeRegion, setActiveRegion] = useState<RegionId | 'all'>('all');
  const [query, setQuery] = useState('');
  const [showCustomModal, setShowCustomModal] = useState(false);

  // Custom market form state
  const [cmZh, setCmZh] = useState('');
  const [cmEn, setCmEn] = useState('');
  const [cmRegion, setCmRegion] = useState<RegionId>('other_intl');
  const [cmLang, setCmLang] = useState('en-US');
  const [cmTone, setCmTone] = useState('务实清晰、尊重当地习惯');
  const [cmPos, setCmPos] = useState('');
  const [cmNotes, setCmNotes] = useState('');

  const regions = getRegionGroups();
  const allMarkets = useMemo(() => getAllMarkets(customMarkets), [customMarkets]);

  const visibleMarkets = useMemo(() => {
    const searched = query.trim() ? searchMarkets(query, customMarkets) : allMarkets;
    if (activeRegion === 'all') return searched;
    return searched.filter((m) => m.regionId === activeRegion);
  }, [allMarkets, customMarkets, query, activeRegion]);

  const selectedMarkets = useMemo(
    () =>
      input.selectedMarketIds
        .map((id) => allMarkets.find((m) => m.id === id))
        .filter((m): m is MarketConfig => Boolean(m)),
    [input.selectedMarketIds, allMarkets]
  );

  const toggleMarket = (marketId: string) => {
    const exists = input.selectedMarketIds.includes(marketId);
    const next = exists
      ? input.selectedMarketIds.filter((id) => id !== marketId)
      : [...input.selectedMarketIds, marketId];
    onChange({ selectedMarketIds: next });
  };

  const toggleRegionAll = (regionId: RegionId) => {
    const regionIds = allMarkets.filter((m) => m.regionId === regionId).map((m) => m.id);
    const allSelected = regionIds.every((id) => input.selectedMarketIds.includes(id));
    const next = allSelected
      ? input.selectedMarketIds.filter((id) => !regionIds.includes(id))
      : Array.from(new Set([...input.selectedMarketIds, ...regionIds]));
    onChange({ selectedMarketIds: next });
  };

  const handleLanguageChange = (marketId: string, langCode: string) => {
    onChange({
      marketLanguageOverrides: {
        ...input.marketLanguageOverrides,
        [marketId]: langCode
      }
    });
  };

  const handleCreateCustomMarket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmZh.trim()) return;
    const draft = createCustomMarketDraft({
      countryNameZh: cmZh,
      countryNameEn: cmEn || cmZh,
      regionId: cmRegion,
      defaultLanguage: cmLang,
      tone: cmTone,
      positioningZh: cmPos,
      culturalNotes: cmNotes
    });
    await onAddCustomMarket(draft);
    onChange({ selectedMarketIds: [...input.selectedMarketIds, draft.id] });
    setCmZh('');
    setCmEn('');
    setCmPos('');
    setCmNotes('');
    setShowCustomModal(false);
  };

  return (
    <section className="gcs-panel p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-md bg-brand-50 px-2 text-xs font-semibold text-brand-700">
              STEP 02
            </span>
            <h2 className="text-base font-semibold text-slate-900">选择目标市场与输出语言</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            每个国家独立匹配当地文化表达策略，且支持随时手动更改该市场的输出语言（例如新加坡自由切英语或简体中文）。
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onChange({ selectedMarketIds: ['us', 'de', 'jp', 'sg'] })}
            className="gcs-btn-secondary text-xs py-1.5 px-2.5"
          >
            恢复默认四国
          </button>
          <button
            type="button"
            onClick={() => setShowCustomModal(true)}
            className="gcs-btn-secondary text-xs py-1.5 px-2.5"
          >
            <Plus className="h-3.5 w-3.5 text-brand-600" />
            自定义市场
          </button>
        </div>
      </div>

      {/* Selected Markets + Per-Market Language Override Bar */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-700">
            已选择 <strong className="text-brand-700">{selectedMarkets.length}</strong> 个目标市场（可独立修改输出语言）
          </span>
          {selectedMarkets.length > 0 && (
            <button
              type="button"
              onClick={() => onChange({ selectedMarketIds: [] })}
              className="text-slate-400 hover:text-rose-600"
            >
              清空已选
            </button>
          )}
        </div>

        {selectedMarkets.length === 0 ? (
          <p className="text-xs text-slate-400 py-1">请至少从下方选择一个国家或地区。</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {selectedMarkets.map((market) => {
              const currentLang = input.marketLanguageOverrides[market.id] || market.defaultLanguage;
              return (
                <div
                  key={market.id}
                  className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-2.5 py-1.5 text-xs shadow-[0_1px_1px_rgba(15,23,42,0.03)]"
                >
                  <span className="font-semibold text-slate-800">{market.countryNameZh}</span>
                  <select
                    aria-label={`${market.countryNameZh}输出语言`}
                    value={currentLang}
                    onChange={(e) => handleLanguageChange(market.id, e.target.value)}
                    className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-700 focus:border-brand-500 focus:outline-none"
                  >
                    <optgroup label="该市场常用语言">
                      {market.supportedLanguages.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.labelZh}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="全部可选语言">
                      {GLOBAL_LANGUAGE_OPTIONS.filter(
                        (gl) => !market.supportedLanguages.some((sl) => sl.code === gl.code)
                      ).map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.labelZh}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <button
                    type="button"
                    onClick={() => toggleMarket(market.id)}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label={`移除${market.countryNameZh}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Region Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveRegion('all')}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              activeRegion === 'all'
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            全部地区 ({allMarkets.length})
          </button>
          {regions.map((region) => {
            const count = allMarkets.filter((m) => m.regionId === region.id).length;
            const active = activeRegion === region.id;
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => setActiveRegion(region.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {region.nameZh} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-56">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索国家、地区或语言…"
            className="gcs-input pl-8 py-1.5 text-xs"
          />
        </div>
      </div>

      {/* Quick Select-All for Active Region */}
      {activeRegion !== 'all' && (
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span>
            {regions.find((r) => r.id === activeRegion)?.descriptionZh}
          </span>
          <button
            type="button"
            onClick={() => toggleRegionAll(activeRegion)}
            className="font-medium text-brand-700 hover:underline shrink-0 ml-2"
          >
            全选 / 取消本地区
          </button>
        </div>
      )}

      {/* Market Selection Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
        {visibleMarkets.map((market) => {
          const isSelected = input.selectedMarketIds.includes(market.id);
          const effectiveLang = input.marketLanguageOverrides[market.id] || market.defaultLanguage;
          return (
            <button
              key={market.id}
              type="button"
              onClick={() => toggleMarket(market.id)}
              className={`group text-left rounded-xl border p-3 transition-colors ${
                isSelected
                  ? 'border-brand-500 bg-brand-50/50 ring-1 ring-brand-500/20'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex h-5 items-center rounded bg-slate-100 px-1.5 font-mono text-[10px] font-semibold text-slate-600">
                      {market.flagCode}
                    </span>
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {market.countryNameZh}
                    </span>
                    {market.isCustom && (
                      <span className="rounded bg-brand-100 px-1 text-[10px] text-brand-700">自定义</span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {market.regionNameZh} · {getLanguageLabel(effectiveLang)}
                  </div>
                </div>
                <div
                  className={`flex h-5 w-5 items-center justify-center rounded-md border shrink-0 transition-colors ${
                    isSelected
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-300 bg-white text-transparent group-hover:border-slate-400'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-600 line-clamp-2">
                {market.recommendedTone}
              </p>
            </button>
          );
        })}
      </div>

      {/* Custom Market Modal */}
      {showCustomModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          onClick={() => setShowCustomModal(false)}
        >
          <form
            onSubmit={handleCreateCustomMarket}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 shadow-xl space-y-3.5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-brand-600" />
                新建自定义目标市场
              </h3>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">国家/市场中文名 *</label>
                <input
                  required
                  value={cmZh}
                  onChange={(e) => setCmZh(e.target.value)}
                  placeholder="如：瑞士 / 墨西哥"
                  className="gcs-input text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">英文名称</label>
                <input
                  value={cmEn}
                  onChange={(e) => setCmEn(e.target.value)}
                  placeholder="Switzerland / Mexico"
                  className="gcs-input text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">所属区域</label>
                <select
                  value={cmRegion}
                  onChange={(e) => setCmRegion(e.target.value as RegionId)}
                  className="gcs-input text-xs"
                >
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nameZh}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">默认输出语言</label>
                <select
                  value={cmLang}
                  onChange={(e) => setCmLang(e.target.value)}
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
              <label className="block text-xs font-medium text-slate-700 mb-1">默认语气与表达倾向</label>
              <input
                value={cmTone}
                onChange={(e) => setCmTone(e.target.value)}
                className="gcs-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">市场定位描述</label>
              <textarea
                rows={2}
                value={cmPos}
                onChange={(e) => setCmPos(e.target.value)}
                placeholder="该市场用户最看重什么（如精度、性价比、生活场景等）"
                className="gcs-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">文化注意事项（分号分隔）</label>
              <input
                value={cmNotes}
                onChange={(e) => setCmNotes(e.target.value)}
                placeholder="如：重视多语规范；避免夸大绝对化宣称"
                className="gcs-input text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCustomModal(false)} className="gcs-btn-secondary text-xs">
                取消
              </button>
              <button type="submit" className="gcs-btn-primary text-xs">
                保存并选中
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
