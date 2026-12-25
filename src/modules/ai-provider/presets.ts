import type { AiConfig, AiProviderPreset } from '../../types';

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: 'openrouter',
    name: 'OpenRouter（推荐 · 原生支持浏览器 CORS）',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-haiku', 'google/gemini-2.0-flash-001', 'deepseek/deepseek-chat'],
    corsNoteZh: '支持浏览器端直接发起请求，聚合多家主流模型，适合纯前端 BYOK 使用。'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek 官方 API',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    corsNoteZh: '兼容 OpenAI 格式，中文与跨语言改写性价比高；如遇网络环境 CORS 限制可改用兼容网关。'
  },
  {
    id: 'openai',
    name: 'OpenAI 官方 API',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o'],
    corsNoteZh: 'OpenAI 官方支持浏览器带 Key 直连（请仅在个人可信设备使用，切勿在公用电脑保存 Key）。'
  },
  {
    id: 'siliconflow',
    name: 'SiliconFlow（硅基流动）',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen2.5-72B-Instruct',
    models: ['Qwen/Qwen2.5-72B-Instruct', 'deepseek-ai/DeepSeek-V3', 'Qwen/Qwen2.5-7B-Instruct'],
    corsNoteZh: '国内访问稳定，支持多种开源与商业兼容模型。'
  },
  {
    id: 'groq',
    name: 'Groq Cloud（高速推理）',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    corsNoteZh: '支持浏览器 CORS 直连且推理速度极快，适合欧美语言内容生成。'
  },
  {
    id: 'moonshot',
    name: 'Moonshot AI（Kimi）',
    baseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'moonshot-v1-8k',
    models: ['moonshot-v1-8k', 'moonshot-v1-32k'],
    corsNoteZh: '中文理解细腻自然；若浏览器遇到跨域拦截，可切换支持 CORS 的兼容网关地址。'
  },
  {
    id: 'custom',
    name: '自定义 OpenAI 兼容接口 / 个人中转',
    baseUrl: '',
    defaultModel: 'gpt-4o-mini',
    models: [],
    corsNoteZh: '填写任意兼容 /chat/completions 且开启浏览器 CORS 允许头的服务地址。'
  }
];

export const DEFAULT_AI_CONFIG: AiConfig = {
  providerPresetId: 'openrouter',
  baseUrl: 'https://openrouter.ai/api/v1',
  apiKey: '',
  model: 'openai/gpt-4o-mini',
  temperature: 0.7,
  maxTokens: 1600,
  timeoutMs: 35000,
  enginePriority: 'local_first',
  concurrency: 2
};
