import { Clock, ExternalLink, FileJson, FileText, Trash2 } from 'lucide-react';
import type { GenerationBatch } from '../types';
import {
  downloadTextFile,
  formatCopyListAsJson,
  formatCopyListAsMarkdown
} from '../services/export/exporters';

interface HistoryPageProps {
  batches: GenerationBatch[];
  onRestoreBatch: (batch: GenerationBatch) => void;
  onDeleteBatch: (id: string) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function HistoryPage({
  batches,
  onRestoreBatch,
  onDeleteBatch,
  onNotify
}: HistoryPageProps) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">历史生成记录</h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          所有生成批次自动保存在浏览器本地 IndexedDB，关闭页面或断网后依然可随时恢复编辑与导出。
        </p>
      </div>

      {batches.length === 0 ? (
        <div className="gcs-panel p-10 text-center space-y-2">
          <Clock className="h-8 w-8 text-slate-300 mx-auto" />
          <div className="text-sm font-medium text-slate-700">暂无历史生成记录</div>
          <p className="text-xs text-slate-500">
            前往「文案工作台」生成一批全球文案后，系统会自动为你保留完整历史快照。
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {batches.map((batch) => {
            const countries = Array.from(new Set(batch.items.map((i) => i.country)));
            const platforms = Array.from(new Set(batch.items.map((i) => i.platform)));
            return (
              <div
                key={batch.id}
                className="gcs-panel p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-slate-400">
                      {new Date(batch.createdAt).toLocaleString('zh-CN')}
                    </span>
                    <span className="rounded bg-brand-50 border border-brand-200 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                      {batch.resultCount} 组文案
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                      {batch.engineSummary}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 line-clamp-2">
                    {batch.sourceContent}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>市场：{countries.join(' / ')}</span>
                    <span>·</span>
                    <span>平台：{platforms.join(' / ')}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRestoreBatch(batch)}
                    className="gcs-btn-primary text-xs py-1.5 px-3"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    在工作台打开
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadTextFile(
                        `history-${batch.id}.md`,
                        formatCopyListAsMarkdown(batch.items, '历史批次导出', batch.sourceContent),
                        'text/markdown;charset=utf-8'
                      );
                      onNotify('已导出该历史批次为 Markdown', 'success');
                    }}
                    className="gcs-btn-secondary text-xs py-1.5 px-2.5"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    MD
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadTextFile(
                        `history-${batch.id}.json`,
                        formatCopyListAsJson(batch.items, batch.sourceContent),
                        'application/json;charset=utf-8'
                      );
                      onNotify('已导出该历史批次为 JSON', 'success');
                    }}
                    className="gcs-btn-secondary text-xs py-1.5 px-2.5"
                  >
                    <FileJson className="h-3.5 w-3.5" />
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteBatch(batch.id)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="删除历史批次"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
