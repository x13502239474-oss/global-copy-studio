import { BUILTIN_GLOSSARY, BUILTIN_INDUSTRIES } from '../../data';
import type { GlossaryTerm, WorkbenchInput } from '../../types';

export type SellingPointTag =
  | 'custom_sizing'
  | 'material_variety'
  | 'aesthetic_design'
  | 'sound_insulation'
  | 'thermal_energy'
  | 'home_comfort'
  | 'hydrating_lightweight'
  | 'quick_absorb'
  | 'sensitive_seasonal'
  | 'workflow_efficiency'
  | 'local_first_privacy'
  | 'cross_cultural'
  | 'cost_value'
  | 'durability_hardware'
  | 'space_storage'
  | 'authentic_opinion'
  | 'promo_trial'
  | 'b2b_delivery'
  | 'portable_convenient';

export interface SourceAnalysis {
  rawText: string;
  detectedSourceLang: 'zh' | 'en' | 'ja' | 'de' | 'other';
  resolvedIndustryId: string;
  industryNameZh: string;
  productLabelZh: string;
  productLabelByLang: Record<string, string>;
  brandName: string;
  sellingPoints: SellingPointTag[];
  matchedGlossary: GlossaryTerm[];
  extractedSpecs: string[];
  keyClauses: string[];
  unmatchedCustomClauses: string[];
  hasRichConceptCoverage: boolean;
}

interface ConceptRule {
  tag: SellingPointTag;
  patterns: RegExp[];
  zhSummary: string;
}

