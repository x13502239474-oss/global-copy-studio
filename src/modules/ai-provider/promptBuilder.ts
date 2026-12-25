import { BUILTIN_INDUSTRIES, BUILTIN_MARKETING_MODES } from '../../data';
import type { GlossaryTerm, MarketConfig, PlatformConfig, WorkbenchInput } from '../../types';
import { getLanguageLabel, resolveLanguageCode } from '../market-adaptation/marketService';
import { getPlatformContentTypeLabel } from '../platform-adaptation/platformService';
import { analyzeSourceContent, getGlossaryTermInLanguage } from '../local-engine/analyzer';

export interface BuiltPromptPair {
  systemPrompt: string;
  userPrompt: string;
}

export function buildCrossCulturalPrompt(params: {
  input: WorkbenchInput;
  market: MarketConfig;
  platform: PlatformConfig;
  customGlossary?: GlossaryTerm[];
}): BuiltPromptPair {
  const { input, market, platform, customGlossary = [] } = params;
  const langCode = resolveLanguageCode(market, input.marketLanguageOverrides, platform.id);
  const langLabel = getLanguageLabel(langCode);
  const contentTypeId = input.platformContentTypes[platform.id] || platform.defaultContentType;
  const contentTypeLabel = getPlatformContentTypeLabel(platform, contentTypeId);

  const analysis = analyzeSourceContent(input, customGlossary);
  const industry = BUILTIN_INDUSTRIES.find((i) => i.id === analysis.resolvedIndustryId);
  const mode = BUILTIN_MARKETING_MODES.find((m) => m.id === input.industryMarketingMode);

  const glossaryHints = analysis.matchedGlossary
    .slice(0, 8)
    .map(
      (g) =>
        `- ${g.zh} => ${getGlossaryTermInLanguage(g, langCode)}（推荐：${g.recommendedExpression}；避免：${g.avoidExpression}）`
    )
    .join('\n');

  const creativityMap = {
    conservative: '保守：严格保留原始信息与结构，只做自然本土语言与平台格式适配，绝不扩写未经提及的细节。',
    balanced: '平衡：允许按目标市场文化重构开头、卖点顺序和叙事节奏，但全部事实严格源自用户输入。',
    creative: '创意：允许重构更有吸引力的场景切入点或对比视角，但严禁捏造任何不存在的数据、案例或承诺。'
  };

  const systemPrompt = [
    '你是一名资深跨文化国际营销策略专家与本地化母语文案总监。',
    '你的任务绝不是逐字翻译原文，而是基于目标国家文化表达习惯与目标社媒平台传播逻辑，进行真正的跨文化内容重构。',
    '',
    '【铁律：反虚构与合规底线】',
    '1. 保留原始信息中的真实卖点，使用目标语言母语者自然表达，彻底杜绝中式英语和机械翻译腔。',
    '2. 严禁虚构客户评价、虚构销量、虚构产品具体参数/分贝/百分比、虚构认证/奖项（如 CE/ISO/临床验证）。',
    '3. 严禁随意承诺绝对效果（如 100% 隔音、零甲醛、根治、绝对省电）或制造虚假稀缺感。',
    '4. 遵循目标市场和平台内容规范，避免过度营销硬广感。',
    '5. variants 中的 professional / natural / creative 三个版本必须具有明显不同的切入角度和表达结构，不能仅替换几个形容词。',
    '6. chinese_translation 必须是对最终目标语言文案真实含义与语气的自然中文意译，而不是机械逐词直译。',
    '7. 仅输出严格合法的单个 JSON 对象，不要包含 Markdown 代码块之外的多余解释文字。'
  ].join('\n');

  const userPrompt = [
    '请根据以下 12 项任务参数生成一套真正本土化的社媒发布文案：',
    '',
    `1. 【原始内容】：${input.sourceContent.trim()}`,
    `2. 【行业背景】：${industry?.nameZh || '通用'}（${industry?.descriptionZh || ''}）${
      mode ? `\n   - 已启用行业营销模式：${mode.nameZh}（重点：${mode.focusDimensions.join(' / ')}）\n   - 模式指令：${mode.promptDirectivesZh.join('；')}` : ''
    }`,
    `3. 【产品或品牌名称】：${input.brandOrProductName.trim() || '未指定（不要自行编造品牌名）'}`,
    `4. 【目标受众】：${input.targetAudience || '普通消费者'}；【内容目的】：${input.contentGoal || '产品推广'}`,
    `5. 【目标地区与国家】：${market.regionNameZh} - ${market.countryNameZh}（${market.countryNameEn}）`,
    `6. 【目标输出语言】：${langLabel}（语言代码：${langCode}）`,
    `7. 【目标发布平台与形式】：${platform.nameZh}（${platform.nameEn}） · ${contentTypeLabel}`,
    `8. 【平台内容规则】：`,
    `   - 定位：${platform.positioningZh}`,
    `   - 开头 Hook：${platform.hookRule}`,
    `   - 标题要求：${platform.titleRule}`,
    `   - 正文与排版：${platform.bodyRule} / ${platform.formattingRules.join('；')}`,
    `   - 标签策略：${platform.hashtagRule}`,
    `   - 字数参考：${platform.wordCountGuide}`,
    `9. 【地区文化表达策略】：`,
    `   - 市场定位：${market.positioningZh}`,
    `   - 表达倾向：${market.expressionTendencies.join('；')}`,
    `   - 推荐语气：${market.recommendedTone}`,
    `   - 不推荐表达：${market.avoidExpressions.join(' / ')}`,
    `   - 文化注意事项：${market.culturalNotes.join('；')}`,
    `10. 【目标表达风格】：${input.expressionStyle || '专业可信'}`,
    `11. 【创意程度】：${creativityMap[input.creativityLevel]}`,
    `12. 【事实锚点与禁止虚构红线】：`,
    `   - 核心客观事实：${input.factAnchors.coreSpecs.trim() || '以原始内容为准'}`,
    `   - 适用场景：${input.factAnchors.targetScenes.trim() || '结合目标市场真实日常场景'}`,
    `   - 品牌定位：${input.factAnchors.brandPositioning.trim() || '克制专业、真实可信'}`,
    `   - 严禁虚构内容：${input.factAnchors.forbiddenClaims.trim() || '不捏造认证、好评、销量、分贝/省电等具体数字'}`,
    glossaryHints ? `\n【参考行业专业术语（务必保证语义准确）】：\n${glossaryHints}` : '',
    '',
    '请严格按以下 JSON 结构返回（所有字段必填）：',
    JSON.stringify(
      {
        market: market.regionNameZh,
        country: market.countryNameZh,
        platform: platform.nameZh,
        language: langCode,
        content_type: contentTypeLabel,
        title: '生成的本土化标题',
        body: '生成的主版本正文（与你最推荐的风格版本一致）',
        cta: '本土化行动引导 CTA',
        hashtags: ['#tag1', '#tag2'],
        chinese_translation: '对最终文案含义的自然中文意译',
        localization_reason:
          '简洁实用的 5 点说明：①为什么这样组织开头 ②为什么用这种表达 ③为什么强调该卖点 ④为什么用该 CTA ⑤相比原文改变了什么',
        variants: {
          professional: 'A. 稳健专业版正文（结构与切入点明显区别于另两版）',
          natural: 'B. 自然传播版正文（生活化真实交流感）',
          creative: 'C. 创意吸睛版正文（更有记忆点的视角但不虚构事实）'
        }
      },
      null,
      2
    )
  ]
    .filter(Boolean)
    .join('\n');

  return { systemPrompt, userPrompt };
}
