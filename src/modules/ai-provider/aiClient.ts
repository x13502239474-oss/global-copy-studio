import type {
  AiConfig,
  AiDiagnosticResult,
  CopyResultItem,
  GlossaryTerm,
  LocalizationBreakdown,
  MarketConfig,
  PlatformConfig,
  WorkbenchInput
} from '../../types';
import { getLanguageLabel, resolveLanguageCode } from '../market-adaptation/marketService';
import { getPlatformContentTypeLabel } from '../platform-adaptation/platformService';
import { analyzeSourceContent } from '../local-engine/analyzer';
import { buildCrossCulturalPrompt } from './promptBuilder';

export interface ParsedAiCopyPayload {
  market: string;
  country: string;
  platform: string;
  language: string;
  content_type: string;
  title: string;
  body: string;
  cta: string;
  hashtags: string[];
  chinese_translation: string;
  localization_reason: string;
  variants: {
    professional: string;
    natural: string;
    creative: string;
  };
}

export class AiRequestError extends Error {
  readonly diagnostic: AiDiagnosticResult;

  constructor(diagnostic: AiDiagnosticResult) {
    super(diagnostic.messageZh);
    this.name = 'AiRequestError';
    this.diagnostic = diagnostic;
  }
}

export function normalizeBaseUrl(rawUrl: string): string {
  return rawUrl.trim().replace(/\/+$/, '');
}