const CONCEPT_RULES: ConceptRule[] = [
  {
    tag: 'custom_sizing',
    patterns: [/定制|尺寸|非标|量尺|丈量|客製|订造|custom|sizing|made[- ]to[- ]measure|maßanfertigung|オーダー|맞춤/i],
    zhSummary: '支持按实际空间与需求灵活定制尺寸规格'
  },
  {
    tag: 'material_variety',
    patterns: [/材质|多种|选材|断桥铝|铝材|型材|面料|配料|material|finish|aluminum|aluminium|profile|素材|소재/i],
    zhSummary: '提供多种材质与工艺搭配选择'
  },
  {
    tag: 'aesthetic_design',
    patterns: [/美观|颜值|设计|极简|窄边|质感|高级|通透|线条|aesthetic|design|curb appeal|slim|minimal|デザイン|디자인/i],
    zhSummary: '兼顾简洁耐看的外观质感与视觉比例'
  },
  {
    tag: 'sound_insulation',
    patterns: [/隔音|静音|降噪|安静|临街|噪音|sound|acoustic|quiet|noise|schallschutz|防音|静けさ|방음|소음/i],
    zhSummary: '注重隔音降噪体验，帮助营造安静环境'
  },
  {
    tag: 'thermal_energy',
    patterns: [/节能|隔热|保温|冷气|空调|西晒|省电|温差|thermal|energy|insulat|heat|warm|wärmedämmung|energieeffizienz|断熱|省エネ|단열/i],
    zhSummary: '关注隔热保温与日常舒适节能表现'
  },
  {
    tag: 'home_comfort',
    patterns: [/舒适|居住|家庭|居家|卧室|客厅|房子|家里|装修|翻新|门窗|全屋|home|living|comfort|family|wohnen|住まい|暮らし|주거/i],
    zhSummary: '提升家庭日常居住舒适感与生活品质'
  },
  {
    tag: 'hydrating_lightweight',
    patterns: [/保湿|补水|水感|清爽|精华|护肤|肌肤|不黏腻|轻薄|hydrat|serum|watery|lightweight|skincare|うるおい|みずみずしい|수분|촉촉/i],
    zhSummary: '清爽水感不黏腻的日常保湿肤感'
  },
  {
    tag: 'quick_absorb',
    patterns: [/吸收|快|不搓泥|叠涂|妆前|absorb|non-sticky|pilling|makeup|なじむ|스며드는/i],
    zhSummary: '吸收轻快、叠涂或后续使用顺手无负担'
  },
  {
    tag: 'sensitive_seasonal',
    patterns: [/换季|维稳|熬夜|干燥|温和|舒缓|修护|seasonal|gentle|dry|stressed|barrier|季節|穏やか|환절기|순한/i],
    zhSummary: '适合换季干燥或疲惫状态下的温和维稳护理'
  },
  {
    tag: 'workflow_efficiency',
    patterns: [/工作台|工作流|效率|改稿|批量|一键|自动化|工具|软件|saas|workflow|productivity|rewrite|tool|software|ワークフロー|워크플로우/i],
    zhSummary: '减少重复手工操作，把多平台内容流程结构化'
  },
  {
    tag: 'local_first_privacy',
    patterns: [/本地优先|离线|隐私|不上传|免注册|local[- ]first|offline|privacy|datenschutz|pwa|ローカル/i],
    zhSummary: '本地优先、离线可用且重视数据自主可控'
  },
  {
    tag: 'cross_cultural',
    patterns: [/跨文化|多语言|多平台|出海|跨境|海外|全球|文化习惯|本地化|cross[- ]border|cross[- ]cultural|localiz|multilingual|global|海外向け|해외/i],
    zhSummary: '按不同国家和平台文化习惯重构原生表达而非机械直译'
  },
  {
    tag: 'cost_value',
    patterns: [/性价比|实惠|低成本|预算|划算|实用|value|affordable|budget|cost|preis-leistung|納得感|실속/i],
    zhSummary: '注重实用价值与合理成本平衡'
  },
  {
    tag: 'durability_hardware',
    patterns: [/耐用|五金|密封|气密|水密|品质|工艺|细节|稳固|durable|hardware|seal|quality|craft|langlebig|verarbeitung|丁寧|내구성/i],
    zhSummary: '注重结构细节、可靠配件与长期耐用表现'
  },
  {
    tag: 'space_storage',
    patterns: [/收纳|空间|全屋定制|衣柜|橱柜|户型|动线|storage|space|cabinet|closet|layout|収納|수납/i],
    zhSummary: '优化空间动线与整洁高效的日常收纳'
  },
  {
    tag: 'authentic_opinion',
    patterns: [/观点|我觉得|其实|复盘|经验|误区|避坑|转化差|互动率|opinion|mistake|lesson|insight|context|視点|관점/i],
    zhSummary: '以一线真实观察打破常见误区并给出可执行建议'
  },
  {
    tag: 'promo_trial',
    patterns: [/上新|礼遇|套装|体验装|促销|活动|先试|bundle|starter|trial|promo|launch|offer|トライアル|세트/i],
    zhSummary: '提供低门槛试用或组合体验，方便先感受再决定'
  },
  {
    tag: 'b2b_delivery',
    patterns: [/外贸|采购|工程|经销商|工厂|询盘|交付|透明|安装|b2b|project|factory|quote|spec|lead time|lieferung|見積|견적/i],
    zhSummary: '提供清晰规格沟通、稳定交付与专业项目协作'
  },
  {
    tag: 'portable_convenient',
    patterns: [/便携|出差|随身|通勤|即插即用|轻巧|两分钟|portable|travel|compact|commute|plug[- ]and[- ]play|持ち運び|휴대/i],
    zhSummary: '便携省心，轻松融入通勤、差旅或碎片化日常场景'
  }
];

