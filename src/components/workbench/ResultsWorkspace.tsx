import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Grid2x2,
  LayoutList,
  Trash2
} from 'lucide-react';
import type { CopyResultItem, GenerationBatch } from '../../types';
import {
  copyTextToClipboard,
  downloadTextFile,
  formatCopyListAsJson,
  formatCopyListAsMarkdown,
  formatCopyMatrixAsCsv,
  formatSingleCopyText
} from '../../services/export/exporters';
import { CopyResultCard } from './CopyResultCard';

interface ResultsWorkspaceProps {
  batch: GenerationBatch;
  savedIds: Set<string>;
  regeneratingId: string | null;
  onUpdateItem: (updated: CopyResultItem) => void;
  onRegenerateItem: (item: CopyResultItem) => void;
  onToggleFavorite: (item: CopyResultItem) => void;
  onBatchFavorite: (items: CopyResultItem[]) => void;
  onDeleteItem: (id: string) => void;
  onClearBatch: () => void;
  onInspectQuality: (item: CopyResultItem) => void;
  onSendToRepurpose: (item: CopyResultItem) => void;
  onSendToCompare: (item: CopyResultItem) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function ResultsWorkspace({
  batch,
  savedIds,
  regeneratingId,
  onUpdateItem,
  onRegenerateItem,
  onToggleFavorite,
  onBatchFavorite,
  onDeleteItem,
  onClearBatch,
  onInspectQuality,
  onSendToRepurpose,
  onSendToCompare,
  onNotify
}: ResultsWorkspaceProps) {
  const [viewMode, setViewMode] = useState<'list' | 'matrix'>('list');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [langFilter, setLangFilter] = useState<string>('all');

  const countries = useMemo(
    () => Array.from(new Set(batch.items.map((i) => i.country))),
    [batch.items]
  );
  const platforms = useMemo(
    () => Array.from(new Set(batch.items.map((i) => i.platform))),
    [batch.items]
  );
  const languages = useMemo(
    () => Array.from(new Set(batch.items.map((i) => i.languageLabel))),
    [batch.items]
  );

  const filteredItems = useMemo(
    () =>
      batch.items.filter((item) => {
        if (countryFilter !== 'all' && item.country !== countryFilter) return false;
        if (platformFilter !== 'all' && item.platform !== platformFilter) return false;
        if (langFilter !== 'all' && item.languageLabel !== langFilter) return false;
        return true;
      }),
    [batch.items, countryFilter, platformFilter, langFilter]
  );

  // Matrix lookup map (country -> platform -> item)
  const matrixGrid = useMemo(() => {
    const map = new Map<string, CopyResultItem>();
    for (const item of filteredItems) {
      map.set(`${item.country}||${item.platform}`, item);
    }
    const rowCountries = Array.from(new Set(filteredItems.map((i) => i.country)));
    const colPlatforms = Array.from(new Set(filteredItems.map((i) => i.platform)));
    return { map, rowCountries, colPlatforms };
  }, [filteredItems]);

  const handleCopyAll = async () => {
    const combined = filteredItems
      .map((i) => `=== ${i.country} · ${i.platform} (${i.languageLabel}) ===\n${formatSingleCopyText(i)}`)
      .join('\n\n------------------------\n\n');
    const ok = await copyTextToClipboard(combined);
    onNotify(ok ? `已复制当前筛选下的 ${filteredItems.length} 组文案` : '复制失败', ok ? 'success' : 'error');
  };

  const handleExportMarkdown = (groupLabel?: string, itemsToExport = filteredItems) => {
    const md = formatCopyListAsMarkdown(
      itemsToExport,
      groupLabel ? `Global Copy Studio · ${groupLabel}` : 'Global Copy Studio · 全球化文案结果',
      batch.sourceContent
    );
    downloadTextFile(
      `global-copy-${groupLabel ? groupLabel.replace(/\s+/g, '-') : 'results'}-${Date.now()}.md`,
      md,
      'text/markdown;charset=utf-8'
    );
    onNotify(`已导出 Markdown（${itemsToExport.length} 组）`, 'success');
  };

  const handleExportJson = () => {
    const json = formatCopyListAsJson(filteredItems, batch.sourceContent);
    downloadTextFile(`global-copy-results-${Date.now()}.json`, json, 'application/json;charset=utf-8');
    onNotify(`已导出 JSON（${filteredItems.length} 组）`, 'success');
  };

  const handleExportCsv = () => {
    const csv = formatCopyMatrixAsCsv(filteredItems);
    downloadTextFile(`global-copy-matrix-${Date.now()}.csv`, csv, 'text/csv;charset=utf-8');
    onNotify(`已导出矩阵表格 CSV（${filteredItems.length} 组，可用 Excel 直接打开）`, 'success');
  };

  return (
    <section className="space-y-4" id="gcs-results-workspace">
      {/* Top Summary & Batch Controls */}
      <div className="gcs-panel p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">全球化文案生成工作台</h2>
              <span className="rounded-md bg-brand-50 border border-brand-200 px-2 py-0.5 text-xs font-medium text-brand-700">
                {batch.engineSummary}
              </span>
            </div>
            <p className="text-xs text-slate-600 line-clamp-2">
              <strong className="text-slate-800">原始内容：</strong>
              {batch.sourceContent}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-0.5">
              <span>
                已选市场：<strong className="text-slate-900">{countries.length}</strong> 个
              </span>
              <span>
                已选平台：<strong className="text-slate-900">{platforms.length}</strong> 个
              </span>
              <span>
                生成结果：<strong className="text-brand-700">{batch.items.length}</strong> 组
              </span>
            </div>
          </div>

          {/* View Mode Switcher: List vs Global Comparison Matrix */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 self-start shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'list' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              内容编辑列表
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'matrix' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Grid2x2 className="h-3.5 w-3.5" />
              全球表达对照矩阵
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setCountryFilter('all');
                setPlatformFilter('all');
                setLangFilter('all');
              }}
              className={`rounded-lg px-2.5 py-1.5 font-medium ${
                countryFilter === 'all' && platformFilter === 'all' && langFilter === 'all'
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              全部 ({batch.items.length})
            </button>

            <select
              aria-label="按国家筛选"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="all">按国家：全部 ({countries.length})</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="按平台筛选"
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="all">按平台：全部 ({platforms.length})</option>
              {platforms.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="按语言筛选"
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="all">按语言：全部 ({languages.length})</option>
              {languages.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          {/* Batch Action Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={handleCopyAll} className="gcs-btn-secondary text-xs py-1.5 px-2.5">
              <Copy className="h-3.5 w-3.5" />
              复制全部
            </button>
            <button
              type="button"
              onClick={() => handleExportMarkdown()}
              className="gcs-btn-secondary text-xs py-1.5 px-2.5"
            >
              <FileText className="h-3.5 w-3.5" />
              导出 MD
            </button>
            <button type="button" onClick={handleExportJson} className="gcs-btn-secondary text-xs py-1.5 px-2.5">
              <FileJson className="h-3.5 w-3.5" />
              导出 JSON
            </button>
            <button type="button" onClick={handleExportCsv} className="gcs-btn-secondary text-xs py-1.5 px-2.5">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              矩阵 CSV
            </button>
            {countryFilter !== 'all' && (
              <button
                type="button"
                onClick={() => handleExportMarkdown(`国家-${countryFilter}`, filteredItems)}
                className="gcs-btn-secondary text-xs py-1.5 px-2.5 border-brand-200 text-brand-700"
              >
                <Download className="h-3.5 w-3.5" />
                导出{countryFilter}
              </button>
            )}
            {platformFilter !== 'all' && (
              <button
                type="button"
                onClick={() => handleExportMarkdown(`平台-${platformFilter}`, filteredItems)}
                className="gcs-btn-secondary text-xs py-1.5 px-2.5 border-brand-200 text-brand-700"
              >
                <Download className="h-3.5 w-3.5" />
                导出{platformFilter}
              </button>
            )}
            <button
              type="button"
              onClick={() => onBatchFavorite(filteredItems)}
              className="gcs-btn-secondary text-xs py-1.5 px-2.5"
            >
              <BookmarkPlus className="h-3.5 w-3.5 text-brand-600" />
              批量收藏
            </button>
            <button
              type="button"
              onClick={onClearBatch}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              清空结果
            </button>
          </div>
        </div>
      </div>

      {/* Results Body: List View vs Global Comparison Matrix View */}
      {filteredItems.length === 0 ? (
        <div className="gcs-panel p-8 text-center text-sm text-slate-500">
          当前筛选条件下暂无文案，请调整国家、平台或语言筛选条件。
        </div>
      ) : viewMode === 'matrix' ? (
        <div className="gcs-panel overflow-hidden">
          <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                同一卖点 · 全球表达对照矩阵（{matrixGrid.rowCountries.length} 个市场 × {matrixGrid.colPlatforms.length} 个平台）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                横向看同一市场在不同平台的内容结构变化，纵向看同一平台在美、德、日、新等国家的文化切入差异。
              </p>
            </div>
            <span className="text-[11px] text-slate-400">左右滑动查看完整矩阵 · 点击任意单元格一键复制</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                  <th className="sticky left-0 z-10 bg-slate-50 px-4 py-3 w-36 border-r border-slate-200">
                    市场 / 语言
                  </th>
                  {matrixGrid.colPlatforms.map((plat) => (
                    <th key={plat} className="px-4 py-3 min-w-[260px] border-r border-slate-100 last:border-r-0">
                      {plat}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {matrixGrid.rowCountries.map((country) => {
                  const sampleItem = filteredItems.find((i) => i.country === country);
                  return (
                    <tr key={country} className="align-top hover:bg-slate-50/40">
                      <td className="sticky left-0 z-10 bg-white px-4 py-3.5 border-r border-slate-200">
                        <div className="font-semibold text-slate-900">{country}</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {sampleItem?.languageLabel}
                        </div>
                        <div className="mt-1.5 text-[10px] text-brand-700 bg-brand-50 rounded px-1.5 py-0.5 inline-block">
                          {sampleItem?.market}
                        </div>
                      </td>
                      {matrixGrid.colPlatforms.map((plat) => {
                        const cell = matrixGrid.map.get(`${country}||${plat}`);
                        if (!cell) {
                          return (
                            <td key={plat} className="px-4 py-3.5 text-slate-300 border-r border-slate-100 last:border-r-0">
                              —
                            </td>
                          );
                        }
                        return (
                          <td key={plat} className="px-4 py-3.5 border-r border-slate-100 last:border-r-0 space-y-2">
                            <div className="flex items-center justify-between gap-1">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                                {cell.content_type}
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await copyTextToClipboard(formatSingleCopyText(cell));
                                  onNotify(ok ? `已复制 ${cell.country} · ${cell.platform}` : '复制失败', ok ? 'success' : 'error');
                                }}
                                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-brand-700 hover:underline"
                              >
                                <Copy className="h-3 w-3" />
                                复制
                              </button>
                            </div>
                            <div className="font-semibold text-slate-900 leading-snug line-clamp-2">
                              {cell.title}
                            </div>
                            <p className="text-[11px] leading-relaxed text-slate-600 line-clamp-4 whitespace-pre-line">
                              {cell.body}
                            </p>
                            <div className="rounded bg-brand-50/50 px-2 py-1 text-[11px] text-brand-900 line-clamp-2">
                              <strong>中文对照：</strong>
                              {cell.chinese_translation}
                            </div>
                            <div className="text-[10px] text-slate-500 line-clamp-2">
                              <strong>差异重点：</strong>
                              {cell.localization_breakdown.sellingPointWhy}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredItems.map((item) => (
            <CopyResultCard
              key={item.id}
              item={item}
              isSaved={savedIds.has(item.id)}
              isRegenerating={regeneratingId === item.id}
              onUpdateItem={onUpdateItem}
              onRegenerate={onRegenerateItem}
              onToggleFavorite={onToggleFavorite}
              onDelete={onDeleteItem}
              onInspectQuality={onInspectQuality}
              onSendToRepurpose={onSendToRepurpose}
              onSendToCompare={onSendToCompare}
              onNotify={onNotify}
            />
          ))}
        </div>
      )}
    </section>
  );
}