export function extractJsonFromModelText(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export function parseAndValidateAiPayload(rawText: string): ParsedAiCopyPayload {
  const jsonText = extractJsonFromModelText(rawText);
  let obj: Record<string, unknown>;
  try {
    obj = JSON.parse(jsonText) as Record<string, unknown>;
  } catch {
    throw new AiRequestError({
      ok: false,
      errorType: 'invalid_response',
      messageZh: 'AI 返回内容不是合法 JSON 格式，无法解析结构化文案。',
      suggestionZh: '可重试当前条目，或更换支持 JSON 输出稳定的模型（如 gpt-4o-mini / deepseek-chat），也可一键回退本地规则引擎。'
    });
  }

  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  const body = typeof obj.body === 'string' ? obj.body.trim() : '';
  const cta = typeof obj.cta === 'string' ? obj.cta.trim() : '';
  if (!title || !body) {
    throw new AiRequestError({
      ok: false,
      errorType: 'invalid_response',
      messageZh: 'AI 返回的 JSON 缺少必填字段（title 或 body）。',
      suggestionZh: '请检查最大输出 Token 是否过小，或切换到本地规则引擎兜底。'
    });
  }

  const rawVariants = (obj.variants && typeof obj.variants === 'object'
    ? (obj.variants as Record<string, unknown>)
    : {}) as Record<string, unknown>;

  const professional =
    typeof rawVariants.professional === 'string' && rawVariants.professional.trim()
      ? rawVariants.professional.trim()
      : body;
  const natural =
    typeof rawVariants.natural === 'string' && rawVariants.natural.trim()
      ? rawVariants.natural.trim()
      : body;
  const creative =
    typeof rawVariants.creative === 'string' && rawVariants.creative.trim()
      ? rawVariants.creative.trim()
      : body;

  const hashtags = Array.isArray(obj.hashtags)
    ? obj.hashtags
        .map((h) => String(h).trim())
        .filter(Boolean)
        .map((h) => (h.startsWith('#') ? h : `#${h}`))
    : [];

  return {
    market: typeof obj.market === 'string' ? obj.market.trim() : '',
    country: typeof obj.country === 'string' ? obj.country.trim() : '',
    platform: typeof obj.platform === 'string' ? obj.platform.trim() : '',
    language: typeof obj.language === 'string' ? obj.language.trim() : '',
    content_type: typeof obj.content_type === 'string' ? obj.content_type.trim() : '',
    title,
    body,
    cta,
    hashtags,
    chinese_translation:
      typeof obj.chinese_translation === 'string' && obj.chinese_translation.trim()
        ? obj.chinese_translation.trim()
        : 'AI 未返回中文对照，建议人工快速复核或点击重新生成。',
    localization_reason:
      typeof obj.localization_reason === 'string' && obj.localization_reason.trim()
        ? obj.localization_reason.trim()
        : 'AI 已根据目标市场与平台特点完成跨文化改写。',
    variants: { professional, natural, creative }
  };
}

export function classifyFetchError(err: unknown, statusCode?: number, bodyDetail?: string): AiDiagnosticResult {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      errorType: 'offline',
      messageZh: '当前设备处于离线状态，无法访问外部 AI API。',
      suggestionZh: '已可直接使用「本地规则引擎」完全离线生成文案，联网后再启用 AI 精修。'
    };
  }

  if (statusCode === 401 || statusCode === 403) {
    return {
      ok: false,
      statusCode,
      errorType: 'auth',
      messageZh: `鉴权失败（HTTP ${statusCode}）：API Key 无效、已过期或无权限访问该接口。`,
      suggestionZh: '请检查 API Key 是否粘贴完整（注意不要多出空格），并确认服务商账户余额与模型权限。'
    };
  }

  if (statusCode === 404) {
    return {
      ok: false,
      statusCode,
      errorType: 'model_not_found',
      messageZh: '接口地址或模型名称不存在（HTTP 404）。',
      suggestionZh: '请检查 API Base URL（通常需包含 /v1）以及 Model 名称是否与服务商文档完全一致。'
    };
  }

  if (statusCode === 429) {
    return {
      ok: false,
      statusCode,
      errorType: 'rate_limit',
      messageZh: '请求触发限流或账户额度不足（HTTP 429）。',
      suggestionZh: '建议调低批量并发数为 1，稍候重试，或先切换回本地规则引擎继续生成。'
    };
  }

  if (statusCode && statusCode >= 400) {
    return {
      ok: false,
      statusCode,
      errorType: 'unknown',
      messageZh: `服务商返回异常（HTTP ${statusCode}）${bodyDetail ? `：${bodyDetail.slice(0, 140)}` : ''}`,
      suggestionZh: '请检查模型参数设置（如 Temperature / Max Tokens），或尝试切换其他模型。'
    };
  }

  if (err instanceof Error && err.name === 'AbortError') {
    return {
      ok: false,
      errorType: 'timeout',
      messageZh: '请求超时或已被手动取消。',
      suggestionZh: '可在 API 设置中适当调大超时时间，或降低单次生成的并发数。'
    };
  }

  // Browser TypeError: Failed to fetch when online almost always means CORS restriction or DNS/TLS failure
  if (err instanceof TypeError) {
    return {
      ok: false,
      errorType: 'cors',
      messageZh: '浏览器网络请求被拦截（极大概率为目标 API 未开放浏览器 CORS 跨域访问，或 Base URL 无法连通）。',
      suggestionZh:
        '由于本工具坚持纯前端零服务器原则，不会经由开发者代理转发密钥。请选用原生支持浏览器 CORS 的服务商（如 OpenRouter、OpenAI、Groq），或使用你自己部署并开启 CORS 响应头的个人兼容网关。'
    };
  }

  return {
    ok: false,
    errorType: 'unknown',
    messageZh: `调用 AI 接口失败：${err instanceof Error ? err.message : '未知错误'}`,
    suggestionZh: '请检查网络与接口配置，或直接切换本地规则引擎离线生成。'
  };
}