const INDUSTRY_HINTS: Record<string, RegExp[]> = {
  windows_doors: [/门窗|封窗|断桥铝|玻璃|推拉门|平开窗|窗框|window|door|glazing|fenster|窓|창호/i],
  whole_house_custom: [/全屋定制|衣柜|橱柜|收纳|餐边柜|护墙板|cabinet|wardrobe|closet/i],
  home_building: [/建材|瓷砖|地板|卫浴|照明|装修|翻新|building material|tile|flooring|renovation/i],
  beauty_skincare: [/精华|保湿|护肤|美妆|面霜|防晒|肤感|素颜|serum|skincare|makeup|hydrat/i],
  fashion_apparel: [/穿搭|女装|男装|外套|衬衫|面料|版型|衣橱|apparel|fashion|fabric|tailored/i],
  consumer_electronics: [/耳机|充电|桌搭|数码|3c|蓝牙|续航|外设|keyboard|charger|earbuds|gadget/i],
  food_beverage: [/茶饮|咖啡|零食|配料|冲泡|口感|食品|饮料|coffee|tea|snack|flavor/i],
  education_training: [/课程|学习|训练营|教学|练习|技能|course|lesson|learning|training/i],
  software_ai: [/软件|ai|saas|工作台|工作流|文案|pwa|api|workflow|app|tool|copywriting/i],
  travel_lifestyle: [/旅行|民宿|露营|攻略|慢生活|行程|travel|hotel|lifestyle|trip/i],
  business_services: [/外贸|咨询|物流|财税|供应链|代理|企业服务|b2b|consulting|logistics|supply chain/i],
  personal_brand: [/自媒体|个人品牌|ip|涨粉|博主|创始人|观点|creator|personal brand|founder/i],
  cross_border_ecom: [/跨境电商|独立站|亚马逊|出海|选品|tiktok shop|cross[- ]border|ecommerce|dtc/i]
};

