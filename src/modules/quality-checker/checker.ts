import { BUILTIN_REPLACEMENTS } from '../../data';
import type {
  CopyComparisonReport,
  CopyResultItem,
  QualityCheckReport,
  QualityIssue
} from '../../types';

const UNVERIFIED_CLAIM_PATTERNS: { pattern: RegExp; reasonZh: string; suggestionZh: string }[] = [
  {
    pattern: /\b100\s*%\s*(?:soundproof|waterproof|effective|guaranteed|perfect|safe|pure)\b|100%\s*(?:隔音|有效|防水|根治|保证)|绝对(?:隔音|安全|有效|保值)/gi,
    reasonZh: '存在绝对化 100% / 绝对效果承诺，欧美广告合规与国内《广告法》均属高风险表述。',
    suggestionZh: '改为客观描述功能倾向，如「重点优化日常降噪与舒适体验」或「engineered to reduce outside noise」。'
  },
  {
    pattern: /全网第一|全行业第一|史上最强|行业天花板|零甲醛|七天美白|根治敏感肌|稳赚不赔|\bNo\.?\s*1\b|best in the market|world[- ]class|miracle\s+results?|das allerbeste|業界No\.?1|絶対に満足/gi,
    reasonZh: '检测到无第三方实证支撑的最高级/极限词或违规医疗/环保宣称。',
    suggestionZh: '去除最高级与绝对词，改用具体材质工艺、使用场景与透明规格赢得信任。'
  },
  {
    pattern: /save\s+\d{2,}%\s+(?:energy|electricity|bills?)|节省\s*\d{2,}%\s*电费|效率提升\s*\d{2,}倍|garantiert\s+\d+%/gi,
    reasonZh: '出现未经验证的量化节省/提效比例，若无公开检测报告支撑容易引发合规风险或差评。',
    suggestionZh: '除非能明确附上测试前提与权威出处，否则改为定性描述（如「支持室内恒温舒适与节能体验」）。'
  }
];

const HYPE_AI_TELL_PATTERNS: { pattern: RegExp; reasonZh: string; suggestionZh: string }[] = [
  {
    pattern: /\b(delve into|tapestry of|revolutionary game[- ]changer|unlock your full potential|elevate your lifestyle|seamless synergy)\b/gi,
    reasonZh: '存在典型英文 AI 模板词或浮夸营销套话，容易被海外受众识别为廉价 AI 生成稿。',
    suggestionZh: '替换为具体动词和真实日常体验词汇（如 simplify / reduce / tailored to your space）。'
  },
  {
    pattern: /不仅仅是.{2,12}更是|绝绝子|闭眼冲|不买后悔|狠狠爱住|亏本大甩卖|疯狂抢购|赋能.*闭环/g,
    reasonZh: '存在明显模板营销腔、AI 固定排比或过度煽动催单话术，会削弱中高端商业信任感。',
    suggestionZh: '用真实生活细节、具体使用感受与克制选型建议替代口号式热词。'
  }
];

const DIMENSION_LABELS: Record<QualityIssue['dimension'], string> = {
  grammar: '语法与基础格式',
  translationese: '翻译腔检测',
  repetition: '重复表达检查',
  marketing_hype: '营销话术自然度',
  unverified_claim: '宣传承诺与事实边界',
  cta_clarity: '行动号召 (CTA) 清晰度',
  platform_fit: '平台形式匹配度',
  language_convention: '目标语言表达习惯'
};

