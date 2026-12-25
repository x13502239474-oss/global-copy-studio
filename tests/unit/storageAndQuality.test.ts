import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DEMO_DEFAULT_INPUT } from '../../src/data';
import { DEFAULT_AI_CONFIG } from '../../src/modules/ai-provider/presets';
import {
  applyBackupImport,
  buildBackupPayload,
  previewBackupImport
} from '../../src/modules/content-library/backupService';
import { runCopyGenerationBatch } from '../../src/modules/copy-generator/orchestrator';
import { checkCopyQuality, compareTwoCopies } from '../../src/modules/quality-checker/checker';
import {
  addToCollection,
  createCustomFolder,
  ensureDefaultFolders,
  GlobalCopyStudioDB,
  updateCollectionItem
} from '../../src/services/storage/db';
import type { WorkbenchInput } from '../../src/types';

const baseInput: WorkbenchInput = {
  workbenchMode: 'quick',
  industryMarketingMode: 'foreign_trade_home',
  sourceContent: DEMO_DEFAULT_INPUT.sourceContent,
  industryId: 'windows_doors',
  brandOrProductName: '',
  targetAudience: '普通消费者',
  contentGoal: '产品推广',
  expressionStyle: '专业可信',
  creativityLevel: 'balanced',
  factAnchors: { ...DEMO_DEFAULT_INPUT.factAnchors },
  selectedMarketIds: ['us', 'de'],
  marketLanguageOverrides: {},
  selectedPlatformIds: ['youtube'],
  platformContentTypes: {},
  generationScope: 'all',
  focusMarketId: 'us',
  focusPlatformId: 'youtube',
  selectedPairs: []
};

describe('Quality Checker, Side-by-Side Comparison, IndexedDB Persistence & Secure Backup', () => {
  it('flags Chinglish, unverified claims, missing CTA, and platform issues with honest disclaimer', () => {
    const report = checkCopyQuality({
      title: '全网第一！100%隔音门窗闭眼冲，超过二十个字的超级夸张小红书标题测试！！！',
      body: 'Our company provides high cost performance windows and 100% soundproof guarantee.',
      cta: '',
      platformId: 'xiaohongshu',
      language: 'en-US'
    });

    expect(report.score).toBeLessThan(65);
    const dims = new Set(report.issues.map((i) => i.dimension));
    expect(dims.has('translationese')).toBe(true);
    expect(dims.has('unverified_claim')).toBe(true);
    expect(dims.has('cta_clarity')).toBe(true);
    expect(dims.has('platform_fit')).toBe(true);
    expect(report.disclaimerZh).toContain('不能宣称具备完整的法律合规审查');
  });

  it('compares two generated market copies across 5 strategy dimensions', async () => {
    const batch = await runCopyGenerationBatch({
      input: baseInput,
      aiConfig: DEFAULT_AI_CONFIG
    });
    const cmp = compareTwoCopies(batch.items[0], batch.items[1]);
    expect(cmp.metrics.sameMarket).toBe(false);
    expect(cmp.metrics.sameLanguage).toBe(false);
    expect(cmp.sellingPointDiffZh).toContain('美国');
    expect(cmp.sellingPointDiffZh).toContain('德国');
  });

  it('persists folders/collections/versions in IndexedDB, handles import conflicts, and NEVER exports API keys', async () => {
    const testDb = new GlobalCopyStudioDB(`TestDB_${Date.now()}`);
    const folders = await ensureDefaultFolders(testDb);
    expect(folders.length).toBe(7);

    const customFolder = await createCustomFolder('外贸门窗精选', testDb);
    const batch = await runCopyGenerationBatch({
      input: baseInput,
      aiConfig: DEFAULT_AI_CONFIG
    });

    const saved = await addToCollection({
      copy: batch.items[0],
      folderId: customFolder.id,
      note: '测试收藏',
      database: testDb
    });

    const updated = await updateCollectionItem(
      saved.id,
      {
        title: 'Edited US YouTube Title',
        body: saved.copy.body,
        cta: saved.copy.cta,
        hashtags: saved.copy.hashtags
      },
      testDb
    );
    expect(updated?.versions.length).toBe(2);
    expect(updated?.copy.isEdited).toBe(true);

    // Export full backup and verify API key is strictly absent
    const backup = await buildBackupPayload({ database: testDb });
    const serialized = JSON.stringify(backup);
    expect(serialized).not.toContain('apiKey');
    expect(serialized).not.toContain('sk-');

    // Preview duplicate import
    const preview = await previewBackupImport(serialized, testDb);
    expect(preview.valid).toBe(true);
    expect(preview.duplicateCollectionIds.length).toBe(1);

    // Import with keep_both creates a safe duplicate copy
    const resKeep = await applyBackupImport({
      payload: preview.payload!,
      strategy: 'keep_both',
      database: testDb
    });
    expect(resKeep.importedCollections).toBe(1);
    expect((await testDb.collections.toArray()).length).toBe(2);

    // Tampered payload containing apiKey must be rejected
    const tampered = JSON.stringify({ ...backup, apiKey: 'sk-leaked' });
    const badPreview = await previewBackupImport(tampered, testDb);
    expect(badPreview.valid).toBe(false);

    await testDb.delete();
  });
});
