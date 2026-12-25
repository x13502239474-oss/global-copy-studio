import type { AiConfig } from '../../types';
import { DEFAULT_AI_CONFIG } from '../../modules/ai-provider/presets';

// Isolated localStorage key for BYOK API settings — NEVER exported into backups or diagnostic logs
const AI_CONFIG_KEY = 'gcs_byok_api_config_v1';
const UI_PREFS_KEY = 'gcs_ui_prefs_v1';

export interface UiPreferences {
  lastResultViewMode: 'list' | 'matrix';
  showOptionalBackground: boolean;
}

const DEFAULT_UI_PREFS: UiPreferences = {
  lastResultViewMode: 'list',
  showOptionalBackground: false
};

function safeGetStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadAiConfig(): AiConfig {
  const storage = safeGetStorage();
  if (!storage) return { ...DEFAULT_AI_CONFIG };
  try {
    const raw = storage.getItem(AI_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_AI_CONFIG };
    const parsed = JSON.parse(raw) as Partial<AiConfig>;
    return {
      ...DEFAULT_AI_CONFIG,
      ...parsed
    };
  } catch {
    return { ...DEFAULT_AI_CONFIG };
  }
}

export function saveAiConfig(config: AiConfig): void {
  const storage = safeGetStorage();
  if (!storage) return;
  storage.setItem(AI_CONFIG_KEY, JSON.stringify(config));
}

export function clearAiConfig(): AiConfig {
  const storage = safeGetStorage();
  if (storage) {
    storage.removeItem(AI_CONFIG_KEY);
  }
  return { ...DEFAULT_AI_CONFIG };
}

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return '未配置';
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

export function loadUiPreferences(): UiPreferences {
  const storage = safeGetStorage();
  if (!storage) return { ...DEFAULT_UI_PREFS };
  try {
    const raw = storage.getItem(UI_PREFS_KEY);
    if (!raw) return { ...DEFAULT_UI_PREFS };
    return { ...DEFAULT_UI_PREFS, ...(JSON.parse(raw) as Partial<UiPreferences>) };
  } catch {
    return { ...DEFAULT_UI_PREFS };
  }
}

export function saveUiPreferences(prefs: Partial<UiPreferences>): void {
  const storage = safeGetStorage();
  if (!storage) return;
  const merged = { ...loadUiPreferences(), ...prefs };
  storage.setItem(UI_PREFS_KEY, JSON.stringify(merged));
}
