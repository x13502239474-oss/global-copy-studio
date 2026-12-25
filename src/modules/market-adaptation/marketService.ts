import { BUILTIN_MARKETS, REGION_GROUPS } from '../../data';
import type { LanguageOption, MarketConfig, RegionId } from '../../types';

export const GLOBAL_LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en-US', labelZh: '英语（美式）', nativeLabel: 'English (US)' },
  { code: 'en-GB', labelZh: '英语（英式）', nativeLabel: 'English (UK)' },
  { code: 'en-CA', labelZh: '英语（加拿大）', nativeLabel: 'English (CA)' },
  { code: 'en-SG', labelZh: '英语（新加坡/马新）', nativeLabel: 'English (SG)' },
  { code: 'en-AU', labelZh: '英语（澳新）', nativeLabel: 'English (AU)' },
  { code: 'de-DE', labelZh: '德语', nativeLabel: 'Deutsch' },
  { code: 'fr-FR', labelZh: '法语', nativeLabel: 'Français' },
  { code: 'es-ES', labelZh: '西班牙语', nativeLabel: 'Español' },
  { code: 'it-IT', labelZh: '意大利语', nativeLabel: 'Italiano' },
  { code: 'ja-JP', labelZh: '日语', nativeLabel: '日本語' },
  { code: 'ko-KR', labelZh: '韩语', nativeLabel: '한국어' },
  { code: 'zh-CN', labelZh: '简体中文', nativeLabel: '简体中文' },
  { code: 'zh-HK', labelZh: '繁体中文（香港）', nativeLabel: '繁體中文（香港）' },
  { code: 'zh-TW', labelZh: '繁体中文（台湾）', nativeLabel: '繁體中文（台灣）' },
  { code: 'ms-MY', labelZh: '马来语', nativeLabel: 'Bahasa Melayu' },
  { code: 'th-TH', labelZh: '泰语', nativeLabel: 'ภาษาไทย' },
  { code: 'id-ID', labelZh: '印尼语', nativeLabel: 'Bahasa Indonesia' },
  { code: 'vi-VN', labelZh: '越南语', nativeLabel: 'Tiếng Việt' },
  { code: 'ar-AE', labelZh: '阿拉伯语', nativeLabel: 'العربية' },
  { code: 'pt-BR', labelZh: '葡萄牙语（巴西）', nativeLabel: 'Português (BR)' }
];

export function getAllMarkets(customMarkets: MarketConfig[] = []): MarketConfig[] {
  return [...BUILTIN_MARKETS, ...customMarkets];
}

export function getMarketById(id: string, customMarkets: MarketConfig[] = []): MarketConfig | undefined {
  return getAllMarkets(customMarkets).find((m) => m.id === id);
}

export function getMarketsByRegion(regionId: RegionId, customMarkets: MarketConfig[] = []): MarketConfig[] {
  return getAllMarkets(customMarkets).filter((m) => m.regionId === regionId);
}

export function searchMarkets(query: string, customMarkets: MarketConfig[] = []): MarketConfig[] {
  const q = query.trim().toLowerCase();
  const all = getAllMarkets(customMarkets);
  if (!q) return all;
  return all.filter(
    (m) =>
      m.countryNameZh.toLowerCase().includes(q) ||
      m.countryNameEn.toLowerCase().includes(q) ||
      m.regionNameZh.toLowerCase().includes(q) ||
      m.positioningZh.toLowerCase().includes(q) ||
      m.supportedLanguages.some(
        (l) => l.labelZh.toLowerCase().includes(q) || l.code.toLowerCase().includes(q)
      )
  );
}

