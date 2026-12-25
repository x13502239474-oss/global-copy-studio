import { BUILTIN_PLATFORMS } from '../../data';
import type { PlatformCategory, PlatformConfig } from '../../types';

export function getAllPlatforms(): PlatformConfig[] {
  return BUILTIN_PLATFORMS;
}

export function getPlatformById(id: string): PlatformConfig | undefined {
  return BUILTIN_PLATFORMS.find((p) => p.id === id);
}

export function getPlatformsByCategory(category: PlatformCategory): PlatformConfig[] {
  return BUILTIN_PLATFORMS.filter((p) => p.category === category);
}

export function getPlatformContentTypeLabel(platform: PlatformConfig, contentTypeId?: string): string {
  const target = contentTypeId || platform.defaultContentType;
  const option = platform.contentTypes.find((c) => c.id === target);
  return option ? option.labelZh : platform.contentTypes[0]?.labelZh || '标准内容';
}

export const RECOMMENDED_REPURPOSE_ROUTES: {
  from: string;
  to: string;
  labelZh: string;
  strategyNoteZh: string;
}[] = [
  {
    from: 'instagram',
    to: 'xiaohongshu',
    labelZh: 'Instagram → 小红书',
    strategyNoteZh: '将视觉氛围与轮播要点转化为小红书真实经验/避坑分段笔记，补足 20 字内搜索标题与克制 Emoji。'
  },
  {
    from: 'youtube',
    to: 'wechat_channels',
    labelZh: 'YouTube → 微信视频号',
    strategyNoteZh: '将长视频结构浓缩为 60-90 秒沉稳口播，并把订阅引导重构为适合转发家人/同事的社交裂变引导。'
  },
  {
    from: 'tiktok',
    to: 'douyin',
    labelZh: 'TikTok → 抖音',
    strategyNoteZh: '保留前 3 秒视觉冲击逻辑，将海外口语重写为更贴合国内生活场景与快节奏痛点的抖音口播。'
  },
  {
    from: 'x',
    to: 'xiaohongshu',
    labelZh: 'X (Twitter) → 小红书',
    strategyNoteZh: '将高密度短观点或 Thread 拆解延展为带生活代入感与收藏清单的小红书干货图文。'
  },
  {
    from: 'xiaohongshu',
    to: 'instagram',
    labelZh: '小红书 → Instagram',
    strategyNoteZh: '去除国内热词，重构为视觉感更强、分段更清爽的海外 Feed 或 Carousel 多页轮播。'
  },
  {
    from: 'douyin',
    to: 'tiktok',
    labelZh: '抖音 → TikTok',
    strategyNoteZh: '精简喊话感，切入目标市场本地生活痛点与直观演示镜头脚本。'
  }
];