export function checkCopyQuality(params: {
  title: string;
  body: string;
  cta: string;
  hashtags?: string[];
  platformId?: string;
  language?: string;
}): QualityCheckReport {
  const { title, body, cta, hashtags = [], platformId = '', language = '' } = params;
  const fullText = [title, body, cta].filter(Boolean).join('\n');
  const issues: QualityIssue[] = [];
  let issueIdx = 1;

  const pushIssue = (
    dimension: QualityIssue['dimension'],
    severity: QualityIssue['severity'],
    excerpt: string,
    reasonZh: string,
    suggestionZh: string
  ) => {
    issues.push({
      id: `qi_${issueIdx++}`,
      dimension,
      dimensionLabelZh: DIMENSION_LABELS[dimension],
      severity,
      excerpt: excerpt.slice(0, 80),
      reasonZh,
      suggestionZh
    });
  };

  // 1. Grammar & basic formatting checks
  if (!title.trim() || !body.trim()) {
    pushIssue(
      'grammar',
      'high',
      !title.trim() ? '（标题为空）' : '（正文为空）',
      '缺少完整标题或正文主体，影响直接发布。',
      '补充清晰具体的标题与核心正文要点后再发布。'
    );
  }
  if (/!{3,}|！{3,}|\?{3,}/.test(fullText)) {
    pushIssue(
      'grammar',
      'medium',
      fullText.match(/!{3,}|！{3,}|\?{3,}/)?.[0] || '!!!',
      '出现连续多个感叹号或问号，在欧美、日本与高端品牌语境下显得浮躁廉价。',
      '删减为单个标点或改用句号，保持克制专业的商业工具质感。'
    );
  }
  if (/\s{3,}/.test(body.replace(/\n/g, ' '))) {
    pushIssue(
      'grammar',
      'low',
      '正文存在多余连续空格',
      '多处连续空格可能影响粘贴到社媒后的排版观感。',
      '清理多余空格，保持段间空行规范统一。'
    );
  }

  // 2. Translationese check (using our replacement dictionary)
  for (const rule of BUILTIN_REPLACEMENTS.filter((r) => r.category === 'chinglish')) {
    const regex = new RegExp(rule.badExpression.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const hit = fullText.match(regex);
    if (hit) {
      pushIssue(
        'translationese',
        'high',
        hit[0],
        `检测到明显翻译腔或中式英语表达：${rule.zhNote}`,
        `建议替换为地道表达：「${rule.betterExpression}」`
      );
    }
  }
  if (language.startsWith('zh-') && /给我们一个机会|在当今快节奏的时代|众所周知|不仅如此，而且它还/.test(fullText)) {
    pushIssue(
      'translationese',
      'medium',
      fullText.match(/给我们一个机会|在当今快节奏的时代|众所周知|不仅如此，而且它还/)?.[0] || '',
      '中文表述带有明显作文套话或翻译腔，拉远与读者的距离。',
      '改为直接切入具体生活场景的大白话句式。'
    );
  }

  // 3. Repetition check
  const words = fullText
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4);
  const freq = new Map<string, number>();
  for (const w of words) {
    freq.set(w, (freq.get(w) || 0) + 1);
  }
  const stopWords = new Set(['with', 'that', 'this', 'your', 'from', 'have', 'more', 'for', 'into', 'about', 'what', 'when', 'will', 'just', 'make', 'their', 'every', 'there', 'which', 'ohne', 'oder', 'nicht', 'eine', 'einen', 'pour', 'dans', 'avec', 'plus', 'votre']);
  const repeatedWords = Array.from(freq.entries())
    .filter(([w, c]) => c >= 5 && !stopWords.has(w))
    .slice(0, 2);
  for (const [word, count] of repeatedWords) {
    pushIssue(
      'repetition',
      'low',
      `${word}（出现 ${count} 次）`,
      `词汇「${word}」在单篇文案中重复频次偏高，容易造成阅读单调。`,
      '尝试用同义场景词或更具体的细节动词做局部替换。'
    );
  }

  const lines = body
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 10);
  const uniqueLines = new Set(lines);
  if (lines.length - uniqueLines.size >= 1) {
    pushIssue(
      'repetition',
      'medium',
      '检测到完全相同的重复段落',
      '正文内有内容完全一致的重复句子或段落。',
      '删除重复行，确保每段只承载一个清晰信息点。'
    );
  }

  // 4. Unnatural marketing hype & AI tells
  for (const h of HYPE_AI_TELL_PATTERNS) {
    const hit = fullText.match(h.pattern);
    if (hit) {
      pushIssue('marketing_hype', 'medium', hit[0], h.reasonZh, h.suggestionZh);
    }
  }

  // 5. Unverified promotional claims
  for (const c of UNVERIFIED_CLAIM_PATTERNS) {
    const hit = fullText.match(c.pattern);
    if (hit) {
      pushIssue('unverified_claim', 'high', hit[0], c.reasonZh, c.suggestionZh);
    }
  }

  // 6. CTA clarity
  if (!cta.trim() || cta.trim().length < 6) {
    pushIssue(
      'cta_clarity',
      'medium',
      '（缺少明确 CTA）',
      '结尾缺少清晰的下一步行动引导，容易导致读者看完直接划走。',
      '补充一条低压力、符合当前平台习惯的互动、收藏或规格咨询引导。'
    );
  } else if (/buy now!!|立刻下单否则后悔|赶紧抢购/i.test(cta)) {
    pushIssue(
      'cta_clarity',
      'medium',
      cta,
      'CTA 催单压迫感过强，对高客单品类及欧洲/日本市场转化反而负面。',
      '调整为「先收藏对比」「查看规格详情」或「评论区留言你的需求场景」。'
    );
  }

  // 7. Platform format fit
  if (platformId === 'xiaohongshu') {
    if (title.trim().length > 22) {
      pushIssue(
        'platform_fit',
        'medium',
        title,
        `小红书标题当前为 ${title.trim().length} 字，超出平台 20 字截断安全线。`,
        '精简到 20 字以内，将核心搜索词和痛点前置。'
      );
    }
    if (!body.includes('\n')) {
      pushIssue(
        'platform_fit',
        'medium',
        '正文未分段',
        '小红书移动端极忌密密麻麻文字墙，未分段会显著拉低完读与收藏率。',
        '按每 2-4 行空一行拆段，并用克制要点符号对齐核心亮点。'
      );
    }
  }
  if (platformId === 'x') {
    if (hashtags.length > 3) {
      pushIssue(
        'platform_fit',
        'medium',
        hashtags.join(' '),
        `X (Twitter) 携带了 ${hashtags.length} 个标签，超过 2-3 个容易显得像自动营销号。`,
        '精简至 1-2 个最精准的行业或场景标签（甚至 0 标签更自然）。'
      );
    }
  }
  if (platformId === 'youtube' && body.trim().length < 80) {
    pushIssue(
      'platform_fit',
      'low',
      '描述栏信息偏短',
      'YouTube 描述栏过短不利于搜索索引（SEO）与观众快速了解视频重点。',
      '补充核心摘要、建议章节时间戳与相关关键词。'
    );
  }
  if (platformId === 'douyin' && title.trim().length > 35) {
    pushIssue(
      'platform_fit',
      'low',
      title,
      '抖音标题偏长，移动端易被折叠截断。',
      '压缩至 20-30 字以内，确保前 12 字就能看见核心痛点或利益点。'
    );
  }

  // 8. Language convention alignment
  if (language.startsWith('de') && !/[äöüß]|und|für|mit|oder|die|der|das|Sie|ihr/i.test(fullText)) {
    pushIssue(
      'language_convention',
      'high',
      fullText.slice(0, 48),
      '已指定德语输出，但正文未检测到明显德语语言特征。',
      '请核对是否误填英文/中文草稿，或使用德语本地模板 / AI 引擎重新生成。'
    );
  }
  if (language.startsWith('ja') && !/[\u3040-\u30ff]/.test(fullText)) {
    pushIssue(
      'language_convention',
      'high',
      fullText.slice(0, 48),
      '已指定日语输出，但正文未检测到日文假名字符。',
      '请重新以日语生成，并确认通篇采用自然敬体（です・ます体）。'
    );
  }
  if (language.startsWith('en-') && /[\u4e00-\u9fff]{4,}/.test(body)) {
    pushIssue(
      'language_convention',
      'medium',
      body.match(/[\u4e00-\u9fff]{4,}/)?.[0] || '',
      '英文目标文案正文中混入了较长中文片段，直接发往海外平台会影响专业度。',
      '请手动润色该中文片段，或配置 AI API 进行全外语深度改写。'
    );
  }
  if (language === 'en-GB' && /\b(color|customize|aluminum|center)\b/i.test(fullText)) {
    pushIssue(
      'language_convention',
      'low',
      fullText.match(/\b(color|customize|aluminum|center)\b/i)?.[0] || '',
      '面向英国（英式英语）市场出现了美式拼写。',
      '建议统一改为英式拼写（colour / customise / aluminium / centre）增强本地专业度。'
    );
  }

  // Calculate honest rule-based score
  let score = 100;
  for (const issue of issues) {
    score -= issue.severity === 'high' ? 18 : issue.severity === 'medium' ? 10 : 5;
  }
  score = Math.max(20, Math.min(100, score));

  const failedDims = new Set(issues.map((i) => i.dimension));
  const passedDimensions = (Object.keys(DIMENSION_LABELS) as QualityIssue['dimension'][])
    .filter((d) => !failedDims.has(d))
    .map((d) => DIMENSION_LABELS[d]);

  const summaryZh =
    issues.length === 0
      ? '全部 8 项本地规则检查均未发现明显问题，结构清晰且表达克制，可直接复制或按品牌口吻微调发布。'
      : `共发现 ${issues.length} 条可优化项（高优先级 ${issues.filter((i) => i.severity === 'high').length} 条），建议优先处理红/橙色提示后再正式发布。`;

  return {
    score,
    summaryZh,
    passedDimensions,
    issues,
    disclaimerZh:
      '说明：本地质量检查基于明确规则库（翻译腔、极限词、平台格式与语言特征）提供快速初筛建议，不能宣称具备完整的法律合规审查或母语法律顾问能力；重要商业投放请结合当地法规人工复核。'
  };
}