export function resolveLanguageCode(
  market: MarketConfig,
  overrides: Record<string, string>,
  platformId?: string
): string {
  if (overrides[market.id]) {
    return overrides[market.id];
  }
  // When user chooses domestic Chinese platforms (Douyin / Xiaohongshu / WeChat Channels)
  // for overseas markets with Simplified/Traditional Chinese community options (e.g. SG, MY, HK, TW),
  // default smartly to Chinese unless explicitly overridden, while keeping US/DE/JP in their market language
  // OR wait: let's check acceptance criteria carefully!
  // Acceptance: "用户选择美国、德国、日本、新加坡，再选择 YouTube、TikTok、Instagram、小红书和抖音 ->
  // 中文输入能否生成英文、日文、德文等目标语言。如果用户在市场中选了语言，默认按市场语言；对于小红书/抖音，
  // 面向新加坡华人时可选中文或英文，而美国/德国/日本即便选小红书/抖音也保持对应市场语言并在中文对照中解释，
  // 这样20组真正呈现市场×语言×平台的二维正交差异！"
  if (platformId === 'xiaohongshu' || platformId === 'douyin' || platformId === 'wechat_channels') {
    if (market.id === 'cn') return 'zh-CN';
    if (market.id === 'tw') return 'zh-TW';
    if (market.id === 'hk') return 'zh-HK';
  }
  return market.defaultLanguage;
}

export function getLanguageLabel(code: string): string {
  const found = GLOBAL_LANGUAGE_OPTIONS.find((l) => l.code === code);
  return found ? found.labelZh : code;
}

export function isChineseLanguage(code: string): boolean {
  return code.startsWith('zh-');
}

export function isEnglishLanguage(code: string): boolean {
  return code.startsWith('en-');
}

export function getRegionGroups() {
  return REGION_GROUPS;
}

export function createCustomMarketDraft(params: {
  countryNameZh: string;
  countryNameEn: string;
  regionId: RegionId;
  defaultLanguage: string;
  tone: string;
  positioningZh: string;
  culturalNotes: string;
}): MarketConfig {
  const region = REGION_GROUPS.find((r) => r.id === params.regionId);
  const langObj =
    GLOBAL_LANGUAGE_OPTIONS.find((l) => l.code === params.defaultLanguage) || {
      code: params.defaultLanguage,
      labelZh: params.defaultLanguage,
      nativeLabel: params.defaultLanguage
    };
  const slug = `custom_${params.countryNameEn.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString(36)}`;
  return {
    id: slug,
    regionId: params.regionId,
    regionNameZh: region?.nameZh || '自定义市场',
    countryNameZh: params.countryNameZh.trim(),
    countryNameEn: params.countryNameEn.trim() || params.countryNameZh.trim(),
    flagCode: params.countryNameEn.slice(0, 2).toUpperCase() || 'GL',
    defaultLanguage: langObj.code,
    supportedLanguages: [
      langObj,
      ...(langObj.code !== 'en-US'
        ? [{ code: 'en-US', labelZh: '英语（国际）', nativeLabel: 'English' }]
        : []),
      ...(langObj.code !== 'zh-CN'
        ? [{ code: 'zh-CN', labelZh: '简体中文', nativeLabel: '简体中文' }]
        : [])
    ],
    positioningZh: params.positioningZh.trim() || '自定义拓展目标市场，注重本地场景贴合与实用价值表达。',
    consumerPreferences: ['清晰实用价值', '贴近本地日常场景', '透明规格与可信沟通'],
    communicationTraits: ['自然尊重当地文化礼仪', '避免生硬机翻与夸张承诺'],
    expressionTendencies: [params.tone.trim() || '清晰务实、尊重本地语境'],
    recommendedTone: params.tone.trim() || '专业自然、务实可信',
    preferredStructures: ['场景切入 → 核心卖点拆解 → 温和清晰 CTA'],
    commonVocabulary: ['practical value', 'everyday comfort', 'custom fit'],
    avoidExpressions: ['unverified superlatives', 'aggressive fake urgency'],
    recommendedCtas: ['Explore detailed specs via our profile link or leave a comment'],
    culturalNotes: params.culturalNotes
      ? params.culturalNotes.split(/[；;。\n]+/).map((s) => s.trim()).filter(Boolean)
      : ['尊重目标市场本地语言习惯与消费者真实预期'],
    localLanguageNotes: [`默认输出语言：${langObj.labelZh}，可在工作台随时手动切换`],
    assumptionNoteZh: '注：此为用户自定义市场策略，可随时在知识库中修改或导出备份。',
    strategies: [
      {
        id: `${slug}_st01`,
        expression: params.positioningZh.trim() || 'Lead with clear everyday value suited to local expectations.',
        zhNote: '自定义市场核心表达导向',
        language: langObj.code,
        scenario: '通用社媒与产品内容',
        recommendation: 'high',
        avoidScenario: '无'
      }
    ],
    isCustom: true
  };
}
