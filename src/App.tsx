import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEMO_DEFAULT_INPUT } from './data';
import type {
  AiConfig,
  CollectionFolder,
  CollectionItem,
  CopyResultItem,
  GenerationBatch,
  GlossaryTerm,
  IndustryModeId,
  MarketConfig,
  NavTabId,
  WorkbenchInput
} from './types';
import { AppShell } from './components/layout/AppShell';
import { ToastHost } from './components/layout/ToastHost';
import { WorkbenchPage } from './pages/WorkbenchPage';
import { ToolboxPage, type ToolboxTabId } from './pages/ToolboxPage';
import { HistoryPage } from './pages/HistoryPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { KnowledgeBasePage } from './pages/KnowledgeBasePage';
import { SettingsPage } from './pages/SettingsPage';
import { GuidePage } from './pages/GuidePage';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useToast } from './hooks/useToast';
import {
  regenerateSingleCopyItem,
  runCopyGenerationBatch,
  type BatchGenerationProgress
} from './modules/copy-generator/orchestrator';
import {
  addCustomGlossaryTerm,
  addCustomMarket,
  addToCollection,
  createCustomFolder,
  db,
  deleteCollectionItem,
  deleteCustomGlossaryTerm,
  deleteCustomMarket,
  deleteHistoryBatch,
  ensureDefaultFolders,
  listHistoryBatches,
  saveGenerationBatch,
  updateCollectionItem
} from './services/storage/db';
import { clearAiConfig, loadAiConfig, saveAiConfig } from './services/storage/preferences';

function createInitialInput(): WorkbenchInput {
  return {
    workbenchMode: 'quick',
    industryMarketingMode: (DEMO_DEFAULT_INPUT.industryMarketingMode as IndustryModeId) || 'foreign_trade_home',
    sourceContent: DEMO_DEFAULT_INPUT.sourceContent,
    industryId: DEMO_DEFAULT_INPUT.industryId,
    brandOrProductName: DEMO_DEFAULT_INPUT.brandOrProductName,
    targetAudience: DEMO_DEFAULT_INPUT.targetAudience,
    contentGoal: DEMO_DEFAULT_INPUT.contentGoal,
    expressionStyle: DEMO_DEFAULT_INPUT.expressionStyle,
    creativityLevel: 'balanced',
    factAnchors: { ...DEMO_DEFAULT_INPUT.factAnchors },
    selectedMarketIds: [...DEMO_DEFAULT_INPUT.selectedMarketIds],
    marketLanguageOverrides: {},
    selectedPlatformIds: [...DEMO_DEFAULT_INPUT.selectedPlatformIds],
    platformContentTypes: {
      youtube: 'standard_video',
      x: 'single_tweet',
      tiktok: 'short_script',
      instagram: 'feed',
      linkedin: 'b2b_post',
      douyin: 'short_video',
      xiaohongshu: 'pitfall',
      wechat_channels: 'trust_talk'
    },
    generationScope: 'all',
    focusMarketId: 'us',
    focusPlatformId: 'youtube',
    selectedPairs: []
  };
}

