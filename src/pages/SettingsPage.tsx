import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  PlugZap,
  Save,
  ShieldAlert,
  Trash2
} from 'lucide-react';
import type { AiConfig, AiDiagnosticResult, EnginePriority } from '../types';
import { AI_PROVIDER_PRESETS } from '../modules/ai-provider/presets';
import { testAiConnection } from '../modules/ai-provider/aiClient';
import { maskApiKey } from '../services/storage/preferences';

interface SettingsPageProps {
  aiConfig: AiConfig;
  isOnline: boolean;
  onSaveConfig: (config: AiConfig) => void;
  onClearConfig: () => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function SettingsPage({
  aiConfig,
  isOnline,
  onSaveConfig,
  onClearConfig,
  onNotify
}: SettingsPageProps) {
  const [draft, setDraft] = useState<AiConfig>(aiConfig);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [diagnostic, setDiagnostic] = useState<AiDiagnosticResult | null>(null);

  const selectedPreset =
    AI_PROVIDER_PRESETS.find((p) => p.id === draft.providerPresetId) || AI_PROVIDER_PRESETS[0];

  const handleSelectPreset = (presetId: string) => {
    const preset = AI_PROVIDER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setDraft((prev) => ({
      ...prev,
      providerPresetId: preset.id,
      baseUrl: preset.baseUrl || prev.baseUrl,
      model: preset.defaultModel || prev.model
    }));
    setDiagnostic(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setDiagnostic(null);
    const result = await testAiConnection(draft);
    setDiagnostic(result);
    setTesting(false);
    onNotify(result.ok ? 'API 连接测试通过' : 'API 连接测试未通过，请查看下方诊断说明', result.ok ? 'success' : 'warning');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(draft);
    onNotify('AI 接口与引擎偏好已保存到本地浏览器', 'success');
  };

  const handleDelete = () => {
    onClearConfig();
    setDraft({
      ...draft,
      apiKey: '',
      enginePriority: 'local_first'
    });
    setDiagnostic(null);
    onNotify('已清除本地保存的 API Key 与相关配置', 'info');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          AI 接口与双引擎设置（BYOK）
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          不配置 API 即可完整免费离线使用本地规则引擎；若需更强的自由多语跨文化改写，可在此接入兼容 OpenAI 格式的自有接口。
        </p>
      </div>

      {/* Mandatory Transparent Security Notice */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs leading-relaxed text-amber-950">
          <div className="font-semibold">本地密钥安全边界提醒（请务必知悉）</div>
          <p>
            1. 你的 API Key 默认仅保存在当前浏览器本地存储（localStorage）中，<strong>绝不会上传到开发者服务器，也绝不会被写入任何 JSON 导出备份或日志</strong>。
          </p>
          <p>
            2. 浏览器端本地存储无法提供服务端级别的硬件加密隔离，<strong>请勿在公用电脑、网吧或他人共享设备上保存敏感密钥</strong>；调用 AI 时请求将由浏览器直接发往你指定的服务商地址。
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="gcs-panel p-4 sm:p-6 space-y-5">
        {/* Engine Priority Selector */}
        <div className="space-y-2.5 border-b border-slate-100 pb-4">
          <h2 className="text-sm font-semibold text-slate-900">1. 双引擎调度优先级</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {(
              [
                {
                  id: 'local_first',
                  title: '优先使用本地引擎（默认）',
                  desc: '零成本、毫秒级、完全离线可用；需要时可在工作台单次点击「AI 精修生成」。'
                },
                {
                  id: 'ai_when_online',
                  title: '仅在联网时使用 AI',
                  desc: '联网且已配 Key 时走 AI 改写；断网时无感切换本地规则引擎不中断工作。'
                },
                {
                  id: 'ai_default',
                  title: '默认使用 AI 引擎',
                  desc: '每次生成优先调用自有 API，遇到限流或接口报错自动回退本地规则并明确标注。'
                }
              ] as { id: EnginePriority; title: string; desc: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDraft((p) => ({ ...p, enginePriority: opt.id }))}
                className={`text-left rounded-xl border p-3 transition-colors ${
                  draft.enginePriority === opt.id
                    ? 'border-brand-500 bg-brand-50/60 ring-1 ring-brand-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900">{opt.title}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Provider Preset Selector */}
        <div className="space-y-2.5">
          <h2 className="text-sm font-semibold text-slate-900">2. 选择 OpenAI 兼容服务商预设</h2>
          <select
            value={draft.providerPresetId}
            onChange={(e) => handleSelectPreset(e.target.value)}
            className="gcs-input text-xs"
          >
            {AI_PROVIDER_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-500">{selectedPreset.corsNoteZh}</p>
        </div>

        {/* Core API Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">API Base URL</label>
            <input
              type="url"
              value={draft.baseUrl}
              onChange={(e) => setDraft((p) => ({ ...p, baseUrl: e.target.value }))}
              placeholder="https://openrouter.ai/api/v1"
              className="gcs-input font-mono text-xs"
            />
          </div>

          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700">API Key</label>
              <span className="text-[11px] text-slate-400">
                当前状态：{maskApiKey(draft.apiKey)}
              </span>
            </div>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={draft.apiKey}
                onChange={(e) => setDraft((p) => ({ ...p, apiKey: e.target.value }))}
                placeholder="sk-..."
                autoComplete="off"
                className="gcs-input pr-10 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700"
                aria-label={showKey ? '隐藏 API Key' : '显示 API Key'}
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Model 名称</label>
            <input
              type="text"
              value={draft.model}
              onChange={(e) => setDraft((p) => ({ ...p, model: e.target.value }))}
              placeholder="如：openai/gpt-4o-mini 或 deepseek-chat"
              className="gcs-input font-mono text-xs"
            />
            {selectedPreset.models.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {selectedPreset.models.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, model: m }))}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-600 hover:border-brand-300 hover:text-brand-700"
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Temperature（创造性：{draft.temperature}）
            </label>
            <input
              type="range"
              min={0}
              max={1.2}
              step={0.1}
              value={draft.temperature}
              onChange={(e) => setDraft((p) => ({ ...p, temperature: Number(e.target.value) }))}
              className="w-full accent-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">最大输出 Token</label>
            <input
              type="number"
              min={400}
              max={8192}
              step={100}
              value={draft.maxTokens}
              onChange={(e) => setDraft((p) => ({ ...p, maxTokens: Number(e.target.value) || 1600 }))}
              className="gcs-input text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">单次请求超时时间（毫秒）</label>
            <input
              type="number"
              min={5000}
              max={120000}
              step={5000}
              value={draft.timeoutMs}
              onChange={(e) => setDraft((p) => ({ ...p, timeoutMs: Number(e.target.value) || 35000 }))}
              className="gcs-input text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              批量生成并发数（推荐 1-2 防限流）
            </label>
            <select
              value={draft.concurrency}
              onChange={(e) => setDraft((p) => ({ ...p, concurrency: Number(e.target.value) }))}
              className="gcs-input text-xs"
            >
              <option value={1}>1（最稳妥，低限流风险）</option>
              <option value={2}>2（推荐平衡）</option>
              <option value={3}>3（较快）</option>
              <option value={4}>4（极速，需高额度接口）</option>
            </select>
          </div>
        </div>

        {/* Diagnostic Panel */}
        {diagnostic && (
          <div
            className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
              diagnostic.ok
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                : 'border-rose-200 bg-rose-50/70 text-rose-900'
            }`}
          >
            <div className="font-semibold flex items-center gap-1.5">
              {diagnostic.ok ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-600" />
              )}
              {diagnostic.messageZh}
            </div>
            <p className="leading-relaxed opacity-90">{diagnostic.suggestionZh}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className="gcs-btn-primary text-xs">
              <Save className="h-3.5 w-3.5" />
              保存本地配置
            </button>
            <button
              type="button"
              disabled={testing || !isOnline}
              onClick={handleTest}
              className="gcs-btn-secondary text-xs"
            >
              <PlugZap className="h-3.5 w-3.5 text-brand-600" />
              {testing ? '正在检测连接与 CORS…' : '测试连接'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            删除本地配置
          </button>
        </div>
      </form>
    </div>
  );
}
