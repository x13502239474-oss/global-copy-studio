import type { MarketConfig } from '../../types';
import northAmerica from './north-america.json';
import europe from './europe.json';
import eastAsia from './east-asia.json';
import southeastAsia from './southeast-asia.json';
import otherIntl from './other-intl.json';

export const BUILTIN_MARKETS: MarketConfig[] = [
  ...(northAmerica as MarketConfig[]),
  ...(europe as MarketConfig[]),
  ...(eastAsia as MarketConfig[]),
  ...(southeastAsia as MarketConfig[]),
  ...(otherIntl as MarketConfig[])
];

export const REGION_GROUPS = [
  { id: 'north_america', nameZh: '北美市场', descriptionZh: '开门见山、强调实用收益与个人体验' },
  { id: 'europe', nameZh: '欧洲市场', descriptionZh: '重视信息准确、品质细节、合规与国家文化差异（德/法独立策略）' },
  { id: 'east_asia', nameZh: '东亚市场', descriptionZh: '注重体验细节与信任感（日/韩/陆/港/台完全独立策略）' },
  { id: 'southeast_asia', nameZh: '东南亚市场', descriptionZh: '生活化场景、亲和性价比与多语灵活适配' },
  { id: 'other_intl', nameZh: '其他国际市场', descriptionZh: '澳新、印度、中东、拉美、非洲可扩展基础策略' }
] as const;