async function callChatCompletion(
  config: AiConfig,
  messages: { role: 'system' | 'user'; content: string }[],
  maxTokensOverride?: number,
  externalSignal?: AbortSignal
): Promise<{ content: string; latencyMs: number }> {
  if (!config.baseUrl.trim() || !config.apiKey.trim() || !config.model.trim()) {
    throw new AiRequestError({
      ok: false,
      errorType: 'auth',
      messageZh: 'API Base URL、API Key 或 Model 尚未填写完整。',
      suggestionZh: '请先在「API 设置」页填写完整配置并点击测试连接。'
    });
  }

  const endpoint = `${normalizeBaseUrl(config.baseUrl)}/chat/completions`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), Math.max(5000, config.timeoutMs || 35000));

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw new AiRequestError(classifyFetchError(Object.assign(new Error('Aborted'), { name: 'AbortError' })));
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const start = Date.now();
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey.trim()}`
      },
      body: JSON.stringify({
        model: config.model.trim(),
        temperature: Number.isFinite(config.temperature) ? config.temperature : 0.7,
        max_tokens: maxTokensOverride ?? (config.maxTokens || 1600),
        messages
      }),
      signal: controller.signal
    });

    if (!res.ok) {
      let detail = '';
      try {
        const errJson = (await res.json()) as { error?: { message?: string }; message?: string };
        detail = errJson?.error?.message || errJson?.message || '';
      } catch {
        detail = await res.text().catch(() => '');
      }
      throw new AiRequestError(classifyFetchError(null, res.status, detail));
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new AiRequestError({
        ok: false,
        errorType: 'invalid_response',
        messageZh: '接口返回成功但未包含有效文本内容。',
        suggestionZh: '请确认所选模型支持标准 OpenAI Chat Completions 响应格式。'
      });
    }

    return { content, latencyMs: Date.now() - start };
  } catch (err) {
    if (err instanceof AiRequestError) throw err;
    throw new AiRequestError(classifyFetchError(err));
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function testAiConnection(config: AiConfig): Promise<AiDiagnosticResult> {
  try {
    const { latencyMs } = await callChatCompletion(
      config,
      [
        { role: 'system', content: 'Reply with OK.' },
        { role: 'user', content: 'Ping' }
      ],
      16
    );
    return {
      ok: true,
      latencyMs,
      messageZh: `连接成功！模型 ${config.model} 响应正常（耗时 ${latencyMs} ms）。`,
      suggestionZh: '浏览器可直连该接口，你可以按需选择「默认使用 AI」或「仅在联网时使用 AI」。'
    };
  } catch (err) {
    if (err instanceof AiRequestError) {
      return err.diagnostic;
    }
    return classifyFetchError(err);
  }
}

function parseLocalizationBreakdown(reasonText: string): LocalizationBreakdown {
  const lines = reasonText
    .split(/\n+/)
    .map((l) => l.replace(/^[•\-*\d.①②③④⑤、\s]+/, '').trim())
    .filter(Boolean);
  return {
    hookWhy: lines[0] || '根据目标市场和平台前 3 秒注意力规律重新组织开场。',
    toneWhy: lines[1] || '采用符合目标地区受众习惯的自然地道语气。',
    sellingPointWhy: lines[2] || '优先突出当地决策者最关注的核心卖点与场景体验。',
    ctaWhy: lines[3] || '采用匹配该市场信任节奏与平台互动方式的行动引导。',
    diffFromSource: lines[4] || '保留原始真实卖点，重构表达角度、语言风格与平台原生格式。'
  };
}

export async function generateAiCopyItem(params: {
  batchId: string;
  config: AiConfig;
  input: WorkbenchInput;
  market: MarketConfig;
  platform: PlatformConfig;
  customGlossary?: GlossaryTerm[];
  signal?: AbortSignal;
}): Promise<CopyResultItem> {
  const { batchId, config, input, market, platform, customGlossary = [], signal } = params;
  const { systemPrompt, userPrompt } = buildCrossCulturalPrompt({
    input,
    market,
    platform,
    customGlossary
  });

  const { content } = await callChatCompletion(
    config,
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    config.maxTokens,
    signal
  );

  const parsed = parseAndValidateAiPayload(content);
  const langCode = resolveLanguageCode(market, input.marketLanguageOverrides, platform.id);
  const langLabel = getLanguageLabel(langCode);
  const contentTypeId = input.platformContentTypes[platform.id] || platform.defaultContentType;
  const contentTypeLabel = parsed.content_type || getPlatformContentTypeLabel(platform, contentTypeId);
  const analysis = analyzeSourceContent(input, customGlossary);
  const now = new Date().toISOString();

  return {
    id: `ai_${market.id}_${platform.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    batchId,
    createdAt: now,
    updatedAt: now,
    engineSource: 'ai',
    market: parsed.market || market.regionNameZh,
    marketId: market.id,
    country: parsed.country || market.countryNameZh,
    platform: parsed.platform || platform.nameZh,
    platformId: platform.id,
    language: langCode,
    languageLabel: langLabel,
    content_type: contentTypeLabel,
    title: parsed.title,
    body: parsed.body,
    cta: parsed.cta,
    hashtags: parsed.hashtags,
    chinese_translation: parsed.chinese_translation,
    localization_reason: parsed.localization_reason,
    localization_breakdown: parseLocalizationBreakdown(parsed.localization_reason),
    variants: parsed.variants,
    activeVariant: 'natural',
    isEdited: false,
    industryId: analysis.resolvedIndustryId,
    industryMarketingMode: input.industryMarketingMode
  };
}