export function compareTwoCopies(left: CopyResultItem, right: CopyResultItem): CopyComparisonReport {
  const leftLabel = `${left.country} · ${left.platform}（${left.languageLabel}）`;
  const rightLabel = `${right.country} · ${right.platform}（${right.languageLabel}）`;

  const titleDiffZh =
    left.title === right.title
      ? '两份文案标题一致，若面向不同市场或平台，建议进一步区分开场角度。'
      : `左侧（${left.country}/${left.platform}）标题更偏「${left.title.slice(0, 38)}${left.title.length > 38 ? '…' : ''}」；右侧（${right.country}/${right.platform}）标题切换为「${right.title.slice(0, 38)}${right.title.length > 38 ? '…' : ''}」，对应不同平台的点击与停留心理。`;

  const logicDiffZh = `左侧按 ${left.platform}「${left.content_type}」结构展开（${left.localization_breakdown.hookWhy}）；右侧按 ${right.platform}「${right.content_type}」节奏组织（${right.localization_breakdown.hookWhy}）。`;

  const audienceDiffZh =
    left.marketId === right.marketId
      ? `两份文案面向同一国家市场（${left.country}），但在不同平台触达的阅读心智不同：${left.platform} vs ${right.platform}。`
      : `左侧面向「${left.country}」受众（${left.localization_breakdown.toneWhy}）；右侧面向「${right.country}」受众（${right.localization_breakdown.toneWhy}）。`;

  const sellingPointDiffZh = `左侧优先强调：${left.localization_breakdown.sellingPointWhy}\n右侧优先强调：${right.localization_breakdown.sellingPointWhy}`;

  const ctaDiffZh = `左侧 CTA 为「${left.cta}」；右侧 CTA 调整为「${right.cta}」，分别顺应 ${left.country}/${left.platform} 与 ${right.country}/${right.platform} 的互动习惯。`;

  return {
    leftLabel,
    rightLabel,
    titleDiffZh,
    logicDiffZh,
    audienceDiffZh,
    sellingPointDiffZh,
    ctaDiffZh,
    metrics: {
      leftLength: left.body.length,
      rightLength: right.body.length,
      leftHashtagCount: left.hashtags.length,
      rightHashtagCount: right.hashtags.length,
      sameLanguage: left.language === right.language,
      samePlatform: left.platformId === right.platformId,
      sameMarket: left.marketId === right.marketId
    }
  };
}
