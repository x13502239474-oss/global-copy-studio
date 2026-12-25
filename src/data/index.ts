import type {
  CtaTemplate,
  GlobalComparisonShowcase,
  HookTemplate,
  ReplacementRule,
  SamplePromptPreset
} from '../types';
import hooksRaw from './templates/hooks.json';
import ctasRaw from './templates/ctas.json';
import replacementsRaw from './dictionaries/replacements.json';
import comparisonsRaw from './templates/global-comparisons.json';

export { BUILTIN_MARKETS, REGION_GROUPS } from './markets';
export { BUILTIN_PLATFORMS } from './platforms';
export { BUILTIN_INDUSTRIES, BUILTIN_MARKETING_MODES, BUILTIN_GLOSSARY } from './industries';

export const BUILTIN_HOOKS: HookTemplate[] = hooksRaw as HookTemplate[];
export const BUILTIN_CTAS: CtaTemplate[] = ctasRaw as CtaTemplate[];
export const BUILTIN_REPLACEMENTS: ReplacementRule[] = replacementsRaw as ReplacementRule[];
export const SAMPLE_PROMPTS: SamplePromptPreset[] = comparisonsRaw.samplePrompts as SamplePromptPreset[];
export const GLOBAL_COMPARISONS: GlobalComparisonShowcase[] =
  comparisonsRaw.globalComparisons as GlobalComparisonShowcase[];
export const DEMO_DEFAULT_INPUT = comparisonsRaw.demoDefaultInput;
