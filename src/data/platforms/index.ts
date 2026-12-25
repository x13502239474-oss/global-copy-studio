import type { PlatformConfig } from '../../types';
import overseas from './overseas.json';
import domestic from './domestic.json';

export const BUILTIN_PLATFORMS: PlatformConfig[] = [
  ...(overseas as PlatformConfig[]),
  ...(domestic as PlatformConfig[])
];
