import { BUILTIN_MARKETS, BUILTIN_PLATFORMS, BUILTIN_REPLACEMENTS } from '../../data';
import type { CopyResultItem, GlossaryTerm, WorkbenchInput } from '../../types';
import { analyzeSourceContent, detectSourceLanguage } from './analyzer';
import { generateLocalCopyItem } from './localGenerator';

export type PolishStyle = '更专业' | '更自然' | '更有说服力' | '更简洁' | '更有感染力';

export interface PolishResult {
  original: string;
  polished: string;
  style: PolishStyle;
  changesMade: string[];
  engineSource: 'local';
}

export function polishOriginalText(text: string, style: PolishStyle): PolishResult {
  const original = text.trim();
  if (!original) {
    return {
      original: '',
      polished: '',
      style,
      changesMade: [],
      engineSource: 'local'
    };
  }

  let working = original;
  const changesMade: string[] = [];

  // Step 1: Apply matching dictionary replacements (de-Chinglish / de-hype / de-AI-slop)
  for (const rule of BUILTIN_REPLACEMENTS) {
    const escaped = rule.badExpression.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    if (regex.test(working)) {
      working = working.replace(regex, rule.betterExpression);
      changesMade.push(`优化表达「${rule.badExpression}」→「${rule.betterExpression}」（${rule.zhNote}）`);
    }
  }

  const isZh = detectSourceLanguage(working) === 'zh';
  const clauses = working
    .split(/[。！？!?\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (style === '更专业') {
    if (isZh) {
      working = working
        .replace(/超级好用|特别棒|非常不错/g, '在日常使用中表现稳定可靠')
        .replace(/我们专注于/g, '聚焦核心体验与规格适配，提供');
      if (clauses.length >= 2) {
        working = `${clauses[0]}。\n\n核心要点：\n${clauses
          .slice(1)
          .map((c, i) => `${i + 1}. ${c}。`)
          .join('\n')}`;
        changesMade.push('按专业结构重排段落，将核心主张与要点分列以便快速扫读。');
      } else {
        working = `${working.replace(/[。！!]+$/, '')}，以清晰规格、可靠细节与透明体验为核心标准。`;
        changesMade.push('收敛口语修饰，增强专业客观表述与交付信任感。');
      }
    } else {
      working = working
        .replace(/\bvery good\b/gi, 'dependable')
        .replace(/\bsuper amazing\b/gi, 'well-engineered')
        .replace(/!+/g, '.');
      changesMade.push('Trimmed excessive exclamation marks and upgraded vague adjectives to grounded professional wording.');
    }
  } else if (style === '更自然') {
    if (isZh) {
      working = working
        .replace(/我们专注于/g, '如果平时比较在意实用体验，这套')
        .replace(/致力于为.*提供/g, '重点解决日常使用里的几个小麻烦，带来')
        .replace(/综上所述，?/g, '说白了，');
      changesMade.push('去除官方宣传稿腔调，转换为更贴近真人分享的自然口吻。');
    } else {
      working = working
        .replace(/\bwe are dedicated to providing\b/gi, 'built to bring you')
        .replace(/\butilize\b/gi, 'use')
        .replace(/\bin order to\b/gi, 'to');
      changesMade.push('Simplified stiff corporate wording into direct, conversational phrasing.');
    }
  } else if (style === '更有说服力') {
    if (isZh) {
      const lead = clauses[0] || working;
      const rest = clauses.slice(1).join('；');
      working = `先看最直接的日常变化：${lead}。${
        rest ? `\n\n具体体现在：${rest}。` : ''
      }\n\n建议结合自己的真实使用场景核对核心配置，把预算花在每天都能感受到的细节上。`;
      changesMade.push('采用“收益前置 + 场景依据 + 理性决策提醒”三段结构增强说服力，避免空洞夸大。');
    } else {
      working = `What changes in everyday use: ${working.replace(/\.$/, '')}.\n\nFocus on verifiable details that hold up over time rather than generic surface claims.`;
      changesMade.push('Reframed around tangible everyday outcomes and buyer proof points.');
    }
  } else if (style === '更简洁') {
    if (isZh) {
      working = working
        .replace(/其实说实话|众所周知|在当今快节奏的时代|可以说|非常非常|极其/g, '')
        .replace(/，并且同时/g, '，同时')
        .replace(/\s+/g, ' ')
        .trim();
      if (clauses.length > 2) {
        working = `${clauses.slice(0, 2).join('；')}。`;
      }
      changesMade.push('剔除冗余过渡词与重复修饰，保留核心卖点主干。');
    } else {
      working = working
        .replace(/\b(basically|actually|very|really|truly|just)\s+/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
      changesMade.push('Removed filler adverbs and tightened sentence rhythm.');
    }
  } else if (style === '更有感染力') {
    if (isZh) {
      working = `每天都会遇到的日常细节，值得被认真对待。\n\n${working.replace(/[。！!]+$/, '')}——让每一次使用都更从容、更省心。`;
      changesMade.push('增加生活场景温度与情绪画面开头，增强读者代入感。');
    } else {
      working = `The upgrades you appreciate most are the ones you feel quietly every morning and night.\n\n${working}`;
      changesMade.push('Added an evocative everyday-routine opener to strengthen reader resonance.');
    }
  }

  if (changesMade.length === 0) {
    changesMade.push(`已按「${style}」方向完成结构与节奏优化，并保留原始真实信息。`);
  }

  return {
    original,
    polished: working,
    style,
    changesMade,
    engineSource: 'local'
  };
}

export interface ReverseLocalizationResult {
  sourceText: string;
  detectedLanguageLabel: string;
  likelyMarketZh: string;
  expressionLogicZh: string;
  extractedSellingPointsZh: string[];
  sourcePlatformTraitsZh: string;
  adaptedCopy: CopyResultItem;
}

export function reverseLocalizeOverseasCopy(params: {
  overseasText: string;
  targetDomesticPlatformId: 'xiaohongshu' | 'douyin' | 'wechat_channels';
  industryId?: string;
  customGlossary?: GlossaryTerm[];
}): ReverseLocalizationResult {
  const { overseasText, targetDomesticPlatformId, industryId = 'other', customGlossary = [] } = params;
  const text = overseasText.trim();
  const lang = detectSourceLanguage(text);

  let detectedLanguageLabel = '英语（海外通用）';
  let likelyMarketZh = '北美 / 国际英语市场';
  let expressionLogicZh = '开门见山直击生活痛点 → 强调实用收益与清晰行动引导';

  if (lang === 'de') {
    detectedLanguageLabel = '德语';
    likelyMarketZh = '德国 / 德语区（DACH）';
    expressionLogicZh = '克制理性切入 → 强调材质构造、精度与长期节能耐用 → 无约束力咨询';
  } else if (lang === 'ja') {
    detectedLanguageLabel = '日语';
    likelyMarketZh = '日本市场';
    expressionLogicZh = '细腻日常氛围切入 → 礼貌敬体呈现贴心细节与安心定制 → 温和引导收藏了解';
  } else if (/colour|bespoke|aluminium|glazing|draught/i.test(text)) {
    detectedLanguageLabel = '英语（英式）';
    likelyMarketZh = '英国 / 英联邦市场';
    expressionLogicZh = '克制体面切入 → 注重耐候工艺与低调质感 → 温和探索引导';
  } else if (/HDB|condo|aircon|Singapore|humid/i.test(text)) {
    detectedLanguageLabel = '英语（新加坡/东南亚）';
    likelyMarketZh = '新加坡 / 东南亚英语市场';
    expressionLogicZh = '紧扣热带炎热与都市高密度场景 → 强调实用舒适与合理性价比';
  }

  const sourcePlatformTraitsZh =
    /#\w+.*#\w+.*#\w+/.test(text) && text.length > 180
      ? '疑似 Instagram / YouTube 长图文或描述栏风格（信息分段完整，带多标签）'
      : /1\/\d+|thread|reply below/i.test(text)
        ? '疑似 X (Twitter) 观点推文或 Thread 风格（高密度短句、强观点与讨论互动）'
        : /POV:|0-3s|watch how|stop scrolling/i.test(text)
          ? '疑似 TikTok / Reels 短视频口播风格（前 3 秒强痛点截停 + 画面演示）'
          : '通用海外社媒/独立站营销表达（偏向结果导向与直白场景价值）';

  const analysis = analyzeSourceContent(
    {
      sourceContent: text,
      industryId,
      brandOrProductName: '',
      factAnchors: { coreSpecs: '', targetScenes: '', brandPositioning: '', forbiddenClaims: '' }
    },
    customGlossary
  );

  const extractedSellingPointsZh =
    analysis.matchedGlossary.length > 0
      ? analysis.matchedGlossary.slice(0, 5).map((g) => `${g.zh}（${g.en}）`)
      : ['以目标用户真实日常痛点为切入点', '强调具体可感知的实用体验而非空泛自夸', '结尾配有低摩擦互动或了解指引'];

  const cnMarket = BUILTIN_MARKETS.find((m) => m.id === 'cn')!;
  const targetPlatform =
    BUILTIN_PLATFORMS.find((p) => p.id === targetDomesticPlatformId) || BUILTIN_PLATFORMS[0];

  const syntheticInput: WorkbenchInput = {
    workbenchMode: 'quick',
    industryMarketingMode: '',
    sourceContent: text,
    industryId: analysis.resolvedIndustryId,
    brandOrProductName: '',
    targetAudience: '普通消费者',
    contentGoal: '产品推广',
    expressionStyle:
      targetDomesticPlatformId === 'wechat_channels'
        ? '专业可信'
        : targetDomesticPlatformId === 'douyin'
          ? '直接有冲击力'
          : '轻松自然',
    creativityLevel: 'balanced',
    factAnchors: { coreSpecs: '', targetScenes: '', brandPositioning: '', forbiddenClaims: '' },
    selectedMarketIds: ['cn'],
    marketLanguageOverrides: { cn: 'zh-CN' },
    selectedPlatformIds: [targetPlatform.id],
    platformContentTypes: {
      xiaohongshu: 'experience',
      douyin: 'short_video',
      wechat_channels: 'trust_talk'
    },
    generationScope: 'all',
    focusMarketId: 'cn',
    focusPlatformId: targetPlatform.id,
    selectedPairs: []
  };

  const adaptedCopy = generateLocalCopyItem({
    batchId: `reverse_${Date.now().toString(36)}`,
    input: syntheticInput,
    market: cnMarket,
    platform: targetPlatform,
    customGlossary
  });

  adaptedCopy.localization_reason = `【反向本地化拆解】原文属于「${likelyMarketZh}」的「${expressionLogicZh}」写法；已提炼其真实核心卖点并按中国大陆「${targetPlatform.nameZh}」的原生阅读习惯彻底重构，避免英文语序翻译腔。\n${adaptedCopy.localization_reason}`;

  return {
    sourceText: text,
    detectedLanguageLabel,
    likelyMarketZh,
    expressionLogicZh,
    extractedSellingPointsZh,
    sourcePlatformTraitsZh,
    adaptedCopy
  };
}

export function repurposeCopyToPlatform(params: {
  sourceCopy: CopyResultItem;
  targetPlatformId: string;
  targetMarketId?: string;
  targetLanguageOverride?: string;
  targetContentTypeId?: string;
  customGlossary?: GlossaryTerm[];
}): CopyResultItem {
  const {
    sourceCopy,
    targetPlatformId,
    targetMarketId,
    targetLanguageOverride,
    targetContentTypeId,
    customGlossary = []
  } = params;

  const targetPlatform = BUILTIN_PLATFORMS.find((p) => p.id === targetPlatformId)!;
  const resolvedMarketId =
    targetMarketId ||
    (targetPlatform.category === 'domestic' && !['cn', 'tw', 'hk', 'sg', 'my'].includes(sourceCopy.marketId)
      ? 'cn'
      : sourceCopy.marketId);
  const market =
    BUILTIN_MARKETS.find((m) => m.id === resolvedMarketId) || BUILTIN_MARKETS.find((m) => m.id === 'cn')!;

  const combinedSource = `${sourceCopy.title}\n${sourceCopy.body}\n${sourceCopy.chinese_translation}`;

  const syntheticInput: WorkbenchInput = {
    workbenchMode: 'quick',
    industryMarketingMode: sourceCopy.industryMarketingMode || '',
    sourceContent: combinedSource,
    industryId: sourceCopy.industryId || 'other',
    brandOrProductName: '',
    targetAudience: '普通消费者',
    contentGoal: '产品推广',
    expressionStyle: '轻松自然',
    creativityLevel: 'balanced',
    factAnchors: { coreSpecs: '', targetScenes: '', brandPositioning: '', forbiddenClaims: '' },
    selectedMarketIds: [market.id],
    marketLanguageOverrides: targetLanguageOverride ? { [market.id]: targetLanguageOverride } : {},
    selectedPlatformIds: [targetPlatform.id],
    platformContentTypes: targetContentTypeId
      ? { [targetPlatform.id]: targetContentTypeId }
      : {},
    generationScope: 'all',
    focusMarketId: market.id,
    focusPlatformId: targetPlatform.id,
    selectedPairs: []
  };

  const rebuilt = generateLocalCopyItem({
    batchId: `repurpose_${Date.now().toString(36)}`,
    input: syntheticInput,
    market,
    platform: targetPlatform,
    customGlossary
  });

  rebuilt.localization_reason = `【多平台二次改写：${sourceCopy.platform} → ${targetPlatform.nameZh}】保留原稿核心产品事实与真实卖点，按 ${targetPlatform.nameZh} 的原生内容结构与 ${market.countryNameZh} 受众阅读节奏彻底重写。\n${rebuilt.localization_reason}`;
  return rebuilt;
}
