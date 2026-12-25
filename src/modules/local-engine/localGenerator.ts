import {
  BUILTIN_CTAS,
  BUILTIN_HOOKS,
  BUILTIN_MARKETING_MODES
} from '../../data';
import type {
  CopyResultItem,
  CopyVariants,
  GlossaryTerm,
  LocalizationBreakdown,
  MarketConfig,
  PlatformConfig,
  PlatformExtras,
  WorkbenchInput
} from '../../types';
import { getLanguageLabel, resolveLanguageCode } from '../market-adaptation/marketService';
import { getPlatformContentTypeLabel } from '../platform-adaptation/platformService';
import {
  analyzeSourceContent,
  getGlossaryTermInLanguage,
  getProductNameForLanguage,
  type SellingPointTag,
  type SourceAnalysis
} from './analyzer';

interface LocalizedBenefitPack {
  problemHook: string;
  professionalOpening: string;
  naturalOpening: string;
  creativeOpening: string;
  valuePoints: string[];
  valuePointsZh: string[];
  closingLine: string;
  commentPrompt: string;
  subscribePrompt: string;
  sharePrompt: string;
  seoKeywords: string[];
  hashtags: string[];
  marketFocusZh: string;
  toneSummaryZh: string;
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickBySeed<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

function selectHookFromLibrary(
  lang: string,
  marketId: string,
  platformId: string,
  industryId: string,
  seed: number
): string | null {
  const baseLang = lang.split('-')[0];
  const exact = BUILTIN_HOOKS.filter(
    (h) =>
      (h.language === lang || h.language.startsWith(`${baseLang}-`)) &&
      h.marketIds.includes(marketId) &&
      h.industryIds.includes(industryId)
  );
  if (exact.length > 0) {
    const platMatch = exact.filter((h) => h.platformIds.includes(platformId));
    return pickBySeed(platMatch.length > 0 ? platMatch : exact, seed).text;
  }
  const byLangInd = BUILTIN_HOOKS.filter(
    (h) =>
      (h.language === lang || h.language.startsWith(`${baseLang}-`)) &&
      h.industryIds.includes(industryId)
  );
  if (byLangInd.length > 0) return pickBySeed(byLangInd, seed).text;
  return null;
}

function selectCtaFromLibrary(
  lang: string,
  marketId: string,
  platformId: string,
  goal: string,
  seed: number
): string {
  const baseLang = lang.split('-')[0];
  const sameLang = BUILTIN_CTAS.filter(
    (c) => c.language === lang || c.language.startsWith(`${baseLang}-`)
  );
  const marketMatched = sameLang.filter((c) => c.marketIds.includes(marketId));
  const pool1 = marketMatched.length > 0 ? marketMatched : sameLang;
  const platMatched = pool1.filter((c) => c.platformIds.includes(platformId));
  const pool2 = platMatched.length > 0 ? platMatched : pool1;
  const goalMatched = pool2.filter((c) => c.goal === goal);
  const finalPool = goalMatched.length > 0 ? goalMatched : pool2;

  if (finalPool.length > 0) {
    return pickBySeed(finalPool, seed).text;
  }
  if (lang.startsWith('zh-')) {
    return '先把这条内容收藏起来，对比选型或做方案时拿出来对照更省心。';
  }
  return 'Save this breakdown for later reference, or share your questions in the comments.';
}

const SELLING_POINT_MULTILINGUAL: Record<
  SellingPointTag,
  { zh: string; en: string; de: string; ja: string; fr: string; ko: string; es: string; it: string; zhTW: string; zhHK: string; th: string; id: string; vi: string; ms: string; pt: string; ar: string }
> = {
  sound_insulation: {
    zh: '有效减轻室外街区噪音干扰，营造更安静的室内日常空间',
    en: 'engineered to reduce street noise for noticeably quieter rooms',
    de: 'auf spürbaren Schallschutz und ruhiges Wohnen im Alltag ausgelegt',
    ja: '外の生活音をやわらげ、穏やかに過ごせる室内空間をサポート',
    fr: 'conçu pour atténuer les nuisances sonores et préserver le calme intérieur',
    ko: '외부 소음 부담을 줄여 한층 조용하고 편안한 실내 환경 지원',
    es: 'diseñado para reducir el ruido exterior y ganar calma en casa',
    it: 'progettato per attenuare i rumori esterni e offrire maggiore quiete domestica',
    zhTW: '降低臨路與室外噪音干擾，讓居家休息更安靜放鬆',
    zhHK: '減低臨街噪音滋擾，令屋企日常起居更清靜',
    th: 'ช่วยลดเสียงรบกวนจากภายนอก เพื่อการพักผ่อนที่เงียบสงบขึ้นในทุกวัน',
    id: 'dirancang untuk meredam bising dari luar agar suasana rumah lebih tenang',
    vi: 'hỗ trợ giảm tiếng ồn từ mặt đường giúp không gian sống yên tĩnh hơn',
    ms: 'direka untuk mengurangkan bunyi bising luar demi ketenangan harian',
    pt: 'pensado para reduzir ruídos externos e trazer mais silêncio para casa',
    ar: 'مصمم لتقليل الضوضاء الخارجية ومنح المنزل هدوءاً يومياً مريحاً'
  },
  thermal_energy: {
    zh: '兼顾隔热保温与室内温度平稳，支持日常节能舒适体验',
    en: 'supports steady indoor thermal comfort and energy-conscious living',
    de: 'unterstützt verlässliche Wärmedämmung und durchdachte Energieeffizienz',
    ja: '季節を問わず室温を穏やかに保ち、省エネを意識した暮らしに貢献',
    fr: 'favorise un confort thermique équilibré été comme hiver',
    ko: '계절별 냉난방 손실을 줄여 쾌적한 실내 온도와 에너지 효율 지원',
    es: 'ayuda a mantener una temperatura estable y un mejor confort térmico todo el año',
    it: 'favorisce l\'equilibrio termico interno e un consumo energetico più consapevole',
    zhTW: '兼顧隔熱與保溫表現，讓室內溫度更平穩舒適',
    zhHK: '兼顧隔熱鎖冷表現，令冷氣空間更舒適節能',
    th: 'ช่วยลดความร้อนสะสมและรักษาความเย็นสบายภายในบ้านอย่างสมดุล',
    id: 'membantu menjaga suhu ruangan tetap sejuk dan nyaman sepanjang hari',
    vi: 'hỗ trợ cách nhiệt và giữ không gian mát mẻ, dễ chịu hơn mỗi ngày',
    ms: 'membantu mengekalkan keselesaan suhu dalaman dan penjimatan tenaga',
    pt: 'ajuda a manter o conforto térmico interno com uso mais eficiente de energia',
    ar: 'يدعم العزل الحراري ويساعد على إبقاء الأجواء الداخلية معتدلة ومريحة'
  },
  custom_sizing: {
    zh: '支持按实际空间与非标洞口灵活定制尺寸，贴合不同居住条件',
    en: 'custom-fitted sizing tailored cleanly to standard or renovation openings',
    de: 'präzise Maßanfertigung passend zu individuellen baulichen Gegebenheiten',
    ja: 'お住まいの間取りや開口サイズに合わせて丁寧にオーダー対応',
    fr: 'fabrication sur mesure adaptée avec justesse aux proportions de votre espace',
    ko: '주거 공간과 개구부 조건에 맞춘 정밀한 맞춤 사이즈 제작',
    es: 'fabricación a medida para adaptarse con precisión a cada espacio',
    it: 'realizzazione su misura pensata per integrarsi con precisione in ogni ambiente',
    zhTW: '依照實際空間丈量客製尺寸，老屋翻新或新居都能俐落貼合',
    zhHK: '按實際空間尺寸靈活訂造，非標準格局同樣貼合利落',
    th: 'สั่งทำได้พอดีตามขนาดพื้นที่จริง ทั้งบ้านใหม่และงานรีโนเวต',
    id: 'bisa dibuat custom sesuai ukuran bukaan rumah agar terpasang rapi',
    vi: 'đặt làm linh hoạt theo đúng kích thước thực tế của từng không gian',
    ms: 'pilihan saiz tempahan khas yang kemas mengikut susun atur ruang anda',
    pt: 'produção sob medida para encaixe limpo em reformas ou novos projetos',
    ar: 'تفصيل دقيق حسب المقاسات الفعلية ليناسب مختلف المساحات والمشاريع'
  },
  material_variety: {
    zh: '提供多种实用材质与表面配色，匹配不同气候、预算与审美风格',
    en: 'curated material and finish options matched to local climate and architectural style',
    de: 'abgestimmte Material- und Oberflächenauswahl für Langlebigkeit und Stil',
    ja: '住まいの雰囲気や気候条件に合わせて選べる多彩な素材ラインナップ',
    fr: 'choix soigné de matières et de finitions en harmonie avec votre intérieur',
    ko: '인테리어 스타일과 사용 환경에 맞춰 고를 수 있는 다양한 소재 옵션',
    es: 'variedad de materiales y acabados pensados para cada estilo y clima',
    it: 'ampia scelta di materiali e finiture curate per armonizzarsi con l\'architettura',
    zhTW: '提供多元材質與霧面色系搭配，呼應不同裝潢風格與預算',
    zhHK: '多種耐用材質與飾面配搭，切合不同家居風格同預算',
    th: 'มีวัสดุและโทนสีให้เลือกหลากหลาย ให้เข้ากับสไตล์บ้านและสภาพอากาศ',
    id: 'tersedia beragam pilihan bahan dan warna agar selaras dengan gaya hunian',
    vi: 'đa dạng chất liệu và hoàn thiện bề mặt phù hợp với nhiều phong cách nhà ở',
    ms: 'pelbagai pilihan bahan dan kemasan tahan lasak mengikut gaya kediaman',
    pt: 'variedade de materiais e acabamentos para combinar com cada ambiente',
    ar: 'خيارات متعددة من الخامات والتشطيبات المتناسقة مع الطراز المعماري'
  },
  aesthetic_design: {
    zh: '兼顾简洁耐看的外观线条与自然采光，颜值与实用并重',
    en: 'clean, modern sightlines that balance everyday practicality with visual polish',
    de: 'klare, zeitlose Linienführung, bei der Form und Funktion zusammenpassen',
    ja: '空間になじむすっきりとした意匠で、美しさと使いやすさを両立',
    fr: 'lignes épurées et lumière naturelle au service d\'une esthétique intemporelle',
    ko: '깔끔한 라인과 세련된 디테일로 미감과 실용성을 동시에 확보',
    es: 'líneas limpias y luminosidad natural sin renunciar a la funcionalidad',
    it: 'linee essenziali e proporzioni curate che valorizzano luce e armonia',
    zhTW: '俐落耐看的外觀比例與通透採光，讓美感與機能自然融合',
    zhHK: '簡潔俐落線條設計，兼顧採光通透同現代質感',
    th: 'ดีไซน์เรียบสะอาดตา เพิ่มความโปร่งโล่งและแสงธรรมชาติให้บ้าน',
    id: 'tampilan minimalis yang rapi agar rumah tetap terang dan enak dipandang',
    vi: 'đường nét gọn gàng, tối ưu ánh sáng tự nhiên và thẩm mỹ hiện đại',
    ms: 'rekaan kemas dan moden yang mengekalkan pencahayaan semula jadi',
    pt: 'linhas limpas e acabamento elegante que valorizam a luz natural',
    ar: 'خطوط معمارية أنيقة توازن بين جمال الواجهة ووفرة الإضاءة الطبيعية'
  },
  home_comfort: {
    zh: '围绕家庭日常起居体验打磨，让回家休息更从容舒适',
    en: 'built to make everyday living spaces noticeably calmer and more comfortable',
    de: 'für ein spürbar angenehmeres, ausgeglichenes Wohnklima Tag für Tag',
    ja: 'ご家族が毎日ほっとくつろげる、心地よい住まい環境づくり',
    fr: 'pensé pour rendre le quotidien à la maison plus doux et plus serein',
    ko: '가족 모두가 매일 머무는 집을 더욱 쾌적하고 안락하게 만드는 설계',
    es: 'pensado para disfrutar de un hogar más tranquilo y confortable cada día',
    it: 'studiato per migliorare concretamente il comfort abitativo di ogni giorno',
    zhTW: '回到日常居住的真實感受，讓全家人每天住得更自在安心',
    zhHK: '從日常居住細節出發，令屋企成為真正放鬆嘅舒適空間',
    th: 'ยกระดับความสบายในการอยู่อาศัยจริงของทุกคนในครอบครัว',
    id: 'mendukung kenyamanan ruang tinggal yang lebih adem dan tenang untuk keluarga',
    vi: 'nâng cao sự thoải mái thiết thực cho sinh hoạt hằng ngày của cả gia đình',
    ms: 'meningkatkan keselesaan kediaman harian untuk seluruh seisi keluarga',
    pt: 'feito para tornar a rotina em casa mais acolhedora e tranquila',
    ar: 'يعزز راحة المساحة المنزلية لبيئة معيشية هادئة ومريحة للعائلة'
  },
  hydrating_lightweight: {
    zh: '清爽水感质地，日常补水保湿不厚重不黏腻',
    en: 'weightless watery hydration that keeps skin soft without sticky buildup',
    de: 'leichte, wässrige Feuchtigkeitspflege ohne schweres oder klebriges Hautgefühl',
    ja: 'みずみずしく軽やかな使い心地で、べたつかずにうるおいをキープ',
    fr: 'texture fraîche et fluide pour une hydratation légère sans effet collant',
    ko: '끈적임 없이 산뜻하게 스며드는 가벼운 워터리 수분 케어',
    es: 'hidratación ligera de textura fresca que no deja sensación pegajosa',
    it: 'idratazione fresca e leggera, confortevole sulla pelle senza appesantire',
    zhTW: '輕盈水感質地，日常補水保濕依然清爽無負擔',
    zhHK: '水感輕盈質地，保濕同時保持清爽唔笠',
    th: 'เนื้อสัมผัสบางเบาแบบวอเทอรี่ เติมความชุ่มชื้นสบายผิวไม่เหนอะหนะ',
    id: 'tekstur ringan seperti air yang melembapkan tanpa terasa lengket',
    vi: 'kết cấu mỏng nhẹ thấm nhanh, cấp ẩm dịu nhẹ không gây bết dính',
    ms: 'tekstur ringan berasaskan air untuk kelembapan selesa tanpa melekit',
    pt: 'hidratação leve com toque fresco que não pesa nem deixa resíduos',
    ar: 'ترطيب يومي خفيف بقوام مائي مريح دون أي شعور بالثقل'
  },
  quick_absorb: {
    zh: '吸收轻快不搓泥，早晚护肤与后续防晒彩妆顺滑衔接',
    en: 'absorbs cleanly in seconds and layers smoothly under sunscreen or makeup',
    de: 'zieht rasch ein und lässt sich problemlos unter Tagespflege oder Make-up schichten',
    ja: '角質層まですっとなじみ、朝のメイク前にも使いやすい仕上がり',
    fr: 'pénètre rapidement et se glisse facilement sous la protection solaire ou le maquillage',
    ko: '빠르게 흡수되어 선크림이나 메이크업 전에도 밀림 없이 편안하게 밀착',
    es: 'se absorbe rápido y combina sin esfuerzo bajo el protector solar o el maquillaje',
    it: 'si assorbe velocemente ed è ideale anche prima del trucco quotidiano',
    zhTW: '拍開吸收迅速，後續疊擦防曬或底妝也不易起屑打架',
    zhHK: '快速吸收，妝前或疊塗防曬都依然貼服清爽',
    th: 'ซึมไวสบายผิว ใช้ต่อด้วยกันแดดหรือเมกอัปได้อย่างเรียบเนียน',
    id: 'cepat meresap sehingga nyaman dipakai sebelum sunscreen maupun makeup',
    vi: 'thẩm thấu nhanh, dễ kết hợp cùng kem chống nắng hoặc trang điểm buổi sáng',
    ms: 'mudah meresap pantas dan selesa dipakai sebelum pelindung matahari atau solekan',
    pt: 'absorve rápido e funciona muito bem antes do protetor solar ou da maquiagem',
    ar: 'سريع الامتصاص ومناسب للاستخدام الصباحي قبل واقي الشمس أو المكياج'
  },
  sensitive_seasonal: {
    zh: '适合换季干燥与忙碌熬夜后的日常温和维稳护理',
    en: 'gentle everyday comfort suited for seasonal dryness and tired skin',
    de: 'milde, alltagstaugliche Pflege bei trockener Luft und Jahreszeitenwechsel',
    ja: '季節の変わり目や乾燥しやすい時期にも、穏やかに肌を整える毎日ケア',
    fr: 'soin doux pensé pour accompagner la peau lors des changements de saison',
    ko: '환절기 건조함과 지친 피부 컨디션을 순하게 정돈해 주는 데일리 케어',
    es: 'cuidado suave pensado para la sequedad estacional y las jornadas largas',
    it: 'formula delicata ideale nei cambi di stagione e nei momenti di secchezza',
    zhTW: '適合換季乾燥與忙碌作息後的溫和保濕穩膚保養',
    zhHK: '適合轉季乾燥及捱夜後日常溫和保濕維穩',
    th: 'อ่อนโยนเหมาะกับการดูแลผิวช่วงเปลี่ยนฤดูหรือวันที่พักผ่อนน้อย',
    id: 'lembut untuk menemani rutinitas harian saat cuaca berubah atau kulit terasa kering',
    vi: 'dịu nhẹ, phù hợp chăm sóc hằng ngày khi giao mùa hoặc da thiếu ẩm',
    ms: 'lembut untuk penjagaan harian ketika cuaca berubah atau kulit kering',
    pt: 'cuidado gentil para manter o conforto da pele em mudanças de clima',
    ar: 'عناية يومية لطيفة تناسب جفاف تغير الفصول وتمنح البشرة راحة متوازنة'
  },
  workflow_efficiency: {
    zh: '将重复的多平台改稿流程结构化，大幅减少手工返工耗时',
    en: 'turns repetitive multi-channel rewriting into one clean, structured workflow',
    de: 'strukturiert wiederkehrende Content-Anpassungen in einem klaren Workflow',
    ja: '媒体ごとの書き直し作業を整理し、日々の編集・確認の負担を軽減',
    fr: 'transforme la réécriture répétitive en un flux éditorial clair et maîtrisé',
    ko: '반복적인 멀티채널 원고 수정을 체계적인 워크플로우로 단순화',
    es: 'convierte la reescritura repetitiva en un flujo claro y ordenado',
    it: 'trasforma la riscrittura ripetitiva in un flusso di lavoro ordinato ed efficiente',
    zhTW: '把繁瑣的跨平台改稿整理成清楚流程，大幅減少重複作業',
    zhHK: '將反覆跨平台改稿整理成高效流程，減少無謂返工',
    th: 'ช่วยจัดระเบียบขั้นตอนการปรับคอนเทนต์หลายแพลตฟอร์ม ลดงานแก้ซ้ำซ้อน',
    id: 'merapikan alur adaptasi konten lintas platform agar hemat waktu',
    vi: 'chuẩn hóa quy trình viết lại nội dung đa nền tảng, giảm thao tác lặp lại',
    ms: 'mempermudah aliran kerja penulisan semula merentas pelbagai platform',
    pt: 'organiza a adaptação de textos para vários canais sem retrabalho repetitivo',
    ar: 'ينظم إعادة صياغة المحتوى عبر المنصات في سير عمل واضح يقلل التكرار'
  },
  local_first_privacy: {
    zh: '本地优先架构，默认离线可用、数据保存在本地更安心可控',
    en: 'local-first and offline-ready by default, keeping your drafts under your control',
    de: 'Local-First-Ansatz: standardmäßig offline nutzbar, Ihre Daten bleiben lokal im Browser',
    ja: 'ローカル優先・オフライン対応設計で、大切な下書きや素材を手元で管理可能',
    fr: 'approche Local-First utilisable hors ligne pour garder la maîtrise de vos contenus',
    ko: '로컬 우선·오프라인 지원 구조로 데이터를 직접 안전하게 보관',
    es: 'enfoque local-first y listo para trabajar sin conexión con control de tus datos',
    it: 'architettura local-first utilizzabile offline per mantenere il controllo dei tuoi dati',
    zhTW: '本地優先且支援離線作業，草稿與素材留在自己的裝置更安心',
    zhHK: '本地優先兼支援離線操作，草稿同資料自主保留更安心',
    th: 'ทำงานแบบ Local-First ใช้งานออฟไลน์ได้และเก็บข้อมูลไว้ในเครื่องของคุณเอง',
    id: 'berbasis lokal dan siap dipakai offline sehingga data tetap dalam kendalimu',
    vi: 'ưu tiên lưu cục bộ, hỗ trợ dùng ngoại tuyến giúp chủ động kiểm soát dữ liệu',
    ms: 'utamakan simpanan tempatan dan sedia luar talian dengan kawalan penuh data',
    pt: 'funciona localmente e offline, mantendo seus rascunhos sob seu controle',
    ar: 'تصميم محلي يعمل دون اتصال بالإنترنت مع بقاء بياناتك تحت سيطرتك'
  },
  cross_cultural: {
    zh: '结合各国文化习惯与平台逻辑重构内容，告别机械翻译腔，并附带清晰中文对照',
    en: 'adapts messaging to local buyer psychology and platform structure—never robotic translation',
    de: 'passt Inhalte an lokale Erwartungen und Plattformlogik an – inklusive transparenter Begründung',
    ja: '単なる直訳ではなく、各国の受け止め方と媒体構成に合わせて自然に再構成',
    fr: 'adapte le propos aux codes culturels et aux formats natifs de chaque plateforme',
    ko: '기계적 번역 대신 국가별 문화 맥락과 플랫폼 문법에 맞춰 자연스럽게 재구성',
    es: 'adapta cada mensaje a la cultura local y al formato real de cada plataforma',
    it: 'adatta il messaggio alla sensibilità culturale e al ritmo di ogni canale',
    zhTW: '依各地文化語境與平台特性重新架構，告別生硬翻譯腔並保留清楚說明',
    zhHK: '按各地文化語境與平台結構重寫，告別硬直譯並附自然對照',
    th: 'ปรับเนื้อหาให้เข้ากับบริบทวัฒนธรรมและรูปแบบของแต่ละแพลตฟอร์ม ไม่ใช่แค่แปลตรงตัว',
    id: 'menyesuaikan pesan dengan kebiasaan lokal dan karakter tiap platform, bukan terjemahan kaku',
    vi: 'tái cấu trúc nội dung theo văn hóa từng thị trường và đặc thù nền tảng thay vì dịch máy móc',
    ms: 'menyesuaikan mesej mengikut budaya tempatan dan struktur platform, bukan terjemahan kaku',
    pt: 'adapta a mensagem à cultura local e ao formato de cada rede social sem soar traduzido',
    ar: 'يعيد صياغة الرسالة لتلائم الثقافة المحلية وطبيعة كل منصة بعيداً عن الترجمة الحرفية'
  },
  cost_value: {
    zh: '把投入花在真正影响日常体验的核心细节上，兼顾品质与长期实用价值',
    en: 'focuses on durable everyday value without paying extra for hollow hype',
    de: 'überzeugt durch faires Preis-Leistungs-Verhältnis und spürbare Substanz',
    ja: '長く使える品質と納得感のあるバランスを大切にした設計',
    fr: 'un juste équilibre entre exigence des matériaux et investissement maîtrisé',
    ko: '불필요한 거품을 빼고 오래 쓸수록 만족스러운 실속 있는 가치',
    es: 'equilibrio práctico entre buena calidad duradera y presupuesto razonable',
    it: 'equilibrio concreto tra cura costruttiva e valore reale nel tempo',
    zhTW: '把預算花在每天真正有感的核心細節，兼顧質感與長久實用',
    zhHK: '預算用喺真正影響日常體驗嘅關鍵位置，耐用又實用',
    th: 'คุ้มค่ากับการใช้งานระยะยาว เน้นคุณภาพที่ใช้ได้จริงทุกวัน',
    id: 'fungsional, rapi, dan sepadan untuk pemakaian jangka panjang',
    vi: 'giá trị sử dụng thiết thực, bền đẹp xứng đáng với ngân sách đầu tư',
    ms: 'nilai praktikal yang berbaloi dan tahan lama untuk kegunaan harian',
    pt: 'excelente equilíbrio entre durabilidade real e investimento consciente',
    ar: 'قيمة عملية مستدامة تركز على الجودة الحقيقية التي تلمسها يومياً'
  },
  durability_hardware: {
    zh: '重视五金密封与工艺细节，着眼长期高频使用的稳定耐用表现',
    en: 'attention to sealing, hardware smoothness, and dependable long-term build quality',
    de: 'sorgfältige Verarbeitung, saubere Dichtungen und langlebige Beschläge',
    ja: '開閉の滑らかさや細部の納まりまで配慮した、長く安心できる丁寧なつくり',
    fr: 'finitions soignées et composants durables pensés pour résister au temps',
    ko: '세밀한 마감과 부드러운 구동 디테일로 오래 사용해도 안정적인 완성도',
    es: 'acabados cuidados y herrajes fiables pensados para durar años',
    it: 'finiture precise e componenti affidabili progettati per durare nel tempo',
    zhTW: '講究五金順滑度、氣密收邊與耐用細節，經得起每天反覆使用',
    zhHK: '著重五金順滑同密封工藝細節，日日開關都穩妥耐用',
    th: 'ใส่ใจรายละเอียดการประกอบและอุปกรณ์ประกอบเพื่อความทนทานระยะยาว',
    id: 'detail sambungan dan aksesori yang kokoh untuk pemakaian awet bertahun-tahun',
    vi: 'chú trọng độ hoàn thiện, phụ kiện vận hành êm ái và độ bền lâu dài',
    ms: 'kemasan teliti dan perkakasan lancar yang direka untuk ketahanan jangka panjang',
    pt: 'atenção aos detalhes de vedação, ferragens suaves e durabilidade',
    ar: 'اهتمام دقيق بالتشطيبات والملحقات لضمان متانة طويلة الأمد'
  },
  space_storage: {
    zh: '顺应生活动线优化空间收纳与视觉整洁感，让小空间也显宽敞顺手',
    en: 'organizes storage around everyday movement so rooms stay open and uncluttered',
    de: 'durchdachte Stauraumplanung für ruhige, aufgeräumte Wohnflächen',
    ja: '暮らしの動線に寄り添う収納設計で、限られた空間もすっきり快適に',
    fr: 'rangement sur mesure fluide qui libère l\'espace et allège le quotidien',
    ko: '생활 동선에 맞춘 효율적인 수납 설계로 깔끔하고 여유로운 공간 완성',
    es: 'almacenaje práctico pensado para aprovechar cada metro y mantener el orden',
    it: 'soluzioni contenitive su misura che valorizzano ordine e respiro degli ambienti',
    zhTW: '順著生活動線規劃收納比例，讓空間更俐落顯大也好整理',
    zhHK: '順應日常動線規劃儲物，細單位都一樣企理通透',
    th: 'จัดสรรพื้นที่เก็บของให้เข้ากับไลฟ์สไตล์ ช่วยให้บ้านโปร่งและเป็นระเบียบขึ้น',
    id: 'penataan ruang dan penyimpanan lebih efisien agar rumah terasa lega dan rapi',
    vi: 'tối ưu bố trí lưu trữ theo thói quen sinh hoạt giúp không gian gọn gàng hơn',
    ms: 'susun atur storan praktikal yang menjadikan ruang kelihatan lebih luas dan kemas',
    pt: 'aproveitamento inteligente do espaço para manter o ambiente bonito e organizado',
    ar: 'تنظيم ذكي للمساحة والتخزين يمنح الغرف اتساعاً وترتيباً عملياً'
  },
  authentic_opinion: {
    zh: '基于一线真实观察打破常见误区，给出克制且可直接落地的实操思路',
    en: 'replaces guesswork with grounded field observations and practical next steps',
    de: 'ersetzt allgemeine Floskeln durch sachliche Praxiserfahrung und klare Schritte',
    ja: '机上の空論ではなく、現場での気づきからすぐに試せる実践ポイントをお届け',
    fr: 'partage une observation concrète de terrain plutôt que des slogans génériques',
    ko: '막연한 이론 대신 현장에서 바로 적용할 수 있는 실질적인 관점 공유',
    es: 'parte de observaciones reales y ofrece pasos prácticos fáciles de aplicar',
    it: 'condivide osservazioni concrete di campo tradotte in scelte subito applicabili',
    zhTW: '從真實實操觀察拆解常見盲點，整理成馬上能試的第一步',
    zhHK: '用真實前線觀察拆解常見盲點，直接交出可落地做法',
    th: 'แชร์มุมมองจากประสบการณ์จริงพร้อมแนวทางที่นำไปปรับใช้ได้ทันที',
    id: 'berbagi sudut pandang realistis dan langkah praktis yang langsung bisa dicoba',
    vi: 'chia sẻ góc nhìn thực tế, tháo gỡ hiểu nhầm phổ biến bằng bước làm rõ ràng',
    ms: 'berkongsi pandangan praktikal dan langkah jelas yang boleh terus diaplikasikan',
    pt: 'traz uma visão pé no chão com passos claros para colocar em prática hoje',
    ar: 'يقدم ملاحظات عملية واقعية وخطوات واضحة قابلة للتطبيق المباشر'
  },
  promo_trial: {
    zh: '提供低门槛试用或组合体验，方便先感受细节是否合拍再做决定',
    en: 'makes it easy to test the fit firsthand before committing further',
    de: 'ermöglicht ein unverbindliches Kennenlernen, bevor Sie sich festlegen',
    ja: 'まずは試しやすい組み合わせから、心地よさをじっくり確かめていただけます',
    fr: 'permet de découvrir le produit en douceur avant de vous engager',
    ko: '부담 없는 구성으로 먼저 사용해 보고 나에게 맞는지 확인해 볼 수 있는 기회',
    es: 'facilita probar la experiencia sin presión antes de decidir con calma',
    it: 'consente di provare con tranquillità la qualità prima della scelta definitiva',
    zhTW: '透過低門檻體驗組合先實際感受，確認合拍再安心決定',
    zhHK: '設低門檻體驗套裝，先親身試用感受啱唔啱再決定',
    th: 'เริ่มต้นลองใช้ได้ง่ายในชุดขนาดพกพา เพื่อดูว่าเหมาะกับคุณจริงไหม',
    id: 'memudahkanmu mencoba dulu dalam paket praktis sebelum memilih ukuran penuh',
    vi: 'dễ dàng trải nghiệm thử trước để kiểm chứng độ phù hợp cho nhu cầu thực tế',
    ms: 'memudahkan anda mencuba set permulaan dahulu sebelum membuat pilihan penuh',
    pt: 'facilita experimentar na prática sem pressão antes de decidir',
    ar: 'يتيح لك التجربة العملية بمرونة وثقة قبل اتخاذ القرار النهائي'
  },
  b2b_delivery: {
    zh: '规格信息透明、定制对接与交付流程清晰可控，降低采购沟通成本',
    en: 'transparent specifications, flexible sizing, and predictable project communication',
    de: 'klare Spezifikationen, verlässliche Abstimmung und transparente Projektprozesse',
    ja: '明確な仕様共有と丁寧な進行体制で、ご検討から導入まで安心サポート',
    fr: 'spécifications claires, échange transparent et suivi rigoureux de votre projet',
    ko: '명확한 사양 공유와 체계적인 커뮤니케이션으로 안심할 수 있는 진행',
    es: 'especificaciones claras y seguimiento transparente en cada fase del proyecto',
    it: 'specifiche trasparenti e coordinamento affidabile in ogni fase del progetto',
    zhTW: '規格明細清楚透明、丈量到交付節點明確，讓合作更省心',
    zhHK: '規格報價清晰透明，由溝通到交付全程有跡可循',
    th: 'ข้อมูลสเปกชัดเจนและการประสานงานเป็นขั้นตอน ช่วยให้วางแผนงานได้ง่ายขึ้น',
    id: 'spesifikasi jelas dan alur konsultasi transparan untuk mempermudah perencanaan proyek',
    vi: 'thông số minh bạch, quy trình trao đổi và bàn giao rõ ràng từng bước',
    ms: 'spesifikasi telus dan proses komunikasi projek yang tersusun serta meyakinkan',
    pt: 'especificações claras e acompanhamento transparente do início à entrega',
    ar: 'مواصفات واضحة وتواصل منظم في كل مرحلة لضمان سلاسة تنفيذ المشروع'
  },
  portable_convenient: {
    zh: '轻巧顺手便于通勤或差旅携带，轻松融入快节奏日常',
    en: 'compact and effortless to carry across busy commutes and travel days',
    de: 'kompakt und unkompliziert für den mobilen Alltag und Reisen',
    ja: '通勤や出張にもすっとなじむ、軽やかで持ち運びやすい設計',
    fr: 'format compact pensé pour accompagner facilement déplacements et journées actives',
    ko: '출근길과 출장에도 부담 없이 챙기기 좋은 가볍고 간편한 휴대성',
    es: 'formato práctico y ligero para acompañarte en la rutina y en tus viajes',
    it: 'formato compatto e pratico per accompagnarti facilmente ogni giorno e in viaggio',
    zhTW: '輕巧好攜帶，無論日常通勤或出差旅行都能輕鬆上手',
    zhHK: '輕巧便攜設計，返工定出差隨手帶出門都好方便',
    th: 'พกพาสะดวก ใช้งานง่ายทั้งวันทำงานและทริปเดินทาง',
    id: 'praktis dan ringkas dibawa bepergian maupun dipakai sehari-hari',
    vi: 'nhỏ gọn tiện mang theo, phù hợp lịch trình bận rộn hằng ngày',
    ms: 'ringkas dan mudah dibawa ke mana sahaja untuk rutin harian yang sibuk',
    pt: 'prático e leve para acompanhar sua rotina diária e viagens',
    ar: 'تصميم عملي وخفيف يسهل حمله واستخدامه في التنقل اليومي والسفر'
  }
};

function getPointInLanguage(tag: SellingPointTag, lang: string): string {
  const rec = SELLING_POINT_MULTILINGUAL[tag];
  if (lang === 'zh-CN') return rec.zh;
  if (lang === 'zh-TW') return rec.zhTW;
  if (lang === 'zh-HK') return rec.zhHK;
  if (lang.startsWith('de')) return rec.de;
  if (lang.startsWith('ja')) return rec.ja;
  if (lang.startsWith('fr')) return rec.fr;
  if (lang.startsWith('ko')) return rec.ko;
  if (lang.startsWith('es')) return rec.es;
  if (lang.startsWith('it')) return rec.it;
  if (lang.startsWith('th')) return rec.th;
  if (lang.startsWith('id')) return rec.id;
  if (lang.startsWith('vi')) return rec.vi;
  if (lang.startsWith('ms')) return rec.ms;
  if (lang.startsWith('pt')) return rec.pt;
  if (lang.startsWith('ar')) return rec.ar;
  return rec.en;
}

function getDefaultSellingPointsForIndustry(industryId: string): SellingPointTag[] {
  switch (industryId) {
    case 'windows_doors':
      return ['sound_insulation', 'thermal_energy', 'custom_sizing', 'material_variety', 'aesthetic_design'];
    case 'whole_house_custom':
      return ['space_storage', 'custom_sizing', 'material_variety', 'durability_hardware'];
    case 'home_building':
      return ['durability_hardware', 'aesthetic_design', 'home_comfort', 'cost_value'];
    case 'beauty_skincare':
      return ['hydrating_lightweight', 'quick_absorb', 'sensitive_seasonal'];
    case 'software_ai':
      return ['workflow_efficiency', 'cross_cultural', 'local_first_privacy'];
    case 'personal_brand':
      return ['authentic_opinion', 'cross_cultural', 'workflow_efficiency'];
    case 'business_services':
      return ['b2b_delivery', 'cost_value', 'cross_cultural'];
    default:
      return ['cost_value', 'durability_hardware', 'aesthetic_design'];
  }
}

function buildLocalizedPack(
  analysis: SourceAnalysis,
  market: MarketConfig,
  platform: PlatformConfig,
  lang: string,
  input: WorkbenchInput,
  seed: number
): LocalizedBenefitPack {
  const productName = getProductNameForLanguage(analysis, lang);
  const activeTags =
    analysis.sellingPoints.length >= 2
      ? analysis.sellingPoints.slice(0, 4)
      : Array.from(
          new Set([...analysis.sellingPoints, ...getDefaultSellingPointsForIndustry(analysis.resolvedIndustryId)])
        ).slice(0, 4);

  const valuePoints = activeTags.map((t) => getPointInLanguage(t, lang));
  const valuePointsZh = activeTags.map((t) => SELLING_POINT_MULTILINGUAL[t].zh);

  // Append matched glossary phrase cleanly if helpful
  const topGlossary = analysis.matchedGlossary.slice(0, 3);
  const glossaryTokens = topGlossary.map((g) => getGlossaryTermInLanguage(g, lang));

  const libHook = selectHookFromLibrary(lang, market.id, platform.id, analysis.resolvedIndustryId, seed);
  const brandPrefix = analysis.brandName ? `${analysis.brandName}: ` : '';
  const modeMeta = BUILTIN_MARKETING_MODES.find((m) => m.id === input.industryMarketingMode);
  const audienceHint = input.targetAudience && input.targetAudience !== '不指定' ? input.targetAudience : '';

  // Market-authentic opening & cultural angle generation
  if (lang.startsWith('de')) {
    const isFormal = !['tiktok'].includes(platform.id);
    const problemHook =
      libHook ||
      (isFormal
        ? `Worauf es bei ${productName} im Alltag wirklich ankommt – jenseits von Werbefloskeln.`
        : `Warum ${productName} im Alltag oft mehr ausmachen, als man auf den ersten Blick denkt.`);
    return {
      problemHook,
      professionalOpening: `${brandPrefix}Sachlicher Überblick: ${productName} verbinden präzise Ausführung mit klar nachvollziehbarem Alltagsnutzen.`,
      naturalOpening: `Ein ruhiges, stimmiges Ergebnis entsteht durch durchdachte Details – besonders bei ${productName}.`,
      creativeOpening: `Weniger laute Versprechen, mehr Substanz: Was ${productName} von Standardlösungen unterscheidet.`,
      valuePoints,
      valuePointsZh,
      closingLine: isFormal
        ? 'Alle Optionen richten sich transparent nach Ihren konkreten Anforderungen – ohne übertriebene Versprechen.'
        : 'Kurz gesagt: klare Qualität, transparente Optionen und ein faires Preis-Leistungs-Verhältnis.',
      commentPrompt:
        'Welche Kriterien (z. B. Material, Funktion oder Maßanfertigung) stehen bei Ihrer Planung an erster Stelle?',
      subscribePrompt: 'Abonnieren Sie den Kanal für sachliche Praxis-Einblicke und klare Produktvergleiche.',
      sharePrompt: 'Teilen Sie diesen Überblick gern mit Kolleginnen, Kollegen oder der Familie in der Planungsphase.',
      seoKeywords: [
        productName,
        ...glossaryTokens,
        'Maßanfertigung',
        'Energieeffizienz',
        'Qualitätsvergleich',
        'Praxisleitfaden'
      ].slice(0, 8),
      hashtags: [
        '#QualitätImDetail',
        ...(analysis.resolvedIndustryId === 'windows_doors'
          ? ['#Maßanfertigung', '#Schallschutz', '#Wärmedämmung', '#HausbauDE']
          : analysis.resolvedIndustryId === 'software_ai'
            ? ['#LocalFirst', '#Datenschutz', '#ContentStrategie', '#B2BMarketingDE']
            : ['#Praxistipps', '#Wohnkomfort', '#DurchdachtesDesign', '#Alltagsqualität'])
      ].slice(0, platform.id === 'x' ? 2 : 5),
      marketFocusZh: '德国市场强调工程结构、材质精度、节能耐用与透明克制（避免空洞绝对化宣传）',
      toneSummaryZh: isFormal ? '德语严谨客观敬语（Sie），重事实与无负担咨询（unverbindlich）' : '德语清爽务实口吻，重实质细节而非浮夸口号'
    };
  }

  if (lang.startsWith('ja')) {
    const problemHook =
      libHook ||
      `毎日の暮らしを心地よく整える「${productName}」。見た目だけでなく、使い心地の細部まで大切にしたい方へ。`;
    return {
      problemHook,
      professionalOpening: `${brandPrefix}${productName}をご検討中の方へ、仕様や素材選びで確認しておきたい大切なポイントを分かりやすくまとめました。`,
      naturalOpening: `毎日目にして使うものだからこそ、${productName}は細部の丁寧さと安心感で選びたいですよね。`,
      creativeOpening: `「デザイン」も「心地よさ」も妥協しない暮らしへ。空間や日常にやさしく馴染む${productName}の考え方。`,
      valuePoints,
      valuePointsZh,
      closingLine: 'ご自身の暮らしや空間条件に合うか、まずは仕様の比較からゆっくりご検討いただけます。',
      commentPrompt: '普段の暮らしやご検討の中で気になっている点があれば、ぜひコメント欄で教えてください。',
      subscribePrompt: 'よろしければチャンネル登録をして、次回の実践的な選び方ガイドもご覧ください。',
      sharePrompt: '住まいづくりや見直しを検討中のご家族・ご友人にも、参考としてシェアしてみてください。',
      seoKeywords: [
        productName,
        ...glossaryTokens,
        '選び方ガイド',
        '丁寧な暮らし',
        'オーダー対応',
        '失敗しないポイント'
      ].slice(0, 8),
      hashtags: [
        '#丁寧な暮らし',
        ...(analysis.resolvedIndustryId === 'windows_doors'
          ? ['#オーダー窓', '#防音断熱', '#住まいづくり', '#リフォーム計画']
          : analysis.resolvedIndustryId === 'beauty_skincare'
            ? ['#毎日のスキンケア', '#保湿ケア', '#みずみずしい肌', '#季節の変わり目']
            : ['#暮らしの工夫', '#選び方のポイント', '#こだわり品質', '#実用レビュー'])
      ].slice(0, platform.id === 'x' ? 2 : 5),
      marketFocusZh: '日本市场强调生活细节、静谧安心感、礼貌克制与细致定制体验',
      toneSummaryZh: '日语自然敬体（です・ます体），以「」标出重点并尊重慢决策'
    };
  }

  if (lang.startsWith('fr')) {
    const problemHook =
      libHook ||
      `Allier esthétique soignée et confort au quotidien : découvrez l'approche sur mesure de ${productName}.`;
    return {
      problemHook,
      professionalOpening: `${brandPrefix}Concevoir ${productName} avec justesse, c'est équilibrer qualité des matières, confort durable et harmonie visuelle.`,
      naturalOpening: `Ce qui transforme vraiment un quotidien, ce sont souvent les détails discrets : lumière, calme et finitions soignées.`,
      creativeOpening: `Quand la fonctionnalité se fait discrète pour laisser place au confort : zoom sur ${productName}.`,
      valuePoints,
      valuePointsZh,
      closingLine: 'Une approche mesurée et durable, pensée pour s\'intégrer naturellement à votre projet.',
      commentPrompt: 'Et vous, quel détail compte le plus dans votre quotidien : le calme, la lumière ou les finitions ?',
      subscribePrompt: 'Abonnez-vous pour découvrir d\'autres conseils concrets autour du design et du confort durable.',
      sharePrompt: 'Partagez cette inspiration avec une personne qui prépare son projet.',
      seoKeywords: [productName, ...glossaryTokens, 'sur mesure', 'confort', 'finitions soignées'].slice(0, 8),
      hashtags: [
        '#SurMesure',
        ...(analysis.resolvedIndustryId === 'windows_doors'
          ? ['#ArchitectureIntérieure', '#ConfortAcoustique', '#RénovationMaison', '#ArtDeVivre']
          : ['#SavoirFaire', '#EsthétiqueDurable', '#ConfortAuQuotidien', '#DesignSoigné'])
      ].slice(0, platform.id === 'x' ? 2 : 5),
      marketFocusZh: '法国市场强调生活美学（Art de vivre）、光影比例、精致工艺与实用舒适平衡',
      toneSummaryZh: '法语优雅敬语（vous），兼顾感官美感与克制可持续品质'
    };
  }

  if (lang.startsWith('ko')) {
    const problemHook =
      libHook ||
      `디자인과 실용성을 모두 챙기고 싶다면, ${productName} 선택 전 꼭 확인해야 할 핵심 기준 3가지.`;
    return {
      problemHook,
      professionalOpening: `${brandPrefix}${productName}의 완성도는 겉모습보다 매일 체감되는 디테일과 맞춤 설계에서 갈립니다.`,
      naturalOpening: `매일 머무는 공간과 루틴이 한결 깔끔하고 편안해지는 이유, ${productName}의 핵심 포인트를 정리해 보았어요.`,
      creativeOpening: `보기 좋은 것만으로는 부족하니까—생활의 불편함을 덜어주는 ${productName}의 디테일 비교.`,
      valuePoints,
      valuePointsZh,
      closingLine: '과장된 문구보다 실제 사용 환경에 맞는 기준을 차분히 비교해 보시는 것을 추천드려요.',
      commentPrompt: '가장 중요하게 보시는 기준은 무엇인가요? 댓글로 남겨 주시면 꼼꼼히 답변드릴게요.',
      subscribePrompt: '구독하시고 다음 실전 비교와 선택 가이드도 편하게 받아 보세요.',
      sharePrompt: '인테리어나 업그레이드를 준비 중인 지인에게도 공유해 보세요.',
      seoKeywords: [productName, ...glossaryTokens, '선택 가이드', '맞춤 설계', '실용 비교'].slice(0, 8),
      hashtags: [
        '#맞춤설계',
        ...(analysis.resolvedIndustryId === 'windows_doors'
          ? ['#시스템창호', '#방음단열', '#인테리어체크리스트', '#홈리모델링']
          : ['#실용리뷰', '#데일리추천', '#디테일비교', '#생활업그레이드'])
      ].slice(0, platform.id === 'x' ? 2 : 5),
      marketFocusZh: '韩国市场强调现代极简质感、明快 3 点对比节奏与细致响应服务',
      toneSummaryZh: '韩语亲切礼貌 해요体，信息紧凑利落、适合手机端快速对比收藏'
    };
  }

  if (lang === 'zh-TW') {
    const problemHook =
      libHook ||
      `挑選${productName}別只看第一眼外觀，真正住進去或每天用起來，這幾個細節才最影響感受。`;
    return {
      problemHook,
      professionalOpening: `${brandPrefix}整理了一份給正在做功課的實用參考：從材質、客製細節到日常體驗，一次看懂${productName}的核心差異。`,
      naturalOpening: `生活裡的舒服往往藏在細節裡。如果正在規劃升級，${productName}這幾個方向很值得放進比較清單。`,
      creativeOpening: `為什麼有些空間看起來俐落又安靜？關鍵往往不在大張旗鼓的裝飾，而是先把${productName}選對。`,
      valuePoints,
      valuePointsZh,
      closingLine: '不用急著決定，先把自己在意的重點列出來，對照規格慢慢挑出最順手的配置。',
      commentPrompt: '你在規劃時最在意哪一個細節？歡迎留言分享你的想法或實際情境。',
      subscribePrompt: '喜歡這類務實的選購分享，歡迎訂閱追蹤下一支實戰整理影片。',
      sharePrompt: '也可以轉傳給正在一起討論裝潢或選品的家人朋友參考。',
      seoKeywords: [productName, ...glossaryTokens, '選購指南', '客製化', '質感生活', '實用比較'].slice(0, 8),
      hashtags: [
        '#質感生活',
        ...(analysis.resolvedIndustryId === 'windows_doors'
          ? ['#客製門窗', '#老屋翻新', '#居家隔音', '#裝潢筆記']
          : ['#選品筆記', '#實用分享', '#細節控', '#生活升級'])
      ].slice(0, platform.id === 'x' ? 2 : 6),
      marketFocusZh: '中国台湾市场强调温和诚恳的分享语气、生活质感与地道台湾用词（客製/品質/俐落）',
      toneSummaryZh: '台湾繁体温和自然口吻，去推销压迫感，注重收藏与社区交流'
    };
  }

  if (lang === 'zh-HK') {
    const problemHook =
      libHook ||
      `喺香港揀${productName}，除咗外觀俐落，更要睇日常耐用、空間貼合度同實際舒適表現。`;
    return {
      problemHook,
      professionalOpening: `${brandPrefix}針對香港居住與使用環境，整理出選擇${productName}時最值得先核對嘅重點配置。`,
      naturalOpening: `屋企住得舒唔舒服，好多時就係睇返每日接觸最多嘅細節。以下係${productName}最實際嘅幾個考量點：`,
      creativeOpening: `寸金尺土嘅都會空間點樣同時做到通透又靜啲？由${productName}嘅配置同線條入手最直接。`,
      valuePoints,
      valuePointsZh,
      closingLine: '用料實在、配置清晰透明，先了解清楚尺寸與日常需要再決定最穩陣。',
      commentPrompt: '平時揀這類配置你最著重邊一點？留言區同大家交流下心得。',
      subscribePrompt: '想睇更多實用裝修同產品拆解，歡迎訂閱頻道留意下期更新。',
      sharePrompt: '歡迎轉發俾準備裝修或者升級屋企嘅家人朋友參考。',
      seoKeywords: [productName, ...glossaryTokens, '香港訂造', '實用指南', '空間規劃'].slice(0, 8),
      hashtags: [
        '#香港家居',
        ...(analysis.resolvedIndustryId === 'windows_doors'
          ? ['#訂造門窗', '#香港裝修', '#隔音隔熱', '#家居升級']
          : ['#實用分享', '#都市生活', '#質素之選', '#細節控'])
      ].slice(0, platform.id === 'x' ? 2 : 6),
      marketFocusZh: '中国香港市场强调都会高密度居住实用痛点、明快清晰资讯与港式地道用词',
      toneSummaryZh: '香港繁体利落务实表达，结合本地气候与紧凑空间共鸣'
    };
  }

  if (lang === 'zh-CN') {
    const isSgMy = market.id === 'sg' || market.id === 'my';
    const problemHook =
      libHook ||
      (isSgMy
        ? `在本地常年湿热、冷气高频开启的日常里，选对${productName}真的能让每天的体感轻松很多。`
        : `别只看表面参数或颜值！真正每天用起来顺不顺心，选${productName}前这几个关键细节一定要先看明白。`);
    return {
      problemHook,
      professionalOpening: `${brandPrefix}站在长期实用角度，把${productName}在选型、材质和日常体验上最值得核对的几个核心点一次理清楚${audienceHint ? `（面向${audienceHint}参考）` : ''}。`,
      naturalOpening: isSgMy
        ? `最近整理了适合新马家庭与日常场景的${productName}实用要点，不绕弯子，直接看每天最有感的几点变化：`
        : `把${productName}最影响日常体验的几个点用大白话拆出来，正在做功课的朋友可以直接对照看看：`,
      creativeOpening: `同样花预算，为什么有的方案越用越省心、有的却很快后悔？核心差距就藏在${productName}这几处看不见的细节里。`,
      valuePoints,
      valuePointsZh,
      closingLine: modeMeta
        ? `结合${modeMeta.nameZh}重点：把真实规格与适用场景讲透，不夸大、不踩坑，选到真正合拍的配置最重要。`
        : '不搞花哨噱头，先结合自己的实际使用场景核对好核心配置，再稳妥做决定。',
      commentPrompt:
        analysis.resolvedIndustryId === 'windows_doors'
          ? '你家目前最在意的是临街隔音、西晒隔热还是外观线条？评论区聊聊你的户型情况。'
          : '你在实际选型或使用中最看重哪一点？欢迎在评论区聊聊你的具体场景。',
      subscribePrompt: '点个关注，下一期继续带来不废话的实操选型与跨场景拆解。',
      sharePrompt: '如果这条拆解刚好有用，欢迎转发给正在一起商量方案的家人或同事参考。',
      seoKeywords: [
        productName,
        ...glossaryTokens,
        analysis.industryNameZh,
        '避坑指南',
        '选型攻略',
        '真实体验'
      ].slice(0, 8),
      hashtags: [
        `#${analysis.industryNameZh.replace(/\s+/g, '')}`,
        ...(analysis.resolvedIndustryId === 'windows_doors'
          ? ['#门窗定制', '#装修避坑', '#隔音门窗', '#封窗攻略', '#舒适家居']
          : analysis.resolvedIndustryId === 'beauty_skincare'
            ? ['#日常护肤', '#清爽保湿', '#换季维稳', '#护肤功课', '#肤感分享']
            : analysis.resolvedIndustryId === 'software_ai'
              ? ['#效率工具', '#跨境运营', '#多平台内容', '#出海营销', '#工作流']
              : ['#实用干货', '#避坑指南', '#好物攻略', '#理性选品', '#日常升级'])
      ].slice(0, platform.id === 'x' ? 2 : 6),
      marketFocusZh: isSgMy
        ? '新马华语受众强调热带冷气居家实用场景、理性性价比与亲切清晰表达'
        : '中国大陆受众强调真实生活痛点共鸣、避坑清单、说人话的体验拆解与广告法合规克制',
      toneSummaryZh: '地道自然简体中文，去硬广腔与 AI 套话，兼顾搜索关键词与手机扫读体验'
    };
  }

  if (lang.startsWith('es') || lang.startsWith('it') || lang.startsWith('pt') || lang.startsWith('th') || lang.startsWith('id') || lang.startsWith('vi') || lang.startsWith('ms') || lang.startsWith('ar')) {
    const introMap: Record<string, { pro: string; nat: string; cre: string; close: string; comment: string; sub: string; share: string; focus: string; tone: string }> = {
      es: {
        pro: `${brandPrefix}Guía práctica sobre ${productName}: criterios claros de calidad, confort y adaptación real a tu espacio.`,
        nat: `Cuando eliges ${productName} pensando en el uso real de cada día, la diferencia se nota desde la primera semana.`,
        cre: `Más calma, mejor confort y un diseño limpio: lo que cambia al elegir ${productName} a medida.`,
        close: 'Opciones claras y adaptadas a tu caso real, sin promesas exageradas.',
        comment: '¿Qué valoras más en tu día a día: silencio, confort térmico o diseño? Cuéntanos en comentarios.',
        sub: 'Suscríbete para ver más comparativas prácticas y consejos claros.',
        share: 'Comparte esta guía con quien esté planificando una mejora en casa.',
        focus: '西班牙语市场强调温暖自然生活感、日照隔热、安静居家与亲切对话',
        tone: '西语亲切自然表达，清晰实用不夸大'
      },
      it: {
        pro: `${brandPrefix}Panoramica tecnica ed estetica su ${productName}: materiali curati, comfort quotidiano e precisione su misura.`,
        nat: `Il vero comfort si riconosce nei dettagli silenziosi di ogni giorno—a partire dalla scelta di ${productName}.`,
        cre: `Linee essenziali fuori, quiete e benessere dentro: perché la soluzione su misura fa la differenza.`,
        close: 'Materiali selezionati e configurazioni chiare, progettate per durare con discreta eleganza.',
        comment: 'Quale dettaglio fa davvero la differenza nel tuo spazio? Scrivicelo nei commenti.',
        sub: 'Iscriviti al canale per altri approfondimenti su design e comfort abitativo.',
        share: 'Salva o condividi questo spunto con chi sta progettando una ristrutturazione.',
        focus: '意大利市场强调极简设计美感、材质工艺与量身定制（su misura）',
        tone: '意大利语精致优雅且兼顾实用细节'
      },
      pt: {
        pro: `${brandPrefix}Guia objetivo sobre ${productName}: acabamento limpo, funcionalidade real e opções sob medida.`,
        nat: `No dia a dia, o que faz diferença mesmo é unir visual bonito com conforto prático—e é aí que ${productName} se destaca.`,
        cre: `Mais silêncio, conforto e leveza na rotina: veja 3 detalhes que valem observar antes de escolher.`,
        close: 'Especificações transparentes para você comparar com calma e escolher o encaixe ideal.',
        comment: 'O que você mais prioriza hoje no seu espaço ou rotina? Conta pra gente nos comentários!',
        sub: 'Inscreva-se para acompanhar mais guias práticos sem enrolação.',
        share: 'Envie este conteúdo para alguém que também está planejando esse upgrade.',
        focus: '巴西葡语市场强调温暖活力、居家舒适与高互动社交感',
        tone: '巴西葡语热情自然、直白亲和'
      },
      th: {
        pro: `${brandPrefix}สรุปจุดเด่นที่ควรดูของ ${productName} ทั้งด้านวัสดุ ความสวยงาม และความสบายในการใช้งานจริงทุกวัน`,
        nat: `ถ้าอยากให้การใช้ชีวิตทุกวันสบายและลงตัวขึ้น ลองดูรายละเอียดสำคัญของ ${productName} ที่หลายคนมองข้ามครับ/ค่ะ`,
        cre: `สวยเรียบและช่วยลดปัญหาความร้อนกับเสียงรบกวนไปพร้อมกัน—ทำไม ${productName} แบบสั่งทำถึงตอบโจทย์กว่า`,
        close: 'เลือกปรับวัสดุและขนาดให้เหมาะกับการใช้งานจริงได้อย่างสบายใจ ไม่ต้องเดาเอง',
        comment: 'คุณให้ความสำคัญกับเรื่องไหนมากที่สุดระหว่างความเงียบ ความเย็น หรือดีไซน์? คอมเมนต์คุยกันได้เลย',
        sub: 'กดติดตามเพื่อดูคำแนะนำและไอเดียเปรียบเทียบที่นำไปใช้ได้จริงในตอนถัดไป',
        share: 'แชร์เก็บไว้หรือส่งต่อให้คนในครอบครัวที่กำลังวางแผนปรับปรุงบ้านได้เลย',
        focus: '泰国市场强调温和礼貌、防热降噪舒适体感与清爽视觉审美',
        tone: '泰语柔和亲切、生活化易读'
      },
      id: {
        pro: `${brandPrefix}Ringkasan praktis ${productName}: bahan rapi, fungsi nyata untuk harian, dan opsi custom sesuai kebutuhan.`,
        nat: `Biar pemakaian sehari-hari lebih nyaman dan awet, ini detail penting dari ${productName} yang wajib dicek sejak awal.`,
        cre: `Nggak cuma soal tampilan rapi—begini cara ${productName} bikin suasana rumah dan aktivitas harian jauh lebih tenang.`,
        close: 'Pilihan spesifikasi jelas dan fungsional, cocok dibandingkan dulu sesuai kebutuhanmu.',
        comment: 'Bagian mana yang paling penting buat rumah atau rutinitasmu? Tulis di kolom komentar ya!',
        sub: 'Subscribe untuk panduan perbandingan praktis lainnya yang langsung berguna.',
        share: 'Bagikan ke pasangan atau keluarga yang sedang merencanakan renovasi.',
        focus: '印尼市场强调接地气日常口语、实用耐用（awet）与家庭性价比',
        tone: '印尼语亲切活泼、直白易互动'
      },
      vi: {
        pro: `${brandPrefix}Tổng hợp các tiêu chí thực tế của ${productName}: chất liệu rõ ràng, tối ưu công năng và tùy chỉnh linh hoạt.`,
        nat: `Để không gian sống và sinh hoạt hằng ngày dễ chịu hơn, đây là những chi tiết đáng chú ý ở ${productName}.`,
        cre: `Vừa gọn đẹp vừa giảm ồn, giảm nóng hiệu quả hơn mỗi ngày—điểm khác biệt khi chọn ${productName} đặt làm chuẩn kích thước.`,
        close: 'Thông tin minh bạch, dễ so sánh để bạn chọn đúng phương án phù hợp nhất.',
        comment: 'Bạn ưu tiên yếu tố nào nhất khi lựa chọn: yên tĩnh, mát mẻ hay thẩm mỹ? Bình luận bên dưới nhé!',
        sub: 'Đăng ký kênh để xem thêm các hướng dẫn chọn lựa thực tế và dễ áp dụng.',
        share: 'Chia sẻ cho người thân hoặc đồng nghiệp đang tìm giải pháp tương tự.',
        focus: '越南市场强调临街降噪防热实用性、美观耐用（bền đẹp）与明快互动',
        tone: '越南语友好自然、节奏明快务实'
      },
      ms: {
        pro: `${brandPrefix}Panduan ringkas ${productName}: pilihan bahan telus, kemasan kemas dan keselesaan praktikal setiap hari.`,
        nat: `Untuk keselesaan seisi keluarga dalam cuaca panas dan hujan, ini beberapa kelebihan praktikal ${productName}.`,
        cre: `Lebih tenang, lebih selesa dan nampak kemas—lihat bagaimana ${productName} membantu rutin harian di rumah.`,
        close: 'Spesifikasi jelas dan pilihan fleksibel untuk nilai jangka panjang yang berbaloi.',
        comment: 'Antara ketenangan bunyi, keselesaan suhu dan reka bentuk, mana keutamaan anda? Komen di bawah.',
        sub: 'Langgan saluran ini untuk lebih banyak tip perbandingan praktikal.',
        share: 'Kongsi dengan ahli keluarga atau rakan yang sedang merancang ubah suai rumah.',
        focus: '马来西亚市场强调午后防热防雨、家庭长久实用价值与亲和互动',
        tone: '马来语礼貌亲切、实用接地气'
      },
      ar: {
        pro: `${brandPrefix}نظرة احترافية على ${productName}: جودة الخامات، العزل العملي، والتفصيل الدقيق لراحة تدوم.`,
        nat: `التفاصيل المدروسة تصنع فرقاً حقيقياً في هدوء وراحة المساحة اليومية مع ${productName}.`,
        cre: `توازن راقٍ بين الأناقة المعمارية والعزل العملي—كيف ترتقي ${productName} بتجربة منزلك اليومية.`,
        close: 'خيارات واضحة ومصممة بعناية لتلائم متطلبات مشروعك بكل شفافية.',
        comment: 'ما الأولوية الأهم في مشروعك: الهدوء، العزل الحراري أم التفاصيل التصميمية؟ شاركنا رأيك.',
        sub: 'اشترك لمتابعة المزيد من الإرشادات العملية والمقارنات الواضحة.',
        share: 'شارك هذا الدليل مع من يخطط لتطوير منزله أو مشروعه القادم.',
        focus: '中东市场强调高端建筑质感、强隔热防尘静音与尊享专业定制',
        tone: '现代标准阿拉伯语优雅稳重、得体大气'
      }
    };
    const key = lang.split('-')[0];
    const cfg = introMap[key] || introMap.es;
    return {
      problemHook: libHook || cfg.nat,
      professionalOpening: cfg.pro,
      naturalOpening: cfg.nat,
      creativeOpening: cfg.cre,
      valuePoints,
      valuePointsZh,
      closingLine: cfg.close,
      commentPrompt: cfg.comment,
      subscribePrompt: cfg.sub,
      sharePrompt: cfg.share,
      seoKeywords: [productName, ...glossaryTokens].slice(0, 8),
      hashtags: [
        `#${market.countryNameEn.replace(/[^A-Za-z]/g, '')}Home`,
        '#CustomDesign',
        '#EverydayComfort',
        '#QualityDetails'
      ].slice(0, platform.id === 'x' ? 2 : 4),
      marketFocusZh: cfg.focus,
      toneSummaryZh: cfg.tone
    };
  }

  // English variants differentiated deeply by market (US vs CA vs UK vs SG/MY vs AU/NZ vs IN vs AE vs PH vs ZA)
  const isUK = lang === 'en-GB' || market.id === 'uk' || market.id === 'ae' || market.id === 'za';
  const isSG = lang === 'en-SG' || market.id === 'sg' || market.id === 'my';
  const isCA = lang === 'en-CA' || market.id === 'ca';
  const isAU = lang === 'en-AU' || market.id === 'au' || market.id === 'nz';

  const marketFocusZh = isSG
    ? '新加坡/东南亚英语市场强调热带酷热、常年冷气与城市降噪等真实生活场景与高实用性价比'
    : isUK
      ? market.id === 'ae'
        ? '中东国际市场强调高端建筑立面美感、耐高温隔热静音与定制项目服务质感'
        : '英国市场强调克制体面质感、真实天气耐候与去浮夸的工艺细节（英式拼写）'
      : isCA
        ? '加拿大市场强调四季温差保温耐候、真诚礼貌与长久耐用可靠'
        : isAU
          ? '澳新市场强调坦诚直爽不吹嘘、强日照与沿海耐候及自然采光'
          : '美国市场开门见山强调解决实际痛点、明确功能收益与清晰行动号召';

  const toneSummaryZh = isSG
    ? '新加坡自然实用英语，轻快直接、贴近 HDB/Condo 与日常实用升级'
    : isUK
      ? '英式克制专业英语（aluminium / bespoke / colour），少感叹号、重细节可信度'
      : isCA
        ? '加拿大务实友善英语，清晰直白且礼貌克制'
        : '美式直接实用英语，主动动词前置、短句清晰、强调结果体验';

  const problemHook =
    libHook ||
    (isSG
      ? `Dealing with humid afternoons and street noise at home? Here is why ${productName} make a practical daily difference.`
      : isUK
        ? `Built for real everyday living rather than glossy brochures: what to look for in ${productName}.`
        : isCA
          ? `Four seasons test every detail at home—see how ${productName} support year-round comfort.`
          : `Tired of settling for standard compromises? See how ${productName} upgrade everyday comfort and clarity.`);

  const proOpening = isUK
    ? `${brandPrefix}A straightforward breakdown of ${productName}—focusing on bespoke fit, dependable materials, and understated daily performance.`
    : isSG
      ? `${brandPrefix}Practical specs that matter in real Singapore/regional living: how ${productName} balance aesthetics, durability, and everyday value.`
      : `${brandPrefix}Here is what actually drives real-world results with ${productName}—clear material choices, tailored fit, and everyday reliability.`;

  const natOpening = isSG
    ? `When you live in warm, busy city neighbourhoods, small upgrades you notice every morning and night matter most—especially ${productName}.`
    : isUK
      ? `Thoughtful craftsmanship rarely needs to shout; you feel it in quieter rooms and smoother daily use with ${productName}.`
      : `Most people only notice the difference once they live with it every day: ${productName} built around real routines instead of generic templates.`;

  const creOpening = isSG
    ? `Same floor plan, noticeably calmer and cooler feel—three practical reasons homeowners switch to ${productName}.`
    : isUK
      ? `Quietly well-made beats loud marketing every time. Three details that distinguish ${productName} from standard off-the-shelf options:`
      : `Stop choosing between clean design and real performance. Here is how ${productName} deliver both without the usual trade-offs:`;

  const closingLine = isSG
    ? 'Clear specifications, practical daily value, and flexible sizing for real HDB, condo, or landed layouts.'
    : isUK
      ? 'Honest specifications and tailored options—designed for lasting comfort without exaggerated promises.'
      : 'Clear specs, flexible options, and zero guesswork—so you get an upgrade you actually notice every day.';

  const baseHashtags =
    analysis.resolvedIndustryId === 'windows_doors'
      ? isSG
        ? ['#SGReno', '#SGHome', '#CustomWindows', '#AcousticComfort', '#TropicalLiving']
        : isUK
          ? ['#BespokeWindows', '#HomeRenovationUK', '#ArchitecturalGlazing', '#QuietHome', '#ThermalComfort']
          : ['#CustomWindows', '#HomeUpgrade', '#SoundInsulation', '#EnergyEfficiency', '#ModernArchitecture']
      : analysis.resolvedIndustryId === 'beauty_skincare'
        ? ['#LightweightSkincare', '#DailyHydration', '#SkincareRoutine', '#NonStickyGlow', '#SkinComfort']
        : analysis.resolvedIndustryId === 'software_ai'
          ? ['#GlobalMarketing', '#LocalFirst', '#ContentWorkflow', '#CrossBorderGrowth', '#Localization']
          : ['#PracticalDesign', '#QualityDetails', '#GlobalBrand', '#EverydayComfort', '#SmartUpgrade'];

  return {
    problemHook,
    professionalOpening: proOpening,
    naturalOpening: natOpening,
    creativeOpening: creOpening,
    valuePoints,
    valuePointsZh,
    closingLine,
    commentPrompt: isUK
      ? 'Which detail matters most for your space or workflow? We would love to hear your thoughts below.'
      : isSG
        ? 'Which matters more for your setup—quieter nights, cooler rooms, or clean design? Drop a comment below.'
        : 'What is your top priority right now—performance, design, or custom fit? Drop it in the comments.',
    subscribePrompt: isUK
      ? 'Subscribe for grounded, practical guides and transparent comparisons.'
      : 'Subscribe for straightforward weekly breakdowns and real-world comparisons.',
    sharePrompt: 'Share this with someone comparing options for their upcoming project.',
    seoKeywords: [
      productName,
      ...glossaryTokens,
      isUK ? 'bespoke guide' : 'buying guide',
      isSG ? 'Singapore home upgrade' : 'practical comparison',
      'custom specifications'
    ].slice(0, 8),
    hashtags: baseHashtags.slice(0, platform.id === 'x' ? 2 : 5),
    marketFocusZh,
    toneSummaryZh
  };
}

function buildPlatformFormattedCopy(params: {
  pack: LocalizedBenefitPack;
  cta: string;
  analysis: SourceAnalysis;
  market: MarketConfig;
  platform: PlatformConfig;
  lang: string;
  contentTypeId: string;
  input: WorkbenchInput;
}): {
  title: string;
  body: string;
  variants: CopyVariants;
  extras: PlatformExtras;
  platformNoteZh: string;
} {
  const { pack, cta, analysis, market, platform, lang, contentTypeId, input } = params;
  const isZh = lang.startsWith('zh-');
  const productName = getProductNameForLanguage(analysis, lang);
  const bulletList = pack.valuePoints.map((p, idx) => `${idx + 1}. ${p}`).join('\n');
  const dashBullets = pack.valuePoints.map((p) => `• ${p}`).join('\n');
  const specsNote =
    input.workbenchMode === 'matrix' && input.factAnchors.coreSpecs.trim() && isZh
      ? `\n📌 核心事实锚点：${input.factAnchors.coreSpecs.trim()}`
      : '';

  if (platform.id === 'youtube') {
    const title = isZh
      ? `${productName}怎么选不踩坑？看懂这 ${pack.valuePoints.length} 个核心细节（${market.countryNameZh}实用视角）`
      : lang.startsWith('de')
        ? `${productName}: ${pack.valuePoints.length} sachliche Kriterien für dauerhaften Komfort`
        : lang.startsWith('ja')
          ? `失敗しない${productName}の選び方｜押さえたい${pack.valuePoints.length}つの基本ポイント`
          : lang.startsWith('fr')
            ? `Bien choisir ${productName} : ${pack.valuePoints.length} repères essentiels au quotidien`
            : lang.startsWith('ko')
              ? `${productName} 선택 전 꼭 확인할 ${pack.valuePoints.length}가지 핵심 기준`
              : `${productName}: ${pack.valuePoints.length} Practical Things to Check Before You Choose`;

    const chapters = isZh
      ? '00:00 常见选型困扰与开场\n00:25 核心卖点与材质细节拆解\n01:30 真实使用场景与配置建议\n02:30 选前核对清单与互动答疑'
      : lang.startsWith('de')
        ? '00:00 Typische Fragen aus der Praxis\n00:25 Materialien, Struktur und Details\n01:30 Einsatz im Alltag und Optionen\n02:30 Fazit und Entscheidungshilfe'
        : lang.startsWith('ja')
          ? '00:00 よくあるお悩みと導入\n00:25 素材・構造と確認ポイント\n01:30 日常シーンでの使い勝手\n02:30 まとめ・ご相談案内'
          : '00:00 The everyday problem most people run into\n00:25 Key build, material & performance points\n01:30 Matching options to your daily routine\n02:30 Practical checklist & next steps';

    const buildBody = (opening: string) =>
      [
        `[Opening Hook / 0-15s]\n${pack.problemHook}`,
        opening,
        `[Key Highlights]\n${bulletList}${specsNote}`,
        `[Suggested Chapters]\n${chapters}`,
        pack.closingLine,
        `${pack.subscribePrompt}\n${pack.commentPrompt}`
      ].join('\n\n');

    return {
      title,
      body: buildBody(pack.naturalOpening),
      variants: {
        professional: buildBody(pack.professionalOpening),
        natural: buildBody(pack.naturalOpening),
        creative: buildBody(pack.creativeOpening)
      },
      extras: {
        hook3s: pack.problemHook,
        seoKeywords: pack.seoKeywords,
        commentPrompt: pack.commentPrompt
      },
      platformNoteZh: '按 YouTube 搜索与留存逻辑重构：前 15 秒核心收益 Hook + 结构化描述栏 + 建议章节 + 订阅/评论引导 + SEO 关键词。'
    };
  }

  if (platform.id === 'x') {
    const isThread = contentTypeId === 'thread';
    const title = isThread
      ? `1/5 ${pack.problemHook}`
      : pack.problemHook;

    if (isThread) {
      const tweets = [
        `1/5 ${pack.problemHook}`,
        `2/5 ${pack.professionalOpening}`,
        `3/5 ${pack.valuePoints[0] ? `Key point #1: ${pack.valuePoints[0]}` : pack.naturalOpening}\n\n${pack.valuePoints[1] ? `Key point #2: ${pack.valuePoints[1]}` : ''}`.trim(),
        `4/5 ${pack.valuePoints[2] ? `What brings it together: ${pack.valuePoints[2]}` : pack.closingLine}\n\n${pack.closingLine}`,
        `5/5 ${cta}\n\n${pack.commentPrompt}`
      ];
      const threadText = tweets.join('\n\n---\n\n');
      return {
        title,
        body: threadText,
        variants: {
          professional: [
            `1/5 ${pack.professionalOpening}`,
            `2/5 ${pack.valuePoints[0] || ''}`,
            `3/5 ${pack.valuePoints[1] || ''}`,
            `4/5 ${pack.valuePoints[2] || pack.closingLine}`,
            `5/5 ${cta}`
          ].join('\n\n---\n\n'),
          natural: threadText,
          creative: [
            `1/5 ${pack.creativeOpening}`,
            `2/5 ${pack.problemHook}`,
            `3/5 ${dashBullets}`,
            `4/5 ${pack.closingLine}`,
            `5/5 ${pack.commentPrompt} ${cta}`
          ].join('\n\n---\n\n')
        },
        extras: {
          threadTweets: tweets,
          commentPrompt: pack.commentPrompt
        },
        platformNoteZh: '采用 X 平台 5 条 Thread 连续长推文结构，首条抛出高密度判断，中间每条拆解一个要点，尾条克制收口并仅配 1-2 个标签。'
      };
    }

    const singleNatural = `${pack.problemHook}\n\n${pack.valuePoints.slice(0, 2).map((p) => `- ${p}`).join('\n')}\n\n${pack.commentPrompt}`;
    const singlePro = `${pack.professionalOpening}\n\n${pack.valuePoints.slice(0, 2).map((p) => `- ${p}`).join('\n')}\n\n${cta}`;
    const singleCreative = `${pack.creativeOpening}\n\n${pack.valuePoints[0] || ''}\n\n${pack.commentPrompt}`;

    return {
      title,
      body: singleNatural,
      variants: {
        professional: singlePro,
        natural: singleNatural,
        creative: singleCreative
      },
      extras: {
        commentPrompt: pack.commentPrompt
      },
      platformNoteZh: '采用 X 单条高密度短推结构：首句即观点，短行留白直给要点，克制控制在 1-2 个标签避免营销号观感。'
    };
  }

  if (platform.id === 'tiktok') {
    const title = isZh
      ? `${pack.problemHook.slice(0, 42)}`
      : `${pack.problemHook}`;
    const sceneLabel = isZh ? '【画面建议】实景特写 + 使用前后直观细节对比' : '[Visual Cue] Close-up real-use shot & tactile detail demonstration';
    const buildScript = (opening: string) =>
      [
        `[0-3s Hook]\n${pack.problemHook}`,
        `${sceneLabel}`,
        `[3-30s Spoken Script]\n${opening}\n\n${pack.valuePoints.slice(0, 3).map((p, i) => `(${i + 1}) ${p}`).join('\n')}`,
        `[30-40s Wrap-up]\n${pack.closingLine}\n${pack.commentPrompt}`
      ].join('\n\n');

    return {
      title,
      body: buildScript(pack.naturalOpening),
      variants: {
        professional: buildScript(pack.professionalOpening),
        natural: buildScript(pack.naturalOpening),
        creative: buildScript(pack.creativeOpening)
      },
      extras: {
        hook3s: pack.problemHook,
        commentPrompt: pack.commentPrompt
      },
      platformNoteZh: '按 TikTok 短视频节奏设计：前 3 秒痛点截停 Hook + 画面提示 + 30-40 秒短句口播 + 评论区互动引导。'
    };
  }

  if (platform.id === 'instagram') {
    if (contentTypeId === 'carousel') {
      const slides = [
        `Slide 1 (Cover): ${pack.creativeOpening}`,
        `Slide 2 (Pain & Context): ${pack.problemHook}`,
        `Slide 3 (Detail #1): ${pack.valuePoints[0] || pack.naturalOpening}`,
        `Slide 4 (Detail #2 & #3): ${pack.valuePoints.slice(1, 3).join(' · ') || pack.closingLine}`,
        `Slide 5 (Takeaway & CTA): ${pack.closingLine} — ${cta}`
      ];
      const carouselBody = slides.join('\n\n');
      return {
        title: slides[0],
        body: carouselBody,
        variants: {
          professional: [
            `Slide 1: ${pack.professionalOpening}`,
            `Slide 2: ${pack.valuePoints[0] || ''}`,
            `Slide 3: ${pack.valuePoints[1] || ''}`,
            `Slide 4: ${pack.valuePoints[2] || pack.closingLine}`,
            `Slide 5: ${cta}`
          ].join('\n\n'),
          natural: carouselBody,
          creative: [
            `Slide 1: ${pack.problemHook}`,
            `Slide 2: ${pack.creativeOpening}`,
            `Slide 3: ${dashBullets}`,
            `Slide 4: ${pack.closingLine}`,
            `Slide 5: ${pack.commentPrompt} | ${cta}`
          ].join('\n\n')
        },
        extras: {
          carouselSlides: slides,
          commentPrompt: pack.commentPrompt
        },
        platformNoteZh: '按 Instagram Carousel 5 页轮播逐页拆解：封面钩子 → 痛点背景 → 核心细节展开 → 尾页收藏与转化 CTA。'
      };
    }

    if (contentTypeId === 'story') {
      const frames = [
        `Frame 1 (Poll / Hook): ${pack.problemHook}`,
        `Frame 2 (Visual Focus): ${pack.valuePoints.slice(0, 2).join(' • ')}`,
        `Frame 3 (Reply Sticker): ${cta}`
      ];
      const storyBody = frames.join('\n\n');
      return {
        title: frames[0],
        body: storyBody,
        variants: {
          professional: `Frame 1: ${pack.professionalOpening}\n\nFrame 2: ${pack.valuePoints[0] || ''}\n\nFrame 3: ${cta}`,
          natural: storyBody,
          creative: `Frame 1: ${pack.creativeOpening}\n\nFrame 2: ${pack.valuePoints.slice(0, 2).join(' · ')}\n\nFrame 3: ${pack.commentPrompt}`
        },
        extras: {
          carouselSlides: frames,
          commentPrompt: pack.commentPrompt
        },
        platformNoteZh: '按 Instagram Story 3 帧轻量互动设计，适配投票贴纸与私信快速回复，节奏轻快无压迫感。'
      };
    }

    const buildIg = (opening: string) =>
      [pack.problemHook, opening, dashBullets, pack.closingLine, pack.commentPrompt].join('\n\n');

    return {
      title: pack.problemHook,
      body: buildIg(pack.naturalOpening),
      variants: {
        professional: buildIg(pack.professionalOpening),
        natural: buildIg(pack.naturalOpening),
        creative: buildIg(pack.creativeOpening)
      },
      extras: {
        commentPrompt: pack.commentPrompt
      },
      platformNoteZh:
        contentTypeId === 'reels'
          ? '按 Instagram Reels 视觉短配文结构优化：首行折叠前抓住兴趣 + 精简生活要点 + 收藏/互动引导。'
          : '按 Instagram Feed 生活美学图文排版：首句定调 + 清爽分段留白 + 克制精准标签。'
    };
  }

  if (platform.id === 'linkedin') {
    const buildLi = (opening: string) =>
      [
        opening,
        pack.problemHook,
        dashBullets + specsNote,
        pack.closingLine,
        pack.commentPrompt
      ].join('\n\n');
    return {
      title: pack.professionalOpening,
      body: buildLi(pack.professionalOpening),
      variants: {
        professional: buildLi(pack.professionalOpening),
        natural: buildLi(pack.naturalOpening),
        creative: buildLi(pack.creativeOpening)
      },
      extras: {
        commentPrompt: pack.commentPrompt
      },
      platformNoteZh: '按 LinkedIn B2B 专业表达重构：前两行亮明专业判断 + 条理化交付/规格要点 + 低压力商务交流 CTA。'
    };
  }

  if (platform.id === 'douyin') {
    const shortTitle = isZh
      ? `${productName.slice(0, 12)}别乱选！这 ${pack.valuePoints.length} 个细节决定每天体验`
      : `${productName}: ${pack.valuePoints.length} Key Details to Check First`;
    const buildDouyin = (opening: string) =>
      [
        `【3秒开场钩子】\n${pack.problemHook}`,
        `【口播正文】\n${opening}\n\n${pack.valuePoints.map((p, i) => `第${i + 1}点：${p}`).join('\n')}${specsNote}\n\n${pack.closingLine}`,
        `【视频简介】\n${productName}实用选型参考，关注不踩坑。`,
        `【评论区互动】\n${pack.commentPrompt}`
      ].join('\n\n');

    return {
      title: shortTitle,
      body: buildDouyin(pack.naturalOpening),
      variants: {
        professional: buildDouyin(pack.professionalOpening),
        natural: buildDouyin(pack.naturalOpening),
        creative: buildDouyin(pack.creativeOpening)
      },
      extras: {
        hook3s: pack.problemHook,
        commentPrompt: pack.commentPrompt
      },
      platformNoteZh: '按抖音强节奏口播模板构建：25 字内直击痛点标题 + 3 秒黄金钩子 + 短句分段口播 + 简介与评论区互动。'
    };
  }

  if (platform.id === 'wechat_channels') {
    const title = isZh
      ? `实话讲清楚：选${productName.slice(0, 10)}，重点盯住这 ${pack.valuePoints.length} 件事`
      : `Practical Guide to ${productName}: ${pack.valuePoints.length} Details Worth Checking`;
    const buildWxc = (opening: string) =>
      [
        `【视频简介】\n围绕${productName}的真实使用体验与实用选型要点，帮家人和团队少走弯路。`,
        `【稳健口播稿】\n${opening}\n\n${pack.problemHook}\n\n${pack.valuePoints.map((p, i) => `第一二三四`[i] ? `第${['一', '二', '三', '四'][i]}，${p}` : `${i + 1}. ${p}`).join('\n')}${specsNote}\n\n${pack.closingLine}`,
        `【社交转发引导】\n${pack.sharePrompt}`,
        `【评论区交流】\n${pack.commentPrompt}`
      ].join('\n\n');

    return {
      title,
      body: buildWxc(pack.professionalOpening),
      variants: {
        professional: buildWxc(pack.professionalOpening),
        natural: buildWxc(pack.naturalOpening),
        creative: buildWxc(pack.creativeOpening)
      },
      extras: {
        sharePrompt: pack.sharePrompt,
        commentPrompt: pack.commentPrompt
      },
      platformNoteZh: '按微信视频号熟人信任与私域传播逻辑编写：体面标题 + 沉稳口播 + 专属转发家人/同事引导 + 理性评论互动。'
    };
  }

  // Xiaohongshu (supports all 7 content types!)
  const xhsTypePrefix: Record<string, { titleTag: string; opener: string; emojis: string[] }> = {
    experience: {
      titleTag: '真实功课｜',
      opener: isZh ? '整理了一份偏务实的使用与选购笔记，没有浮夸话术，直接看核心感受：' : 'Practical everyday notes without sales fluff:',
      emojis: ['📝', '✨', '🏡', '💡']
    },
    review: {
      titleTag: '客观拆解｜',
      opener: isZh ? '按大家最关心的几个维度把核心体验拆开看，帮正在纠结的朋友快速对照：' : 'Objective breakdown across the details that matter daily:',
      emojis: ['🔍', '✅', '📌', '⚖️']
    },
    pitfall: {
      titleTag: '避坑清单｜',
      opener: isZh ? '选之前真别只看表面宣传！下面这几点提前核对清楚，后面能省很多心：' : 'Check these key details before deciding to avoid common regrets:',
      emojis: ['⚠️', '✅', '📌', '💬']
    },
    tutorial: {
      titleTag: '干货步骤｜',
      opener: isZh ? '把选型和判断思路整理成拿来就能照做的几步，新手也能一次看懂：' : 'Step-by-step practical checklist you can apply directly:',
      emojis: ['📋', '1️⃣', '2️⃣', '3️⃣']
    },
    recommendation: {
      titleTag: '实用分享｜',
      opener: isZh ? '如果你平时也被同类痛点困扰，这类注重细节和实用性的配置值得放进备选清单：' : 'Worth adding to your shortlist if these daily details matter to you:',
      emojis: ['🌿', '✨', '📌', '🤍']
    },
    renovation_case: {
      titleTag: '空间案例｜',
      opener: isZh ? '结合实际居住采光、隔音和尺寸贴合需求，看看这套配置是怎么兼顾颜值与舒适的：' : 'Real living-space considerations balancing light, quiet, and fit:',
      emojis: ['🏠', '☀️', '🔇', '📐']
    },
    industry_knowledge: {
      titleTag: '行业科普｜',
      opener: isZh ? '平时做功课总看到一堆专业词？今天用大白话讲清楚它们到底怎么影响日常体验：' : 'Translating technical specs into clear everyday outcomes:',
      emojis: ['📖', '🧠', '✅', '💡']
    }
  };
  const xhsCfg = xhsTypePrefix[contentTypeId] || xhsTypePrefix.pitfall;
  const xhsTitle = isZh
    ? `${xhsCfg.titleTag}${productName.slice(0, 10)}怎么选不踩雷`.slice(0, 20)
    : `${productName}: Practical Checklist`;

  const buildXhs = (opening: string) =>
    [
      `${xhsCfg.emojis[0]} ${pack.problemHook}`,
      `${xhsCfg.opener}\n${opening}`,
      pack.valuePoints
        .map((p, idx) => `${['✅', '📌', '✨', '💡'][idx % 4]} ${p}`)
        .join('\n\n') + specsNote,
      `${xhsCfg.emojis[3]} ${pack.closingLine}`,
      `💬 ${pack.commentPrompt}`
    ].join('\n\n');

  return {
    title: xhsTitle,
    body: buildXhs(pack.naturalOpening),
    variants: {
      professional: buildXhs(pack.professionalOpening),
      natural: buildXhs(pack.naturalOpening),
      creative: buildXhs(pack.creativeOpening)
    },
    extras: {
      emojiSuggestions: xhsCfg.emojis,
      commentPrompt: pack.commentPrompt
    },
    platformNoteZh: `按小红书「${getPlatformContentTypeLabel(platform, contentTypeId)}」结构编写：20 字内搜索标题 + 生活场景共鸣 + 手机端清爽分段与克制 Emoji，严禁虚构亲测与硬广腔。`
  };
}

export function generateLocalCopyItem(params: {
  batchId: string;
  input: WorkbenchInput;
  market: MarketConfig;
  platform: PlatformConfig;
  customGlossary?: GlossaryTerm[];
  variationSeed?: number;
}): CopyResultItem {
  const { batchId, input, market, platform, customGlossary = [], variationSeed = 0 } = params;
  const analysis = analyzeSourceContent(input, customGlossary);
  const langCode = resolveLanguageCode(market, input.marketLanguageOverrides, platform.id);
  const langLabel = getLanguageLabel(langCode);
  const contentTypeId = input.platformContentTypes[platform.id] || platform.defaultContentType;
  const contentTypeLabel = getPlatformContentTypeLabel(platform, contentTypeId);

  const seed =
    stableHash(`${input.sourceContent}|${market.id}|${platform.id}|${langCode}|${contentTypeId}|${input.expressionStyle}`) +
    variationSeed;

  const pack = buildLocalizedPack(analysis, market, platform, langCode, input, seed);
  const cta = selectCtaFromLibrary(
    langCode,
    market.id,
    platform.id,
    input.contentGoal || '产品推广',
    seed
  );

  const formatted = buildPlatformFormattedCopy({
    pack,
    cta,
    analysis,
    market,
    platform,
    lang: langCode,
    contentTypeId,
    input
  });

  // Honest offline multilingual boundary disclosure (Decision Q3 Option A)
  const untranslatedNotes: string[] = [];
  if (!langCode.startsWith('zh-') && analysis.unmatchedCustomClauses.length > 0) {
    untranslatedNotes.push(
      `本地规则引擎已用目标语言完成市场骨架、行业术语、Hook 与 CTA 重构；以下原文定制长句未在离线词库中命中，建议手动微调或切换 AI 模式深度润色：${analysis.unmatchedCustomClauses
        .slice(0, 2)
        .map((c) => `「${c}」`)
        .join('、')}`
    );
  }

  // Natural idiomatic Chinese back-explanation (meaning-first, reflecting actual market+platform adaptation!)
  const chineseTranslation = langCode.startsWith('zh-')
    ? `【中文版本要点概述】面向${market.countryNameZh}的${platform.nameZh}（${contentTypeLabel}）：先以真实场景痛点切入，分点呈现「${pack.valuePointsZh.slice(0, 3).join('；')}」，最后以克制自然的互动或收藏引导收尾。`
    : `【自然中文意译】面向${market.countryNameZh}受众的${platform.nameZh}（${contentTypeLabel}）发布内容：开头切入${
        market.id === 'de'
          ? '理性选型与结构耐用关注点'
          : market.id === 'jp'
            ? '静谧日常与细腻贴心体验'
            : market.id === 'sg'
              ? '热带气候、冷气房与临街实用痛点'
              : market.id === 'fr'
                ? '空间光影美学与日常舒适平衡'
                : '具体生活困扰与清晰实用收益'
      }，主体围绕${analysis.productLabelZh}展开三大核心价值——${pack.valuePointsZh
        .slice(0, 3)
        .map((s, i) => `（${i + 1}）${s}`)
        .join('')}；结尾自然引导受众查看规格、收藏对比或在评论区交流具体需求。`;

  const breakdown: LocalizationBreakdown = {
    hookWhy: `${market.countryNameZh}市场在 ${platform.nameZh} 上需快速建立相关性：因此用「${
      market.id === 'de'
        ? '客观实用标准与去浮夸视角'
        : market.id === 'jp'
          ? '日常舒适画面与礼貌共鸣'
          : market.id === 'sg'
            ? '热带城市生活痛点与实用升级'
            : market.id === 'cn'
              ? '接地气生活避坑与痛点共鸣'
              : '问题解决与结果前置'
    }」取代原文平铺直叙的品牌自述。`,
    toneWhy: `${pack.toneSummaryZh}，同时结合你设定的「${input.expressionStyle || '专业可信'}」风格与「${
      input.creativityLevel === 'conservative'
        ? '保守（严守原意）'
        : input.creativityLevel === 'creative'
          ? '创意（重构角度不虚构事实）'
          : '平衡（优化叙事）'
    }」边界。`,
    sellingPointWhy: `${pack.marketFocusZh}，所以将原文中的「${pack.valuePointsZh.slice(0, 2).join('、')}」前置为最先呈现的决策依据。`,
    ctaWhy: `配合「${input.contentGoal || '产品推广'}」目标与${market.countryNameZh}买家决策习惯，采用低压力、贴合 ${platform.nameZh} 交互习惯的行动引导，避免生硬催单。`,
    diffFromSource: `相较原始内容：保留了真实产品核心卖点且未虚构任何参数/好评，彻底重构了开头切入角度、${platform.nameZh}原生排版结构（${contentTypeLabel}）与${langLabel}地道表达。`
  };

  const localizationReason = [
    `• 开头策略：${breakdown.hookWhy}`,
    `• 表达语气：${breakdown.toneWhy}`,
    `• 卖点排序：${breakdown.sellingPointWhy}`,
    `• 行动引导：${breakdown.ctaWhy}`,
    `• 相对原文改动：${breakdown.diffFromSource}`
  ].join('\n');

  // Choose initial active variant based on style/creativity
  const activeVariant =
    input.expressionStyle === '专业可信' || input.creativityLevel === 'conservative'
      ? 'professional'
      : input.creativityLevel === 'creative' || input.expressionStyle === '直接有冲击力'
        ? 'creative'
        : 'natural';

  const now = new Date().toISOString();
  return {
    id: `copy_${market.id}_${platform.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    batchId,
    createdAt: now,
    updatedAt: now,
    engineSource: 'local',
    market: market.regionNameZh,
    marketId: market.id,
    country: market.countryNameZh,
    platform: platform.nameZh,
    platformId: platform.id,
    language: langCode,
    languageLabel: langLabel,
    content_type: contentTypeLabel,
    title: formatted.title,
    body: formatted.variants[activeVariant],
    cta,
    hashtags: pack.hashtags,
    chinese_translation: chineseTranslation,
    localization_reason: localizationReason,
    localization_breakdown: breakdown,
    variants: formatted.variants,
    activeVariant,
    platformExtras: formatted.extras,
    untranslatedNotes: untranslatedNotes.length > 0 ? untranslatedNotes : undefined,
    isEdited: false,
    industryId: analysis.resolvedIndustryId,
    industryMarketingMode: input.industryMarketingMode
  };
}
