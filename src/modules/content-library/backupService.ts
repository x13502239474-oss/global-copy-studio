import type {
  BackupPayload,
  CollectionFolder,
  CollectionItem,
  GlossaryTerm,
  ImportConflictStrategy,
  ImportPreviewSummary,
  MarketConfig
} from '../../types';
import { db, ensureDefaultFolders, type GlobalCopyStudioDB } from '../../services/storage/db';

/**
 * Exports user library data (folders, collections, custom glossary, custom markets).
 * SECURITY GUARANTEE: Never reads or serializes AI API keys or localStorage credentials.
 */
export async function buildBackupPayload(params?: {
  folderId?: string;
  database?: GlobalCopyStudioDB;
}): Promise<BackupPayload> {
  const database = params?.database || db;
  await ensureDefaultFolders(database);

  const allFolders = await database.folders.toArray();
  const allCollections = await database.collections.toArray();
  const customGlossary = await database.customGlossary.toArray();
  const customMarkets = await database.customMarkets.toArray();

  if (params?.folderId) {
    const targetFolder = allFolders.find((f) => f.id === params.folderId);
    const filteredCollections = allCollections.filter((c) => c.folderId === params.folderId);
    return {
      schemaVersion: '1.0',
      app: 'Global Copy Studio',
      exportedAt: new Date().toISOString(),
      scope: 'folder',
      folderName: targetFolder?.name,
      folders: targetFolder ? [targetFolder] : [],
      collections: filteredCollections,
      customGlossary: [],
      customMarkets: []
    };
  }

  return {
    schemaVersion: '1.0',
    app: 'Global Copy Studio',
    exportedAt: new Date().toISOString(),
    scope: 'all',
    folders: allFolders,
    collections: allCollections,
    customGlossary,
    customMarkets
  };
}

export async function previewBackupImport(
  rawJson: string,
  database: GlobalCopyStudioDB = db
): Promise<ImportPreviewSummary> {
  const errors: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      valid: false,
      errors: ['文件不是合法的 JSON 格式，请检查备份文件是否完整。'],
      folderCount: 0,
      collectionCount: 0,
      duplicateCollectionIds: [],
      customGlossaryCount: 0,
      customMarketCount: 0
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    errors.push('根节点必须为 JSON 对象。');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'Global Copy Studio') {
    errors.push('缺少或不符合 Global Copy Studio 备份标识（app 字段）。');
  }
  if (obj.schemaVersion !== '1.0') {
    errors.push(`不支持的备份格式版本：${String(obj.schemaVersion || '缺失')}`);
  }
  if (!Array.isArray(obj.collections)) {
    errors.push('collections 字段必须为数组。');
  }
  if (!Array.isArray(obj.folders)) {
    errors.push('folders 字段必须为数组。');
  }

  // Explicitly refuse any accidentally tampered payload containing secret fields
  if ('apiKey' in obj || 'aiConfig' in obj) {
    errors.push('检测到敏感 API 配置字段，请勿在备份 JSON 中包含密钥。');
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      folderCount: 0,
      collectionCount: 0,
      duplicateCollectionIds: [],
      customGlossaryCount: 0,
      customMarketCount: 0
    };
  }

  const payload = obj as unknown as BackupPayload;
  const validCollections = payload.collections.filter(
    (c): c is CollectionItem =>
      Boolean(c && typeof c.id === 'string' && c.copy && typeof c.copy.title === 'string' && typeof c.copy.body === 'string')
  );

  if (validCollections.length !== payload.collections.length) {
    errors.push('部分收藏条目数据结构损坏（缺少 id / title / body），已拦截导入。');
    return {
      valid: false,
      errors,
      folderCount: payload.folders.length,
      collectionCount: payload.collections.length,
      duplicateCollectionIds: [],
      customGlossaryCount: Array.isArray(payload.customGlossary) ? payload.customGlossary.length : 0,
      customMarketCount: Array.isArray(payload.customMarkets) ? payload.customMarkets.length : 0
    };
  }

  const existingCollections = await database.collections.toArray();
  const existingIds = new Set(existingCollections.map((c) => c.id));
  const existingSignatures = new Set(
    existingCollections.map((c) => `${c.copy.marketId}|${c.copy.platformId}|${c.copy.title}|${c.copy.body}`)
  );

  const duplicateCollectionIds = validCollections
    .filter(
      (c) =>
        existingIds.has(c.id) ||
        existingSignatures.has(`${c.copy.marketId}|${c.copy.platformId}|${c.copy.title}|${c.copy.body}`)
    )
    .map((c) => c.id);

  return {
    valid: true,
    errors: [],
    folderCount: payload.folders.length,
    collectionCount: validCollections.length,
    duplicateCollectionIds,
    customGlossaryCount: Array.isArray(payload.customGlossary) ? payload.customGlossary.length : 0,
    customMarketCount: Array.isArray(payload.customMarkets) ? payload.customMarkets.length : 0,
    payload
  };
}

export async function applyBackupImport(params: {
  payload: BackupPayload;
  strategy: ImportConflictStrategy;
  database?: GlobalCopyStudioDB;
}): Promise<{ importedCollections: number; skippedCollections: number; importedGlossary: number; importedMarkets: number }> {
  const { payload, strategy, database = db } = params;
  await ensureDefaultFolders(database);

  // Merge folders safely
  const existingFolders = await database.folders.toArray();
  const existingFolderIds = new Set(existingFolders.map((f) => f.id));
  const foldersToAdd: CollectionFolder[] = payload.folders.filter((f) => f && f.id && !existingFolderIds.has(f.id));
  if (foldersToAdd.length > 0) {
    await database.folders.bulkPut(foldersToAdd);
  }

  // Merge collections according to user-selected conflict strategy
  const existingCollections = await database.collections.toArray();
  const existingIds = new Set(existingCollections.map((c) => c.id));
  const existingSignatures = new Set(
    existingCollections.map((c) => `${c.copy.marketId}|${c.copy.platformId}|${c.copy.title}|${c.copy.body}`)
  );

  let importedCollections = 0;
  let skippedCollections = 0;

  for (const item of payload.collections) {
    const sig = `${item.copy.marketId}|${item.copy.platformId}|${item.copy.title}|${item.copy.body}`;
    const isDup = existingIds.has(item.id) || existingSignatures.has(sig);

    if (!isDup) {
      await database.collections.put(item);
      importedCollections++;
    } else if (strategy === 'skip') {
      skippedCollections++;
    } else if (strategy === 'overwrite') {
      await database.collections.put(item);
      importedCollections++;
    } else if (strategy === 'keep_both') {
      const cloned: CollectionItem = {
        ...item,
        id: `${item.id}_copy_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        note: item.note ? `${item.note}（导入保留副本）` : '导入保留副本',
        savedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await database.collections.put(cloned);
      importedCollections++;
    }
  }

  // Merge custom glossary & markets
  let importedGlossary = 0;
  if (Array.isArray(payload.customGlossary)) {
    for (const term of payload.customGlossary as GlossaryTerm[]) {
      if (term?.id && term?.zh) {
        await database.customGlossary.put({ ...term, isCustom: true });
        importedGlossary++;
      }
    }
  }

  let importedMarkets = 0;
  if (Array.isArray(payload.customMarkets)) {
    for (const market of payload.customMarkets as MarketConfig[]) {
      if (market?.id && market?.countryNameZh) {
        await database.customMarkets.put({ ...market, isCustom: true });
        importedMarkets++;
      }
    }
  }

  return { importedCollections, skippedCollections, importedGlossary, importedMarkets };
}
