import Dexie, { type Table } from 'dexie';
import type {
  CollectionFolder,
  CollectionItem,
  CopyResultItem,
  GenerationBatch,
  GlossaryTerm,
  MarketConfig
} from '../../types';

export const DEFAULT_FOLDERS: Omit<CollectionFolder, 'createdAt'>[] = [
  { id: 'folder_overseas', name: '海外营销', isDefault: true },
  { id: 'folder_domestic', name: '国内营销', isDefault: true },
  { id: 'folder_product', name: '产品推广', isDefault: true },
  { id: 'folder_brand', name: '品牌介绍', isDefault: true },
  { id: 'folder_video', name: '视频脚本', isDefault: true },
  { id: 'folder_high_conv', name: '高转化文案', isDefault: true },
  { id: 'folder_templates', name: '我的常用模板', isDefault: true }
];

export class GlobalCopyStudioDB extends Dexie {
  folders!: Table<CollectionFolder, string>;
  collections!: Table<CollectionItem, string>;
  historyBatches!: Table<GenerationBatch, string>;
  customGlossary!: Table<GlossaryTerm, string>;
  customMarkets!: Table<MarketConfig, string>;

  constructor(dbName = 'GlobalCopyStudioDB') {
    super(dbName);
    this.version(1).stores({
      folders: 'id, name, createdAt',
      collections: 'id, folderId, savedAt, updatedAt, copy.marketId, copy.platformId, copy.industryId',
      historyBatches: 'id, createdAt',
      customGlossary: 'id, industryId, zh, en',
      customMarkets: 'id, regionId, countryNameZh'
    });
  }
}

export const db = new GlobalCopyStudioDB();

export async function ensureDefaultFolders(database: GlobalCopyStudioDB = db): Promise<CollectionFolder[]> {
  const existing = await database.folders.toArray();
  const existingIds = new Set(existing.map((f) => f.id));
  const now = new Date().toISOString();
  const missing = DEFAULT_FOLDERS.filter((f) => !existingIds.has(f.id)).map((f) => ({
    ...f,
    createdAt: now
  }));
  if (missing.length > 0) {
    await database.folders.bulkPut(missing);
  }
  return database.folders.orderBy('createdAt').toArray();
}

export async function saveGenerationBatch(
  batch: GenerationBatch,
  database: GlobalCopyStudioDB = db
): Promise<void> {
  await database.historyBatches.put(batch);
}

export async function listHistoryBatches(database: GlobalCopyStudioDB = db): Promise<GenerationBatch[]> {
  const list = await database.historyBatches.orderBy('createdAt').reverse().toArray();
  return list;
}

export async function deleteHistoryBatch(batchId: string, database: GlobalCopyStudioDB = db): Promise<void> {
  await database.historyBatches.delete(batchId);
}

export async function addToCollection(params: {
  copy: CopyResultItem;
  folderId?: string;
  note?: string;
  database?: GlobalCopyStudioDB;
}): Promise<CollectionItem> {
  const database = params.database || db;
  await ensureDefaultFolders(database);
  const folderId =
    params.folderId ||
    (['youtube', 'x', 'tiktok', 'instagram', 'linkedin'].includes(params.copy.platformId)
      ? 'folder_overseas'
      : 'folder_domestic');
  const now = new Date().toISOString();
  const item: CollectionItem = {
    id: `col_${params.copy.id}`,
    folderId,
    savedAt: now,
    updatedAt: now,
    note: params.note || '',
    copy: JSON.parse(JSON.stringify(params.copy)) as CopyResultItem,
    versions: [
      {
        savedAt: now,
        title: params.copy.title,
        body: params.copy.body,
        cta: params.copy.cta,
        hashtags: [...params.copy.hashtags],
        note: '初始收藏版本'
      }
    ]
  };
  await database.collections.put(item);
  return item;
}

export async function updateCollectionItem(
  id: string,
  updates: {
    title: string;
    body: string;
    cta: string;
    hashtags: string[];
    folderId?: string;
    note?: string;
    versionNote?: string;
  },
  database: GlobalCopyStudioDB = db
): Promise<CollectionItem | undefined> {
  const existing = await database.collections.get(id);
  if (!existing) return undefined;
  const now = new Date().toISOString();
  const nextCopy: CopyResultItem = {
    ...existing.copy,
    title: updates.title,
    body: updates.body,
    cta: updates.cta,
    hashtags: [...updates.hashtags],
    updatedAt: now,
    isEdited: true
  };
  const updated: CollectionItem = {
    ...existing,
    folderId: updates.folderId ?? existing.folderId,
    note: updates.note ?? existing.note,
    updatedAt: now,
    copy: nextCopy,
    versions: [
      {
        savedAt: now,
        title: updates.title,
        body: updates.body,
        cta: updates.cta,
        hashtags: [...updates.hashtags],
        note: updates.versionNote || '手动编辑保存'
      },
      ...existing.versions
    ].slice(0, 20)
  };
  await database.collections.put(updated);
  return updated;
}

export async function createCustomFolder(
  name: string,
  database: GlobalCopyStudioDB = db
): Promise<CollectionFolder> {
  const folder: CollectionFolder = {
    id: `folder_custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name: name.trim(),
    isDefault: false,
    createdAt: new Date().toISOString()
  };
  await database.folders.put(folder);
  return folder;
}

export async function deleteCollectionItem(id: string, database: GlobalCopyStudioDB = db): Promise<void> {
  await database.collections.delete(id);
}

export async function addCustomGlossaryTerm(
  term: GlossaryTerm,
  database: GlobalCopyStudioDB = db
): Promise<void> {
  await database.customGlossary.put({ ...term, isCustom: true });
}

export async function deleteCustomGlossaryTerm(
  id: string,
  database: GlobalCopyStudioDB = db
): Promise<void> {
  await database.customGlossary.delete(id);
}

export async function addCustomMarket(
  market: MarketConfig,
  database: GlobalCopyStudioDB = db
): Promise<void> {
  await database.customMarkets.put({ ...market, isCustom: true });
}

export async function deleteCustomMarket(
  id: string,
  database: GlobalCopyStudioDB = db
): Promise<void> {
  await database.customMarkets.delete(id);
}
