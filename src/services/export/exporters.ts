import type { CopyResultItem } from '../../types';

export function formatSingleCopyText(item: CopyResultItem): string {
  const parts = [
    item.title,
    '',
    item.body,
    '',
    item.cta,
    item.hashtags.length > 0 ? `\n${item.hashtags.join(' ')}` : ''
  ];
  return parts.join('\n').trim();
}

export function formatCopyListAsMarkdown(
  items: CopyResultItem[],
  heading = 'Global Copy Studio · 全球化文案导出',
  sourceContent?: string
): string {
  const lines: string[] = [
    `# ${heading}`,
    '',
    `导出时间：${new Date().toLocaleString('zh-CN')}`,
    `文案总数：${items.length} 组`,
    ''
  ];

  if (sourceContent) {
    lines.push('## 原始内容', '', `> ${sourceContent.replace(/\n/g, '\n> ')}`, '');
  }

  items.forEach((item, idx) => {
    const engineTag =
      item.engineSource === 'ai'
        ? 'AI 智能改写'
        : item.engineSource === 'ai_fallback_local'
          ? 'AI 异常回退·本地规则生成'
          : '本地规则生成';

    lines.push(
      `---`,
      '',
      `## ${idx + 1}. ${item.country} × ${item.platform}（${item.languageLabel}）`,
      '',
      `- 所属区域：${item.market}`,
      `- 内容形式：${item.content_type}`,
      `- 生成来源：${engineTag}`,
      '',
      `### 标题`,
      item.title,
      '',
      `### 正文`,
      item.body,
      '',
      `### 行动引导（CTA）`,
      item.cta,
      '',
      `### Hashtags`,
      item.hashtags.join(' '),
      '',
      `### 中文对照`,
      item.chinese_translation,
      '',
      `### 本地化修改说明`,
      item.localization_reason,
      ''
    );
  });

  return lines.join('\n');
}

export function formatCopyListAsJson(items: CopyResultItem[], sourceContent?: string): string {
  return JSON.stringify(
    {
      app: 'Global Copy Studio',
      exportedAt: new Date().toISOString(),
      count: items.length,
      sourceContent: sourceContent || '',
      items: items.map((item) => ({
        market: item.market,
        country: item.country,
        platform: item.platform,
        language: item.language,
        content_type: item.content_type,
        engineSource: item.engineSource,
        title: item.title,
        body: item.body,
        cta: item.cta,
        hashtags: item.hashtags,
        chinese_translation: item.chinese_translation,
        localization_reason: item.localization_reason,
        variants: item.variants
      }))
    },
    null,
    2
  );
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function formatCopyMatrixAsCsv(items: CopyResultItem[]): string {
  const headers = [
    '区域',
    '国家/市场',
    '平台',
    '语言',
    '内容形式',
    '来源引擎',
    '标题',
    '正文',
    'CTA',
    'Hashtags',
    '中文对照',
    '本地化修改说明',
    '稳健专业版',
    '自然传播版',
    '创意吸睛版'
  ];
  const rows = items.map((item) =>
    [
      item.market,
      item.country,
      item.platform,
      item.languageLabel,
      item.content_type,
      item.engineSource === 'ai' ? 'AI 智能改写' : '本地规则生成',
      item.title,
      item.body,
      item.cta,
      item.hashtags.join(' '),
      item.chinese_translation,
      item.localization_reason,
      item.variants.professional,
      item.variants.natural,
      item.variants.creative
    ]
      .map((cell) => escapeCsvCell(cell || ''))
      .join(',')
  );
  // UTF-8 BOM for clean Excel opening on Windows/macOS
  return `\uFEFF${headers.map(escapeCsvCell).join(',')}\n${rows.join('\n')}`;
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Mobile & iOS Safari resilient clipboard copy helper for long texts.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea fallback (crucial for iOS Safari & HTTP local preview)
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
