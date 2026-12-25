import { AlertCircle, AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import type { CopyResultItem } from '../../types';
import { checkCopyQuality } from '../../modules/quality-checker/checker';

interface QualityModalProps {
  item: CopyResultItem | null;
  onClose: () => void;
}

export function QualityModal({ item, onClose }: QualityModalProps) {
  if (!item) return null;

  const report = checkCopyQuality({
    title: item.title,
    body: item.body,
    cta: item.cta,
    hashtags: item.hashtags,
    platformId: item.platformId,
    language: item.language
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-brand-600" />
              文案质量体检报告
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {item.country} · {item.platform} · {item.languageLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="关闭体检窗口"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Score Header */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-baseline gap-1 shrink-0">
              <span
                className={`text-3xl font-bold font-mono ${
                  report.score >= 85
                    ? 'text-emerald-600'
                    : report.score >= 65
                      ? 'text-amber-600'
                      : 'text-rose-600'
                }`}
              >
                {report.score}
              </span>
              <span className="text-xs text-slate-400">/ 100</span>
            </div>
            <div className="text-xs leading-relaxed text-slate-700">{report.summaryZh}</div>
          </div>

          {/* Passed Dimensions */}
          {report.passedDimensions.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-600">已通过检查维度</div>
              <div className="flex flex-wrap gap-1.5">
                {report.passedDimensions.map((dim) => (
                  <span
                    key={dim}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {dim}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Detected Issues */}
          {report.issues.length > 0 ? (
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-slate-700">
                建议修改项（共 {report.issues.length} 条）
              </div>
              {report.issues.map((issue) => {
                const badgeCls =
                  issue.severity === 'high'
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : issue.severity === 'medium'
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600';
                const Icon =
                  issue.severity === 'high'
                    ? AlertCircle
                    : issue.severity === 'medium'
                      ? AlertTriangle
                      : Info;
                return (
                  <div
                    key={issue.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                        <Icon className="h-3.5 w-3.5 text-brand-600" />
                        {issue.dimensionLabelZh}
                      </span>
                      <span className={`rounded border px-2 py-0.5 text-[11px] font-medium ${badgeCls}`}>
                        {issue.severity === 'high' ? '高优先级' : issue.severity === 'medium' ? '建议优化' : '轻度提示'}
                      </span>
                    </div>
                    {issue.excerpt && (
                      <div className="rounded bg-slate-50 px-2.5 py-1 text-xs font-mono text-slate-600 break-words">
                        命中片段：{issue.excerpt}
                      </div>
                    )}
                    <p className="text-xs text-slate-600 leading-relaxed">{issue.reasonZh}</p>
                    <p className="text-xs text-brand-700 leading-relaxed">
                      <strong>修改建议：</strong>
                      {issue.suggestionZh}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              未检出翻译腔、极限词或明显格式缺陷，可结合品牌语气复核后直接复制发布。
            </div>
          )}

          {/* Honest Disclaimer */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
            {report.disclaimerZh}
          </div>
        </div>
      </div>
    </div>
  );
}
