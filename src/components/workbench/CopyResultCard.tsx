import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  GitCompareArrows,
  Hash,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  X
} from 'lucide-react';
import type { CopyResultItem, VariantKey } from '../../types';
import { copyTextToClipboard, formatSingleCopyText } from '../../services/export/exporters';

interface CopyResultCardProps {
  item: CopyResultItem;
  isSaved: boolean;
  isRegenerating: boolean;
  onUpdateItem: (updated: CopyResultItem) => void;
  onRegenerate: (item: CopyResultItem) => void;
  onToggleFavorite: (item: CopyResultItem) => void;
  onDelete: (id: string) => void;
  onInspectQuality: (item: CopyResultItem) => void;
  onSendToRepurpose: (item: CopyResultItem) => void;
  onSendToCompare: (item: CopyResultItem) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

const VARIANT_LABELS: { key: VariantKey; label: string }[] = [
  { key: 'professional', label: 'A. 稳健专业版' },
  { key: 'natural', label: 'B. 自然传播版' },
  { key: 'creative', label: 'C. 创意吸睛版' }
];

export function CopyResultCard({
  item,
  isSaved,
  isRegenerating,
  onUpdateItem,
  onRegenerate,
  onToggleFavorite,
  onDelete,
  onInspectQuality,
  onSendToRepurpose,
  onSendToCompare,
  onNotify
}: CopyResultCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showRationale, setShowRationale] = useState(true);
  const [editTitle, setEditTitle] = useState(item.title);
  const [editBody, setEditBody] = useState(item.body);
  const [editCta, setEditCta] = useState(item.cta);
  const [editTags, setEditTags] = useState(item.hashtags.join(' '));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isLongBody = item.body.length > 340;
  const displayedBody = isLongBody && !expanded ? `${item.body.slice(0, 340)}…` : item.body;