const PRODUCT_LABELS_BY_INDUSTRY: Record<string, { zh: string; langs: Record<string, string> }> = {
  windows_doors: {
    zh: '高品质定制门窗',
    langs: {
      'en-US': 'custom windows and doors',
      'en-GB': 'bespoke windows and doors',
      'en-CA': 'custom windows and doors',
      'en-SG': 'custom-sized windows and doors',
      'en-AU': 'custom-fitted windows and doors',
      'de-DE': 'maßgefertigte Fenster- und Türsysteme',
      'fr-FR': 'fenêtres et portes sur mesure',
      'es-ES': 'ventanas y puertas a medida',
      'it-IT': 'finestre e porte su misura',
      'ja-JP': 'オーダーメイド窓・ドア',
      'ko-KR': '맞춤형 시스템 창호·도어',
      'zh-CN': '高品质定制门窗',
      'zh-HK': '訂造隔音節能門窗',
      'zh-TW': '客製化隔音節能門窗',
      'ms-MY': 'tingkap dan pintu tempahan khas',
      'th-TH': 'ประตูและหน้าต่างสั่งทำตามขนาด',
      'id-ID': 'jendela dan pintu custom',
      'vi-VN': 'cửa và cửa sổ đặt làm theo kích thước',
      'ar-AE': 'النوافذ والأبواب المصممة حسب المقاس',
      'pt-BR': 'portas e janelas sob medida'
    }
  },
  whole_house_custom: {
    zh: '现代全屋定制方案',
    langs: {
      'en-US': 'custom whole-home cabinetry',
      'en-GB': 'bespoke fitted cabinetry',
      'de-DE': 'maßgefertigte Einbaumöbel',
      'fr-FR': 'aménagements intérieurs sur mesure',
      'ja-JP': 'オーダーメイド収納・造作家具',
      'ko-KR': '맞춤형 전체 인테리어 수납',
      'zh-CN': '全屋定制方案',
      'zh-HK': '全屋訂造傢俬方案',
      'zh-TW': '全屋客製系統櫃方案'
    }
  },
  home_building: {
    zh: '家居建材方案',
    langs: {
      'en-US': 'architectural home materials',
      'en-GB': 'interior building materials',
      'de-DE': 'langlebige Baumaterialien für den Wohnbereich',
      'fr-FR': 'matériaux d\'aménagement soignés',
      'ja-JP': '住まいづくり向けの厳選建材',
      'ko-KR': '실용적인 주거 인테리어 자재',
      'zh-CN': '家居建材方案',
      'zh-HK': '優質家居建材方案',
      'zh-TW': '質感居家建材方案'
    }
  },
  beauty_skincare: {
    zh: '清爽保湿护肤方案',
    langs: {
      'en-US': 'lightweight hydrating skincare',
      'en-GB': 'gentle everyday hydrating skincare',
      'de-DE': 'leichte tägliche Feuchtigkeitspflege',
      'fr-FR': 'soin hydratant frais au quotidien',
      'ja-JP': 'みずみずしい毎日使いの保湿ケア',
      'ko-KR': '산뜻한 데일리 수분 케어',
      'zh-CN': '清爽保湿护肤方案',
      'zh-HK': '清爽保濕護膚方案',
      'zh-TW': '清爽保濕保養方案',
      'th-TH': 'สกินแคร์เนื้อบางเบาเติมความชุ่มชื้น',
      'id-ID': 'perawatan kulit ringan untuk hidrasi harian'
    }
  },
  fashion_apparel: {
    zh: '质感实穿服饰',
    langs: {
      'en-US': 'versatile tailored everyday wear',
      'en-GB': 'understated everyday wardrobe essentials',
      'de-DE': 'zeitlose, formstabile Alltagsmode',
      'fr-FR': 'pièces intemporelles aux coupes soignées',
      'ja-JP': '毎日心地よく着回せる定番ウェア',
      'ko-KR': '데일리로 오래 입는 깔끔한 패션 아이템',
      'zh-CN': '质感实穿服饰',
      'zh-TW': '百搭質感實穿服飾'
    }
  },
  consumer_electronics: {
    zh: '高效实用数码装备',
    langs: {
      'en-US': 'streamlined everyday tech gear',
      'de-DE': 'durchdachtes Technik-Zubehör für den Alltag',
      'ja-JP': '毎日すっきり使える実用デジタルギア',
      'ko-KR': '일상을 가볍게 만드는 실용 테크 기어',
      'zh-CN': '高效实用数码装备',
      'zh-TW': '俐落實用的 3C 裝備'
    }
  },
  food_beverage: {
    zh: '自然风味轻负担饮品美食',
    langs: {
      'en-US': 'clean-ingredient everyday flavors',
      'de-DE': 'ausgewogener Genuss mit klaren Zutaten',
      'fr-FR': 'saveurs authentiques au quotidien',
      'ja-JP': '素材の風味を活かした毎日のひと品',
      'ko-KR': '깔끔한 원료의 데일리 푸드·음료',
      'zh-CN': '自然风味饮食好物',
      'zh-TW': '單純風味日常飲食'
    }
  },
  education_training: {
    zh: '实操型学习方案',
    langs: {
      'en-US': 'hands-on practical learning program',
      'de-DE': 'praxisorientiertes Lernkonzept',
      'ja-JP': '実務に活きるステップ学習プログラム',
      'ko-KR': '실전 적용 중심 학습 프로그램',
      'zh-CN': '实操型学习方案',
      'zh-TW': '實作導向學習方案'
    }
  },
  software_ai: {
    zh: '本地优先跨文化文案工作台',
    langs: {
      'en-US': 'local-first cross-cultural copy workbench',
      'en-GB': 'local-first multilingual copywriting workbench',
      'de-DE': 'Local-First-Workflow für internationale Inhalte',
      'fr-FR': 'atelier éditorial local-first multi-marchés',
      'ja-JP': 'ローカル優先の多言語コンテンツ設計ワークベンチ',
      'ko-KR': '로컬 우선 글로벌 콘텐츠 워크벤치',
      'zh-CN': '跨文化多平台文案工作台',
      'zh-HK': '本地優先跨市場文案工作台',
      'zh-TW': '本地優先跨文化文案工作台'
    }
  },
  travel_lifestyle: {
    zh: '松弛感旅行与生活体验',
    langs: {
      'en-US': 'unhurried travel and lifestyle experience',
      'de-DE': 'entschleunigtes Reise- und Alltagserlebnis',
      'fr-FR': 'expérience de voyage et d\'art de vivre',
      'ja-JP': '心地よいペースで楽しむ旅と暮らし',
      'ko-KR': '여유로운 라이프스타일·여행 경험',
      'zh-CN': '松弛感旅行与生活体验',
      'zh-TW': '慢節奏質感生活體驗'
    }
  },
  business_services: {
    zh: '透明专业的商业协作服务',
    langs: {
      'en-US': 'transparent cross-border business services',
      'de-DE': 'verlässliche und transparente Unternehmensberatung',
      'ja-JP': '明確な進行体制のビジネス支援サービス',
      'ko-KR': '투명하고 체계적인 비즈니스 지원 서비스',
      'zh-CN': '透明专业的商业服务',
      'zh-TW': '透明可靠的商業協作服務'
    }
  },
  personal_brand: {
    zh: '跨文化内容与实战观察',
    langs: {
      'en-US': 'practical cross-border content insights',
      'de-DE': 'praxisnahe Einblicke für internationale Kommunikation',
      'ja-JP': '実践に基づく海外発信の考え方',
      'ko-KR': '실무 경험 기반의 콘텐츠 인사이트',
      'zh-CN': '跨文化内容实战观点',
      'zh-TW': '跨市場內容實戰觀點'
    }
  },
  cross_border_ecom: {
    zh: '跨境实用升级好物',
    langs: {
      'en-US': 'practical everyday product upgrade',
      'de-DE': 'durchdachte Alltagslösung mit klarem Nutzen',
      'ja-JP': '日々の暮らしを心地よく整える実用アイテム',
      'ko-KR': '일상의 불편을 줄여주는 실용 아이템',
      'zh-CN': '跨境实用好物',
      'zh-TW': '高實用度質感好物'
    }
  },
  other: {
    zh: '实用定制产品方案',
    langs: {
      'en-US': 'practical tailored solution',
      'de-DE': 'durchdachte, praxisnahe Lösung',
      'fr-FR': 'solution pratique et soignée',
      'ja-JP': '暮らしや業務に寄り添う実用的なご提案',
      'ko-KR': '실용적인 맞춤 솔루션',
      'zh-CN': '实用产品方案',
      'zh-TW': '實用客製方案'
    }
  }
};