export function App() {
  const isOnline = useNetworkStatus();
  const pwa = usePwaInstall();
  const { toasts, showToast, dismissToast } = useToast();

  const [activeTab, setActiveTab] = useState<NavTabId>('workbench');
  const [toolboxInitialTab, setToolboxInitialTab] = useState<ToolboxTabId>('polish');

  const [input, setInput] = useState<WorkbenchInput>(createInitialInput);
  const [aiConfig, setAiConfig] = useState<AiConfig>(() => loadAiConfig());

  // Persisted IndexedDB library state
  const [folders, setFolders] = useState<CollectionFolder[]>([]);
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [historyBatches, setHistoryBatches] = useState<GenerationBatch[]>([]);
  const [customGlossary, setCustomGlossary] = useState<GlossaryTerm[]>([]);
  const [customMarkets, setCustomMarkets] = useState<MarketConfig[]>([]);

  // Active Workbench Generation State
  const [currentBatch, setCurrentBatch] = useState<GenerationBatch | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState<BatchGenerationProgress | null>(null);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Cross-page Toolbox handoff state
  const [repurposeTargetItem, setRepurposeTargetItem] = useState<CopyResultItem | null>(null);
  const [compareBasket, setCompareBasket] = useState<CopyResultItem[]>([]);

  const refreshLibrary = useCallback(async () => {
    try {
      const f = await ensureDefaultFolders();
      const [cols, hist, gloss, mkts] = await Promise.all([
        db.collections.orderBy('updatedAt').reverse().toArray(),
        listHistoryBatches(),
        db.customGlossary.toArray(),
        db.customMarkets.toArray()
      ]);
      setFolders(f);
      setCollections(cols);
      setHistoryBatches(hist);
      setCustomGlossary(gloss);
      setCustomMarkets(mkts);
    } catch {
      // Fallback safely if IndexedDB is restricted in private browsing
    }
  }, []);

  useEffect(() => {
    void refreshLibrary();
  }, [refreshLibrary]);

  const savedCopyIds = useMemo(
    () => new Set(collections.map((c) => c.copy.id)),
    [collections]
  );

  const availableCopiesForTools = useMemo(() => {
    const map = new Map<string, CopyResultItem>();
    for (const item of currentBatch?.items || []) {
      map.set(item.id, item);
    }
    for (const col of collections) {
      if (!map.has(col.copy.id)) {
        map.set(col.copy.id, col.copy);
      }
    }
    return Array.from(map.values());
  }, [currentBatch, collections]);

  const handlePatchInput = useCallback((patch: Partial<WorkbenchInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleGenerate = async (forceEngine?: 'local' | 'ai') => {
    if (!input.sourceContent.trim()) {
      showToast('请先在 STEP 01 输入原始内容或点击示例填入', 'warning');
      return;
    }
    if (input.selectedMarketIds.length === 0 || input.selectedPlatformIds.length === 0) {
      showToast('请至少选择一个目标市场和一个发布平台', 'warning');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsGenerating(true);
    setProgress({ completed: 0, total: 1, currentLabel: '准备生成队列…' });

    try {
      const batch = await runCopyGenerationBatch({
        input,
        aiConfig,
        customMarkets,
        customGlossary,
        forceEngine,
        signal: controller.signal,
        onProgress: setProgress
      });

      if (batch.items.length > 0) {
        setCurrentBatch(batch);
        await saveGenerationBatch(batch);
        await refreshLibrary();
        showToast(
          controller.signal.aborted
            ? `已取消生成，保留已完成的前 ${batch.items.length} 组文案`
            : `成功生成 ${batch.items.length} 组跨文化多平台文案`,
          controller.signal.aborted ? 'info' : 'success'
        );
        setTimeout(() => {
          document.getElementById('gcs-results-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      } else if (controller.signal.aborted) {
        showToast('已取消生成任务', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : '生成过程发生异常', 'error');
    } finally {
      setIsGenerating(false);
      setProgress(null);
      abortRef.current = null;
    }
  };

  const handleCancelGenerate = () => {
    abortRef.current?.abort();
  };

  const handleUpdateResultItem = async (updated: CopyResultItem) => {
    setCurrentBatch((prev) => {
      if (!prev) return prev;
      const nextBatch: GenerationBatch = {
        ...prev,
        items: prev.items.map((i) => (i.id === updated.id ? updated : i))
      };
      void saveGenerationBatch(nextBatch);
      return nextBatch;
    });
  };

  const handleRegenerateItem = async (item: CopyResultItem) => {
    setRegeneratingId(item.id);
    try {
      const next = await regenerateSingleCopyItem({
        existing: item,
        input,
        aiConfig,
        customMarkets,
        customGlossary
      });
      await handleUpdateResultItem(next);
      showToast(`已重新生成 ${item.country} · ${item.platform} 文案`, 'success');
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleToggleFavorite = async (item: CopyResultItem) => {
    const existingCol = collections.find((c) => c.copy.id === item.id);
    if (existingCol) {
      await deleteCollectionItem(existingCol.id);
      await refreshLibrary();
      showToast('已从我的收藏移除', 'info');
    } else {
      await addToCollection({ copy: item });
      await refreshLibrary();
      showToast(`已收藏「${item.country} · ${item.platform}」到本地素材库`, 'success');
    }
  };

  const handleBatchFavorite = async (items: CopyResultItem[]) => {
    let added = 0;
    for (const item of items) {
      if (!savedCopyIds.has(item.id)) {
        await addToCollection({ copy: item });
        added++;
      }
    }
    await refreshLibrary();
    showToast(added > 0 ? `已批量收藏 ${added} 组文案到本地素材库` : '当前筛选结果已全部在收藏夹中', 'success');
  };

  const handleDeleteResultItem = (id: string) => {
    setCurrentBatch((prev) => {
      if (!prev) return prev;
      const nextItems = prev.items.filter((i) => i.id !== id);
      if (nextItems.length === 0) return null;
      const nextBatch: GenerationBatch = {
        ...prev,
        resultCount: nextItems.length,
        items: nextItems
      };
      void saveGenerationBatch(nextBatch);
      return nextBatch;
    });
    showToast('已删除该条文案', 'info');
  };

  const handleSendToRepurpose = (item: CopyResultItem) => {
    setRepurposeTargetItem(item);
    setToolboxInitialTab('repurpose');
    setActiveTab('toolbox');
    showToast(`已将「${item.country} · ${item.platform}」载入多平台二次改写`, 'info');
  };

  const handleSendToCompare = (item: CopyResultItem) => {
    setCompareBasket((prev) => {
      const next = [item, ...prev.filter((x) => x.id !== item.id)].slice(0, 2);
      if (next.length >= 2) {
        setToolboxInitialTab('compare');
        setActiveTab('toolbox');
        showToast('已选中 2 份文案，正在打开双文策略对比', 'success');
      } else {
        showToast(`已加入对比槽 A（${item.country} · ${item.platform}），再选 1 条即可自动对比`, 'info');
      }
      return next;
    });
  };

  const handleAddCustomMarket = async (market: MarketConfig) => {
    await addCustomMarket(market);
    await refreshLibrary();
    showToast(`已创建自定义市场「${market.countryNameZh}」`, 'success');
  };

  const handleSaveAiConfig = (cfg: AiConfig) => {
    saveAiConfig(cfg);
    setAiConfig(cfg);
  };

  const handleClearAiConfig = () => {
    const reset = clearAiConfig();
    setAiConfig(reset);
  };

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOnline={isOnline}
        canInstall={pwa.canInstall}
        needRefresh={pwa.needRefresh}
        offlineReady={pwa.offlineReady}
        onInstall={() => void pwa.promptInstall()}
        onApplyUpdate={() => void pwa.applyUpdate()}
        onDismissOfflineReady={pwa.dismissOfflineReady}
        aiConfigured={Boolean(aiConfig.apiKey.trim())}
        collectionCount={collections.length}
      >
        {activeTab === 'workbench' && (
          <WorkbenchPage
            input={input}
            customMarkets={customMarkets}
            aiConfig={aiConfig}
            isOnline={isOnline}
            isGenerating={isGenerating}
            progress={progress}
            currentBatch={currentBatch}
            savedIds={savedCopyIds}
            regeneratingId={regeneratingId}
            onChangeInput={handlePatchInput}
            onAddCustomMarket={handleAddCustomMarket}
            onGenerate={handleGenerate}
            onCancelGenerate={handleCancelGenerate}
            onUpdateResultItem={handleUpdateResultItem}
            onRegenerateItem={handleRegenerateItem}
            onToggleFavorite={handleToggleFavorite}
            onBatchFavorite={handleBatchFavorite}
            onDeleteResultItem={handleDeleteResultItem}
            onClearBatch={() => {
              setCurrentBatch(null);
              showToast('已清空当前工作区结果', 'info');
            }}
            onSendToRepurpose={handleSendToRepurpose}
            onSendToCompare={handleSendToCompare}
            onNotify={showToast}
          />
        )}

        {activeTab === 'toolbox' && (
          <ToolboxPage
            initialTab={toolboxInitialTab}
            availableCopies={availableCopiesForTools}
            preselectedRepurposeItem={repurposeTargetItem}
            preselectedCompareItems={compareBasket}
            customGlossary={customGlossary}
            onSaveCopyToCollection={async (item) => {
              await addToCollection({ copy: item });
              await refreshLibrary();
              showToast('已保存到本地收藏夹', 'success');
            }}
            onNotify={showToast}
          />
        )}

        {activeTab === 'history' && (
          <HistoryPage
            batches={historyBatches}
            onRestoreBatch={(batch) => {
              setCurrentBatch(batch);
              setInput(batch.inputSnapshot);
              setActiveTab('workbench');
              showToast(`已恢复历史批次（${batch.resultCount} 组文案）到工作台`, 'success');
            }}
            onDeleteBatch={async (id) => {
              await deleteHistoryBatch(id);
              await refreshLibrary();
              showToast('已删除该历史批次', 'info');
            }}
            onNotify={showToast}
          />
        )}

        {activeTab === 'collections' && (
          <CollectionsPage
            folders={folders}
            collections={collections}
            onCreateFolder={async (name) => {
              await createCustomFolder(name);
              await refreshLibrary();
            }}
            onUpdateCollection={async (id, updates) => {
              await updateCollectionItem(id, updates);
              await refreshLibrary();
            }}
            onDeleteCollection={async (id) => {
              await deleteCollectionItem(id);
              await refreshLibrary();
              showToast('已删除收藏条目', 'info');
            }}
            onRefreshLibrary={refreshLibrary}
            onNotify={showToast}
          />
        )}

        {activeTab === 'knowledge' && (
          <KnowledgeBasePage
            customMarkets={customMarkets}
            customGlossary={customGlossary}
            onAddCustomGlossary={async (term) => {
              await addCustomGlossaryTerm(term);
              await refreshLibrary();
            }}
            onDeleteCustomGlossary={async (id) => {
              await deleteCustomGlossaryTerm(id);
              await refreshLibrary();
              showToast('已删除自定义词汇', 'info');
            }}
            onDeleteCustomMarket={async (id) => {
              await deleteCustomMarket(id);
              await refreshLibrary();
              showToast('已删除自定义市场', 'info');
            }}
            onLoadDemoIntoWorkbench={(sourceContent, industryId) => {
              setInput((prev) => ({ ...prev, sourceContent, industryId }));
              setActiveTab('workbench');
              showToast('已载入示例卖点到工作台 STEP 01', 'info');
            }}
            onNotify={showToast}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            aiConfig={aiConfig}
            isOnline={isOnline}
            onSaveConfig={handleSaveAiConfig}
            onClearConfig={handleClearAiConfig}
            onNotify={showToast}
          />
        )}

        {activeTab === 'guide' && <GuidePage />}
      </AppShell>

      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default App;