  const doCopy = async (key: string, text: string, label: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      onNotify(`已复制${label}（${item.country} · ${item.platform}）`, 'success');
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } else {
      onNotify('复制失败，请长按文本手动复制', 'error');
    }
  };

  const handleSwitchVariant = (variantKey: VariantKey) => {
    const nextBody = item.variants[variantKey] || item.body;
    onUpdateItem({
      ...item,
      activeVariant: variantKey,
      body: nextBody
    });
    setEditBody(nextBody);
  };

  const handleStartEdit = () => {
    setEditTitle(item.title);
    setEditBody(item.body);
    setEditCta(item.cta);
    setEditTags(item.hashtags.join(' '));
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    const parsedTags = editTags
      .split(/[\s,，]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    const updated: CopyResultItem = {
      ...item,
      title: editTitle.trim() || item.title,
      body: editBody.trim() || item.body,
      cta: editCta.trim(),
      hashtags: parsedTags,
      variants: {
        ...item.variants,
        [item.activeVariant]: editBody.trim() || item.body
      },
      updatedAt: new Date().toISOString(),
      isEdited: true
    };
    onUpdateItem(updated);
    setIsEditing(false);
    onNotify('文案修改已保存到当前工作区', 'success');
  };

  const engineBadge =
    item.engineSource === 'ai'
      ? { label: 'AI 智能改写', cls: 'bg-brand-50 text-brand-700 border border-brand-200' }
      : item.engineSource === 'ai_fallback_local'
        ? { label: 'AI 异常回退 · 本地规则生成', cls: 'bg-amber-50 text-amber-800 border border-amber-200' }
        : { label: '本地规则生成', cls: 'bg-slate-100 text-slate-700 border border-slate-200' };

  return (
    <article className="gcs-panel flex flex-col overflow-hidden">
      {/* Top Meta Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-slate-900">{item.country}</span>
          <span className="text-slate-300">·</span>
          <span className="rounded bg-brand-600 px-2 py-0.5 text-[11px] font-medium text-white">
            {item.platform}
          </span>
          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600">
            {item.languageLabel}
          </span>
          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-500">
            {item.content_type}
          </span>
          <span className="text-[11px] text-slate-400 hidden sm:inline">({item.market})</span>
        </div>

        <div className="flex items-center gap-1.5">
          {item.isEdited && (
            <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
              已编辑
            </span>
          )}
          <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${engineBadge.cls}`}>
            {engineBadge.label}
          </span>
        </div>
      </div>

      {/* Fallback or Honest Offline Boundary Alert */}
      {item.fallbackReason && (
        <div className="border-b border-amber-100 bg-amber-50/70 px-4 py-2 text-[11px] text-amber-900 flex items-start gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-600" />
          <span>AI 调用未成功（{item.fallbackReason}），已自动回退本地规则引擎完成生成。</span>
        </div>
      )}

      {item.untranslatedNotes && item.untranslatedNotes.length > 0 && (
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-600 leading-relaxed">
          <strong className="text-slate-800">离线能力边界提示：</strong>
          {item.untranslatedNotes[0]}
        </div>
      )}

      {/* 3-Variant Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {VARIANT_LABELS.map((v) => (
            <button
              key={v.key}
              type="button"
              onClick={() => handleSwitchVariant(v.key)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                item.activeVariant === v.key
                  ? 'bg-brand-50 text-brand-700 border border-brand-200'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => doCopy('all', formatSingleCopyText(item), '全部文案')}
          className="inline-flex items-center gap-1 rounded-md bg-brand-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-700"
        >
          {copiedKey === 'all' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedKey === 'all' ? '已复制' : '一键复制全部'}
        </button>
      </div>

      {/* Main Content Area (Read or Inline Edit) */}
      <div className="p-4 space-y-3.5 flex-1">
        {isEditing ? (
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">标题</label>
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="gcs-input text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">正文（当前版本）</label>
              <textarea
                rows={7}
                value={editBody}
                onChange={(e) => setEditBody(e.target.value)}
                className="gcs-input text-xs leading-relaxed"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">行动引导 (CTA)</label>
              <input
                value={editCta}
                onChange={(e) => setEditCta(e.target.value)}
                className="gcs-input text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Hashtags（空格分隔）</label>
              <input
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                className="gcs-input text-xs"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="gcs-btn-secondary text-xs py-1.5"
              >
                <X className="h-3.5 w-3.5" />
                取消
              </button>
              <button type="button" onClick={handleSaveEdit} className="gcs-btn-primary text-xs py-1.5">
                <Save className="h-3.5 w-3.5" />
                保存修改
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Title */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-medium text-slate-400">标题 / 首句吸引点</span>
                <button
                  type="button"
                  onClick={() => doCopy('title', item.title, '标题')}
                  className="text-[11px] text-slate-500 hover:text-brand-700 inline-flex items-center gap-0.5"
                >
                  {copiedKey === 'title' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  复制标题
                </button>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 leading-snug break-words">
                {item.title}
              </h3>
            </div>

            {/* Body */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-medium text-slate-400">正文内容</span>
                <button
                  type="button"
                  onClick={() => doCopy('body', item.body, '正文')}
                  className="text-[11px] text-slate-500 hover:text-brand-700 inline-flex items-center gap-0.5"
                >
                  {copiedKey === 'body' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  复制正文
                </button>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-[13px] leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
                {displayedBody}
              </div>
              {isLongBody && (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
                >
                  {expanded ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      收起长文案
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      展开完整文案（共 {item.body.length} 字符）
                    </>
                  )}
                </button>
              )}
            </div>

            {/* CTA */}
            <div className="rounded-lg border border-brand-100 bg-brand-50/40 px-3 py-2">
              <div className="text-[11px] font-medium text-brand-700 mb-0.5">行动引导（CTA）</div>
              <p className="text-xs text-slate-800 leading-relaxed break-words">{item.cta}</p>
            </div>

            {/* Hashtags & Platform Extras (SEO Keywords / Emoji) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                {item.hashtags.length > 0 && (
                  <button
                    type="button"
                    onClick={() => doCopy('tags', item.hashtags.join(' '), 'Hashtags')}
                    className="text-[11px] text-slate-500 hover:text-brand-700 inline-flex items-center gap-0.5 shrink-0"
                  >
                    <Hash className="h-3 w-3" />
                    复制标签
                  </button>
                )}
              </div>

              {item.platformExtras?.seoKeywords && item.platformExtras.seoKeywords.length > 0 && (
                <div className="text-[11px] text-slate-500">
                  <strong className="text-slate-700">SEO 关键词建议：</strong>
                  {item.platformExtras.seoKeywords.join(' · ')}
                </div>
              )}
              {item.platformExtras?.emojiSuggestions && item.platformExtras.emojiSuggestions.length > 0 && (
                <div className="text-[11px] text-slate-500">
                  <strong className="text-slate-700">推荐克制 Emoji 锚点：</strong>
                  {item.platformExtras.emojiSuggestions.join(' ')}
                </div>
              )}
            </div>

            {/* Natural Chinese Translation */}
            <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
              <div className="text-[11px] font-semibold text-slate-700">中文对照（自然意译）</div>
              <p className="text-xs leading-relaxed text-slate-600">{item.chinese_translation}</p>
            </div>

            {/* Localization Rationale */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
              <button
                type="button"
                onClick={() => setShowRationale((v) => !v)}
                className="flex w-full items-center justify-between text-left text-[11px] font-semibold text-slate-700"
              >
                <span>本地化修改说明（开头 · 语气 · 卖点 · CTA · 原文差异）</span>
                {showRationale ? <ChevronUp className="h-3.5 w-3.5 text-slate-400" /> : <ChevronDown className="h-3.5 w-3.5 text-slate-400" />}
              </button>
              {showRationale && (
                <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-slate-600">
                  <li>
                    <strong className="text-slate-800">开头组织：</strong>
                    {item.localization_breakdown.hookWhy}
                  </li>
                  <li>
                    <strong className="text-slate-800">表达方式：</strong>
                    {item.localization_breakdown.toneWhy}
                  </li>
                  <li>
                    <strong className="text-slate-800">核心卖点：</strong>
                    {item.localization_breakdown.sellingPointWhy}
                  </li>
                  <li>
                    <strong className="text-slate-800">CTA 逻辑：</strong>
                    {item.localization_breakdown.ctaWhy}
                  </li>
                  <li>
                    <strong className="text-slate-800">相对原文：</strong>
                    {item.localization_breakdown.diffFromSource}
                  </li>
                </ul>
              )}
            </div>
          </>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-100 bg-slate-50/40 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={handleStartEdit}
            className="gcs-btn-ghost text-xs py-1 px-2"
            title="编辑文案"
          >
            <Edit3 className="h-3.5 w-3.5" />
            编辑
          </button>
          <button
            type="button"
            disabled={isRegenerating}
            onClick={() => onRegenerate(item)}
            className="gcs-btn-ghost text-xs py-1 px-2"
            title="换一组策略与句式重新生成"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRegenerating ? 'animate-spin text-brand-600' : ''}`} />
            重生成
          </button>
          <button
            type="button"
            onClick={() => onInspectQuality(item)}
            className="gcs-btn-ghost text-xs py-1 px-2"
            title="运行 8 维规则质量检查"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-brand-600" />
            体检
          </button>
          <button
            type="button"
            onClick={() => onSendToRepurpose(item)}
            className="gcs-btn-ghost text-xs py-1 px-2"
            title="将此文案二次改写为其他平台版本"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            改写他平台
          </button>
          <button
            type="button"
            onClick={() => onSendToCompare(item)}
            className="gcs-btn-ghost text-xs py-1 px-2"
            title="发送到文案对比工具"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            对比
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleFavorite(item)}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              isSaved
                ? 'bg-brand-50 text-brand-700 border border-brand-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
            {isSaved ? '已收藏' : '收藏'}
          </button>
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            aria-label="删除此条结果"
            title="删除"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
