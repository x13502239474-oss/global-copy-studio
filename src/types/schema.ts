export type RegionId =
  | 'north_america'
  | 'europe'
  | 'east_asia'
  | 'southeast_asia'
  | 'other_intl';

export type RecommendationLevel = 'high' | 'medium' | 'contextual';

export interface LanguageOption {
  code: string;
  labelZh: string;
  nativeLabel: string;
}

export interface MarketStrategyEntry {
  id: string;
  expression: string;
  zhNote: string;
  language: string;
  scenario: string;
  recommendation: RecommendationLevel;
  avoidScenario: string;
}

export interface MarketConfig {
  id: string;
  regionId: RegionId;
  regionNameZh: string;
  countryNameZh: string;
  countryNameEn: string;
  flagCode: string;
  defaultLanguage: string;
  supportedLanguages: LanguageOption[];
  positioningZh: string;
  consumerPreferences: string[];
  communicationTraits: string[];
  expressionTendencies: string[];
  recommendedTone: string;
  preferredStructures: string[];
  commonVocabulary: string[];
  avoidExpressions: string[];
  recommendedCtas: string[];
  culturalNotes: string[];
  localLanguageNotes: string[];
  assumptionNoteZh: string;
  strategies: MarketStrategyEntry[];
  isCustom?: boolean;
}

export type PlatformCategory = 'overseas' | 'domestic';

export interface PlatformContentTypeOption {
  id: string;
  labelZh: string;
  descriptionZh: string;
}

export interface PlatformStructure {
  id: string;
  nameZh: string;
  hookPattern: string;
  bodyFlow: string;
  ctaPlacement: string;
  zhNote: string;
  language: string;
  scenario: string;
  recommendation: RecommendationLevel;
  avoidScenario: string;
}

export interface PlatformConfig {
  id: string;
  nameZh: string;
  nameEn: string;
  category: PlatformCategory;
  positioningZh: string;
  typicalAudience: string;
  recommendedFormats: string[];
  contentTypes: PlatformContentTypeOption[];
  defaultContentType: string;
  structureGuide: string[];
  hookRule: string;
  titleRule: string;
  bodyRule: string;
  painTransitionRule: string;
  valueDisplayRule: string;
  ctaRule: string;
  hashtagRule: string;
  wordCountGuide: string;
  formattingRules: string[];
  toneGuide: string;
  restrictions: string[];
  ruleConfigVersion: string;
  structures: PlatformStructure[];
}

export type IndustryModeId =
  | 'foreign_trade_home'
  | 'cross_border_beauty'
  | 'ai_saas'
  | 'personal_ip';

export interface IndustryMarketingMode {
  id: IndustryModeId;
  nameZh: string;
  subtitleZh: string;
  badgeZh: string;
  defaultIndustryId: string;
  defaultAudience: string;
  defaultGoal: string;
  defaultTone: string;
  focusDimensions: string[];
  proofAnchors: string[];
  ctaStyleZh: string;
  recommendedPlatforms: string[];
  recommendedMarkets: string[];
  sampleInputZh: string;
  promptDirectivesZh: string[];
  templatePackVersion: string;
}

export interface IndustryConfig {
  id: string;
  nameZh: string;
  nameEn: string;
  descriptionZh: string;
  marketingModeId?: IndustryModeId;
  coreValueAngles: string[];
  typicalPainPoints: string[];
  complianceCautions: string[];
}

export interface GlossaryTerm {
  id: string;
  industryId: string;
  zh: string;
  en: string;
  otherLanguages: Record<string, string>;
  definitionZh: string;
  scenario: string;
  recommendedExpression: string;
  avoidExpression: string;
  language: string;
  recommendation: RecommendationLevel;
  avoidScenario: string;
  isCustom?: boolean;
}

export interface HookTemplate {
  id: string;
  text: string;
  zhNote: string;
  language: string;
  marketIds: string[];
  platformIds: string[];
  industryIds: string[];
  style: string;
  scenario: string;
  recommendation: RecommendationLevel;
  avoidScenario: string;
}

export interface CtaTemplate {
  id: string;
  text: string;
  zhNote: string;
  language: string;
  marketIds: string[];
  platformIds: string[];
  goal: string;
  scenario: string;
  recommendation: RecommendationLevel;
  avoidScenario: string;
}

export interface ReplacementRule {
  id: string;
  badExpression: string;
  betterExpression: string;
  language: string;
  category: 'chinglish' | 'hype' | 'vague' | 'compliance' | 'tone';
  zhNote: string;
  scenario: string;
  recommendation: RecommendationLevel;
  avoidScenario: string;
}

export interface GlobalComparisonShowcase {
  id: string;
  industryId: string;
  industryModeId: IndustryModeId;
  titleZh: string;
  sellingPointZh: string;
  sourceDemoText: string;
  entries: {
    marketId: string;
    countryNameZh: string;
    platformId: string;
    platformNameZh: string;
    language: string;
    focusLabelZh: string;
    sampleCopy: string;
    zhMeaning: string;
    whyItWorksZh: string;
  }[];
  takeawayZh: string;
}

export interface SamplePromptPreset {
  id: string;
  labelZh: string;
  industryId: string;
  industryModeId?: IndustryModeId;
  content: string;
  brandName: string;
  audience: string;
  goal: string;
  style: string;
}

export type CreativityLevel = 'conservative' | 'balanced' | 'creative';
export type GenerationScope = 'all' | 'by_market' | 'by_platform' | 'selected_pairs';
export type EngineSource = 'local' | 'ai' | 'ai_fallback_local';
export type VariantKey = 'professional' | 'natural' | 'creative';
export type EnginePriority = 'local_first' | 'ai_default' | 'ai_when_online';

