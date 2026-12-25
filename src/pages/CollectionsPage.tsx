import { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Copy,
  Download,
  Edit3,
  FolderPlus,
  History,
  Save,
  Search,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { BUILTIN_INDUSTRIES } from '../data';
import type {
  CollectionFolder,
  CollectionItem,
  ImportConflictStrategy,
  ImportPreviewSummary
} from '../types';
import {
  applyBackupImport,
  buildBackupPayload,
  previewBackupImport
} from '../modules/content-library/backupService';
import {
  copyTextToClipboard,
  downloadTextFile,
  formatSingleCopyText
} from '../services/export/exporters';

interface CollectionsPageProps {
  folders: CollectionFolder[];
  collections: CollectionItem[];
  onCreateFolder: (name: string) => Promise<void>;
  onUpdateCollection: (
    id: string,
    updates: {
      title: string;
      body: string;
      cta: string;
      hashtags: string[];
      folderId?: string;
      note?: string;
    }
  ) => Promise<void>;
  onDeleteCollection: (id: string) => Promise<void>;
  onRefreshLibrary: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function CollectionsPage({
  folders,
  collections,
  onCreateFolder,
  onUpdateCollection,
  onDeleteCollection,
  onRefreshLibrary,
  onNotify
}: CollectionsPageProps) {
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [marketFilter, setMarketFilter] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [industryFilter, setIndustryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);

  // Edit & Version History modal state
  const [editingItem, setEditingItem] = useState<CollectionItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editCta, setEditCta] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editFolder, setEditFolder] = useState('');
  const [editNote, setEditNote] = useState('');
  const [historyItem, setHistoryItem] = useState<CollectionItem | null>(null);

  // Import preview modal state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importPreview, setImportPreview] = useState<ImportPreviewSummary | null>(null);
  const [conflictStrategy, setConflictStrategy] = useState<ImportConflictStrategy>('skip');

  const distinctCountries = useMemo(
    () => Array.from(new Set(collections.map((c) => c.copy.country))),
    [collections]
  );
  const distinctPlatforms = useMemo(
    () => Array.from(new Set(collections.map((c) => c.copy.platform))),
    [collections]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return collections.filter((item) => {
      if (selectedFolderId !== 'all' && item.folderId !== selectedFolderId) return false;
      if (marketFilter !== 'all' && item.copy.country !== marketFilter) return false;
      if (platformFilter !== 'all' && item.copy.platform !== platformFilter) return false;
      if (industryFilter !== 'all' && item.copy.industryId !== industryFilter) return false;
      if (q) {
        const hay = `${item.copy.title} ${item.copy.body} ${item.copy.cta} ${item.copy.country} ${item.copy.platform} ${item.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [collections, selectedFolderId, marketFilter, platformFilter, industryFilter, searchQuery]);

  const handleAddFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await onCreateFolder(newFolderName.trim());
    setNewFolderName('');
    setShowNewFolderInput(false);
    onNotify('已新建收藏夹分类', 'success');
  };

  const openEditModal = (item: CollectionItem) => {
    setEditingItem(item);
    setEditTitle(item.copy.title);
    setEditBody(item.copy.body);
    setEditCta(item.copy.cta);
    setEditTags(item.copy.hashtags.join(' '));
    setEditFolder(item.folderId);
    setEditNote(item.note);
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    const tags = editTags
      .split(/[\s,，]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
    await onUpdateCollection(editingItem.id, {
      title: editTitle.trim() || editingItem.copy.title,
      body: editBody.trim() || editingItem.copy.body,
      cta: editCta.trim(),
      hashtags: tags,
      folderId: editFolder,
      note: editNote
    });
    setEditingItem(null);
    onNotify('收藏文案已更新，旧版本已归档至历史记录', 'success');
  };

  const handleExportBackup = async (folderOnly: boolean) => {
    const payload = await buildBackupPayload(
      folderOnly && selectedFolderId !== 'all' ? { folderId: selectedFolderId } : undefined
    );
    const filename =
      folderOnly && payload.folderName
        ? `global-copy-folder-${payload.folderName}-${Date.now()}.json`
        : `global-copy-backup-all-${Date.now()}.json`;
    downloadTextFile(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    onNotify(
      `已导出 JSON 备份（${payload.collections.length} 条收藏；严格不含任何 API Key）`,
      'success'
    );
  };

  const handleSelectImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const preview = await previewBackupImport(text);
      setImportPreview(preview);
    } catch {
      onNotify('读取备份文件失败', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview?.valid || !importPreview.payload) return;
    const res = await applyBackupImport({
      payload: importPreview.payload,
      strategy: conflictStrategy
    });
    await onRefreshLibrary();
    setImportPreview(null);
    onNotify(
      `导入完成：新增/更新 ${res.importedCollections} 条收藏，跳过 ${res.skippedCollections} 条重复`,
      'success'
    );
  };

  return (
    <div className="space-y-5">
      {/* Header + Data Backup Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            我的收藏与素材管理
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            基于浏览器 IndexedDB 本地持久化存储，支持自定义分类、版本历史回溯与安全 JSON 备份迁移（绝不导出 API Key）。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleExportBackup(false)}
            className="gcs-btn-secondary text-xs py-1.5 px-3"
          >
            <Download className="h-3.5 w-3.5 text-brand-600" />
            导出全部备份 JSON
          </button>
          {selectedFolderId !== 'all' && (
            <button
              type="button"
              onClick={() => handleExportBackup(true)}
              className="gcs-btn-secondary text-xs py-1.5 px-3"
            >
              <Download className="h-3.5 w-3.5" />
              仅导出当前文件夹
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="gcs-btn-secondary text-xs py-1.5 px-3"
          >
            <Upload className="h-3.5 w-3.5 text-brand-600" />
            导入 JSON 备份
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleSelectImportFile}
          />
        </div>
      </div>

      {/* Main Split: Folders Sidebar + Content List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Folders Column */}
        <div className="lg:col-span-3 gcs-panel p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">收藏夹分类</span>
            <button
              type="button"
              onClick={() => setShowNewFolderInput((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              新建
            </button>
          </div>

          {showNewFolderInput && (
            <form onSubmit={handleAddFolder} className="flex gap-1.5">
              <input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="输入分类名…"
                className="gcs-input py-1 text-xs"
              />
              <button type="submit" className="gcs-btn-primary py-1 px-2.5 text-xs shrink-0">
                添加
              </button>
            </form>
          )}

          <div className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setSelectedFolderId('all')}
              className={`shrink-0 flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                selectedFolderId === 'all'
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>全部收藏</span>
              <span className="ml-2 text-[11px] opacity-75">{collections.length}</span>
            </button>
            {folders.map((folder) => {
              const count = collections.filter((c) => c.folderId === folder.id).length;
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => setSelectedFolderId(folder.id)}
                  className={`shrink-0 flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                    selectedFolderId === folder.id
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{folder.name}</span>
                  <span className="ml-2 text-[11px] opacity-75">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter + Cards Column */}
        <div className="lg:col-span-9 space-y-3.5">
          <div className="gcs-panel p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="按关键词搜索标题、正文或备注…"
                className="gcs-input pl-8 py-1.5 text-xs"
              />
            </div>
            <select
              value={marketFilter}
              onChange={(e) => setMarketFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="all">全部市场</option>
              {distinctCountries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="all">全部平台</option>
              {distinctPlatforms.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="all">全部行业</option>
              {BUILTIN_INDUSTRIES.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nameZh}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="gcs-panel p-10 text-center space-y-2">
              <Bookmark className="h-8 w-8 text-slate-300 mx-auto" />
              <div className="text-sm font-medium text-slate-700">当前分类下暂无收藏文案</div>
              <p className="text-xs text-slate-500">
                在工作台生成文案后，点击卡片右下角「收藏」或「批量收藏」即可持久化沉淀到本地素材库。
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
              {filtered.map((item) => {
                const folderName = folders.find((f) => f.id === item.folderId)?.name || '未分类';
                return (
                  <div key={item.id} className="gcs-panel p-4 flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-slate-900">{item.copy.country}</span>
                        <span className="rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          {item.copy.platform}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                          {item.copy.languageLabel}
                        </span>
                        <span className="rounded border border-brand-200 bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-700">
                          {folderName}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        v{item.versions.length}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                      {item.copy.title}
                    </h3>
                    <div className="rounded-lg bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap max-h-40 overflow-y-auto">
                      {item.copy.body}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <strong>CTA：</strong>
                      {item.copy.cta}
                    </div>
                    {item.note && (
                      <div className="text-[11px] text-brand-800 bg-brand-50/40 rounded px-2 py-1">
                        备注：{item.note}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-slate-100 mt-auto">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyTextToClipboard(formatSingleCopyText(item.copy));
                            onNotify(ok ? '已复制收藏文案' : '复制失败', ok ? 'success' : 'error');
                          }}
                          className="gcs-btn-ghost text-xs py-1 px-2"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          复制
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="gcs-btn-ghost text-xs py-1 px-2"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          编辑/移动
                        </button>
                        <button
                          type="button"
                          onClick={() => setHistoryItem(item)}
                          className="gcs-btn-ghost text-xs py-1 px-2"
                        >
                          <History className="h-3.5 w-3.5" />
                          版本({item.versions.length})
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteCollection(item.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="删除收藏"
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
      </div>

      {/* Edit Collection Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={() => setEditingItem(null)}
        >
          <div
            className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-semibold text-slate-900">编辑收藏文案（自动保留版本历史）</h3>
              <button type="button" onClick={() => setEditingItem(null)} className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">所属收藏夹</label>
                <select
                  value={editFolder}
                  onChange={(e) => setEditFolder(e.target.value)}
                  className="gcs-input text-xs"
                >
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">素材备注</label>
                <input
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="如：主推夏季投放版本"
                  className="gcs-input text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">标题</label>
              <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="gcs-input text-xs" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">正文</label>
              <textarea rows={7} value={editBody} onChange={(e) => setEditBody(e.target.value)} className="gcs-input text-xs leading-relaxed" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">CTA</label>
              <input value={editCta} onChange={(e) => setEditCta(e.target.value)} className="gcs-input text-xs" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Hashtags</label>
              <input value={editTags} onChange={(e) => setEditTags(e.target.value)} className="gcs-input text-xs" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingItem(null)} className="gcs-btn-secondary text-xs">
                取消
              </button>
              <button type="button" onClick={handleSaveEdit} className="gcs-btn-primary text-xs">
                <Save className="h-3.5 w-3.5" />
                保存新版本
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Version History Modal */}
      {historyItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={() => setHistoryItem(null)}
        >
          <div
            className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-semibold text-slate-900">
                版本历史（共 {historyItem.versions.length} 个快照）
              </h3>
              <button type="button" onClick={() => setHistoryItem(null)} className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              {historyItem.versions.map((ver, idx) => (
                <div key={`${ver.savedAt}_${idx}`} className="rounded-xl border border-slate-200 p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">
                      {idx === 0 ? '当前版本' : `历史快照 #${historyItem.versions.length - idx}`}
                      {ver.note ? ` · ${ver.note}` : ''}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {new Date(ver.savedAt).toLocaleString('zh-CN')}
                    </span>
                  </div>
                  <div className="font-medium text-slate-900">{ver.title}</div>
                  <p className="text-slate-600 whitespace-pre-wrap line-clamp-4">{ver.body}</p>
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onUpdateCollection(historyItem.id, {
                          title: ver.title,
                          body: ver.body,
                          cta: ver.cta,
                          hashtags: ver.hashtags
                        });
                        setHistoryItem(null);
                        onNotify('已恢复选定历史版本', 'success');
                      }}
                      className="text-brand-700 font-medium hover:underline"
                    >
                      恢复此版本
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Backup Import Preview & Conflict Resolution Modal */}
      {importPreview && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={() => setImportPreview(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-semibold text-slate-900">导入 JSON 备份预览</h3>
              <button type="button" onClick={() => setImportPreview(null)} className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>

            {!importPreview.valid ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 space-y-1">
                <div className="font-semibold">格式校验未通过：</div>
                <ul className="list-disc pl-4 space-y-0.5">
                  {importPreview.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">收藏文案</div>
                    <div className="mt-0.5 text-base font-bold text-slate-900">{importPreview.collectionCount}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">收藏夹分类</div>
                    <div className="mt-0.5 text-base font-bold text-slate-900">{importPreview.folderCount}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">自定义词汇</div>
                    <div className="mt-0.5 text-base font-bold text-slate-900">{importPreview.customGlossaryCount}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">自定义市场</div>
                    <div className="mt-0.5 text-base font-bold text-slate-900">{importPreview.customMarketCount}</div>
                  </div>
                </div>

                {importPreview.duplicateCollectionIds.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2 text-xs">
                    <div className="font-semibold text-amber-900">
                      检测到 {importPreview.duplicateCollectionIds.length} 条重复内容，请选择冲突处理方式：
                    </div>
                    <div className="space-y-1.5">
                      {(
                        [
                          { id: 'skip', label: '跳过重复条目（仅导入新增）' },
                          { id: 'overwrite', label: '覆盖现有重复条目' },
                          { id: 'keep_both', label: '保留两份（为导入条目创建副本）' }
                        ] as const
                      ).map((opt) => (
                        <label key={opt.id} className="flex items-center gap-2 text-amber-950 cursor-pointer">
                          <input
                            type="radio"
                            name="conflict-strategy"
                            checked={conflictStrategy === opt.id}
                            onChange={() => setConflictStrategy(opt.id)}
                          />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setImportPreview(null)} className="gcs-btn-secondary text-xs">
                关闭
              </button>
              {importPreview.valid && (
                <button type="button" onClick={handleConfirmImport} className="gcs-btn-primary text-xs">
                  确认导入本地库
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