export function detectSourceLanguage(text: string): SourceAnalysis['detectedSourceLang'] {
  if (/[\u3040-\u30ff]/.test(text)) return 'ja';
  if (/[\u4e00-\u9fff]/.test(text)) return 'zh';
  if (/[äöüßÄÖÜ]|\b(und|für|mit|oder|Fenster|Qualität)\b/i.test(text)) return 'de';
  if (/[a-zA-Z]{3,}/.test(text)) return 'en';
  return 'other';
}

export function inferIndustryId(text: string, explicitIndustryId: string): string {
  if (explicitIndustryId && explicitIndustryId !== 'other') {
    return explicitIndustryId;
  }
  let bestId = explicitIndustryId || 'other';
  let bestScore = 0;
  for (const [indId, patterns] of Object.entries(INDUSTRY_HINTS)) {
    let score = 0;
    for (const p of patterns) {
      if (p.test(text)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = indId;
    }
  }
  return bestId;
}

export function analyzeSourceContent(
  input: Pick<WorkbenchInput, 'sourceContent' | 'industryId' | 'brandOrProductName' | 'factAnchors'>,
  customGlossary: GlossaryTerm[] = []
): SourceAnalysis {
  const combinedText = [
    input.sourceContent,
    input.factAnchors?.coreSpecs || '',
    input.factAnchors?.targetScenes || '',
    input.factAnchors?.brandPositioning || ''
  ]
    .filter(Boolean)
    .join(' ');

  const detectedSourceLang = detectSourceLanguage(input.sourceContent);
  const resolvedIndustryId = inferIndustryId(combinedText, input.industryId);
  const industryObj = BUILTIN_INDUSTRIES.find((i) => i.id === resolvedIndustryId);

  const sellingPoints: SellingPointTag[] = [];
  for (const rule of CONCEPT_RULES) {
    if (rule.patterns.some((p) => p.test(combinedText))) {
      sellingPoints.push(rule.tag);
    }
  }

  // Match industry glossary terms (builtin + custom)
  const allGlossary = [...customGlossary, ...BUILTIN_GLOSSARY];
  const lowerCombined = combinedText.toLowerCase();
  const matchedGlossary = allGlossary.filter((term) => {
    const zhHit = term.zh.length >= 2 && combinedText.includes(term.zh);
    const enHit = term.en.length >= 3 && lowerCombined.includes(term.en.toLowerCase());
    const altHit = Object.values(term.otherLanguages).some(
      (v) => v.length >= 2 && lowerCombined.includes(v.toLowerCase())
    );
    return zhHit || enHit || altHit;
  });

  // Sort glossary prioritizing same industry
  matchedGlossary.sort((a, b) => {
    const aSame = a.industryId === resolvedIndustryId ? 1 : 0;
    const bSame = b.industryId === resolvedIndustryId ? 1 : 0;
    return bSame - aSame;
  });

  // Extract explicit numbers / specs from source so we preserve real facts without fabricating
  const specMatches = combinedText.match(/\d+(?:\.\d+)?\s*(?:mm|cm|m|ml|g|kg|dB|W|mAh|小时|分钟|秒|年|天|层|腔|步|组|种|%|℃)?/gi) || [];
  const extractedSpecs = Array.from(new Set(specMatches.map((s) => s.trim()).filter((s) => s.length >= 2))).slice(0, 6);

  // Split source into meaningful clauses
  const keyClauses = input.sourceContent
    .split(/[。！？!?\n；;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);

  // Detect unmatched custom Chinese clauses (for honest offline boundary disclosure!)
  const unmatchedCustomClauses: string[] = [];
  if (detectedSourceLang === 'zh') {
    for (const clause of keyClauses) {
      const hitConcept = CONCEPT_RULES.some((r) => r.patterns.some((p) => p.test(clause)));
      const hitTerm = matchedGlossary.some((t) => clause.includes(t.zh));
      if (!hitConcept && !hitTerm && clause.length >= 6) {
        unmatchedCustomClauses.push(clause);
      }
    }
  }

  const labelPack = PRODUCT_LABELS_BY_INDUSTRY[resolvedIndustryId] || PRODUCT_LABELS_BY_INDUSTRY.other;
  const brandName = input.brandOrProductName.trim();

  const productLabelByLang: Record<string, string> = {};
  for (const [k, v] of Object.entries(labelPack.langs)) {
    productLabelByLang[k] = brandName ? `${brandName} — ${v}` : v;
  }

  return {
    rawText: input.sourceContent.trim(),
    detectedSourceLang,
    resolvedIndustryId,
    industryNameZh: industryObj?.nameZh || '通用行业',
    productLabelZh: brandName ? `${brandName}（${labelPack.zh}）` : labelPack.zh,
    productLabelByLang,
    brandName,
    sellingPoints,
    matchedGlossary: matchedGlossary.slice(0, 12),
    extractedSpecs,
    keyClauses,
    unmatchedCustomClauses,
    hasRichConceptCoverage: sellingPoints.length >= 2 || matchedGlossary.length >= 2
  };
}

export function getProductNameForLanguage(analysis: SourceAnalysis, langCode: string): string {
  if (analysis.productLabelByLang[langCode]) {
    return analysis.productLabelByLang[langCode];
  }
  const baseLang = langCode.split('-')[0];
  const fallbackKey = Object.keys(analysis.productLabelByLang).find((k) => k.startsWith(`${baseLang}-`));
  if (fallbackKey) {
    return analysis.productLabelByLang[fallbackKey];
  }
  if (langCode.startsWith('zh-')) {
    return analysis.productLabelZh;
  }
  return analysis.productLabelByLang['en-US'] || (analysis.brandName || 'our tailored solution');
}

export function getGlossaryTermInLanguage(term: GlossaryTerm, langCode: string): string {
  if (langCode === 'zh-CN') return term.zh;
  if (langCode === 'zh-TW' || langCode === 'zh-HK') {
    return term.otherLanguages['zh-TW'] || term.zh;
  }
  if (langCode.startsWith('en-')) return term.en;
  if (term.otherLanguages[langCode]) return term.otherLanguages[langCode];
  const base = langCode.split('-')[0];
  const match = Object.keys(term.otherLanguages).find((k) => k.startsWith(`${base}-`));
  if (match) return term.otherLanguages[match];
  return term.en;
}