export interface FactAnchors {
  coreSpecs: string;
  targetScenes: string;
  brandPositioning: string;
  forbiddenClaims: string;
}

export interface WorkbenchInput {
  workbenchMode: 'quick' | 'matrix';
  industryMarketingMode: IndustryModeId | '';
  sourceContent: string;
  industryId: string;
  brandOrProductName: string;
  targetAudience: string;
  contentGoal: string;
  expressionStyle: string;
  creativityLevel: CreativityLevel;
  factAnchors: FactAnchors;
  selectedMarketIds: string[];
  marketLanguageOverrides: Record<string, string>;
  selectedPlatformIds: string[];
  platformContentTypes: Record<string, string>;
  generationScope: GenerationScope;
  focusMarketId: string;
  focusPlatformId: string;
  selectedPairs: string[];
}

export interface LocalizationBreakdown {
  hookWhy: string;
  toneWhy: string;
  sellingPointWhy: string;
  ctaWhy: string;
  diffFromSource: string;
}

export interface PlatformExtras {
  hook3s?: string;
  seoKeywords?: string[];
  threadTweets?: string[];
  carouselSlides?: string[];
  emojiSuggestions?: string[];
  commentPrompt?: string;
  sharePrompt?: string;
}

export interface CopyVariants {
  professional: string;
  natural: string;
  creative: string;
}

export interface CopyResultItem {
  id: string;
  batchId: string;
  createdAt: string;
  updatedAt: string;
  engineSource: EngineSource;
  fallbackReason?: string;
  market: string;
  marketId: string;
  country: string;
  platform: string;
  platformId: string;
  language: string;
  languageLabel: string;
  content_type: string;
  title: string;
  body: string;
  cta: string;
  hashtags: string[];
  chinese_translation: string;
  localization_reason: string;
  localization_breakdown: LocalizationBreakdown;
  variants: CopyVariants;
  activeVariant: VariantKey;
  platformExtras?: PlatformExtras;
  untranslatedNotes?: string[];
  isEdited?: boolean;
  industryId: string;
  industryMarketingMode?: IndustryModeId | '';
}

export interface GenerationBatch {
  id: string;
  createdAt: string;
  sourceContent: string;
  inputSnapshot: WorkbenchInput;
  marketCount: number;
  platformCount: number;
  resultCount: number;
  engineSummary: string;
  items: CopyResultItem[];
}

export interface CopyVersionSnapshot {
  savedAt: string;
  title: string;
  body: string;
  cta: string;
  hashtags: string[];
  note?: string;
}

export interface CollectionFolder {
  id: string;
  name: string;
  isDefault: boolean;
  createdAt: string;
}

export interface CollectionItem {
  id: string;
  folderId: string;
  savedAt: string;
  updatedAt: string;
  note: string;
  copy: CopyResultItem;
  versions: CopyVersionSnapshot[];
}

export interface AiConfig {
  providerPresetId: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
  enginePriority: EnginePriority;
  concurrency: number;
}

export interface AiProviderPreset {
  id: string;
  name: string;
  baseUrl: string;
  defaultModel: string;
  models: string[];
  corsNoteZh: string;
}

export interface AiDiagnosticResult {
  ok: boolean;
  statusCode?: number;
  errorType?: 'cors' | 'auth' | 'model_not_found' | 'rate_limit' | 'offline' | 'timeout' | 'invalid_response' | 'unknown';
  messageZh: string;
  suggestionZh: string;
  latencyMs?: number;
}

export type QualitySeverity = 'high' | 'medium' | 'low';

export interface QualityIssue {
  id: string;
  dimension:
    | 'grammar'
    | 'translationese'
    | 'repetition'
    | 'marketing_hype'
    | 'unverified_claim'
    | 'cta_clarity'
    | 'platform_fit'
    | 'language_convention';
  dimensionLabelZh: string;
  severity: QualitySeverity;
  excerpt: string;
  reasonZh: string;
  suggestionZh: string;
}

export interface QualityCheckReport {
  score: number;
  summaryZh: string;
  passedDimensions: string[];
  issues: QualityIssue[];
  disclaimerZh: string;
}

export interface CopyComparisonReport {
  leftLabel: string;
  rightLabel: string;
  titleDiffZh: string;
  logicDiffZh: string;
  audienceDiffZh: string;
  sellingPointDiffZh: string;
  ctaDiffZh: string;
  metrics: {
    leftLength: number;
    rightLength: number;
    leftHashtagCount: number;
    rightHashtagCount: number;
    sameLanguage: boolean;
    samePlatform: boolean;
    sameMarket: boolean;
  };
}

export interface BackupPayload {
  schemaVersion: '1.0';
  app: 'Global Copy Studio';
  exportedAt: string;
  scope: 'all' | 'folder';
  folderName?: string;
  folders: CollectionFolder[];
  collections: CollectionItem[];
  customGlossary: GlossaryTerm[];
  customMarkets: MarketConfig[];
}

export type ImportConflictStrategy = 'skip' | 'overwrite' | 'keep_both';

export interface ImportPreviewSummary {
  valid: boolean;
  errors: string[];
  folderCount: number;
  collectionCount: number;
  duplicateCollectionIds: string[];
  customGlossaryCount: number;
  customMarketCount: number;
  payload?: BackupPayload;
}

export type NavTabId =
  | 'workbench'
  | 'toolbox'
  | 'history'
  | 'collections'
  | 'knowledge'
  | 'settings'
  | 'guide';
