import type { GlossaryTerm, IndustryConfig, IndustryMarketingMode } from '../../types';
import industriesRaw from './industries.json';
import homeTradeGlossary from './glossary-home-trade.json';
import consumerTechGlossary from './glossary-consumer-tech.json';

export const BUILTIN_MARKETING_MODES: IndustryMarketingMode[] =
  industriesRaw.marketingModes as IndustryMarketingMode[];

export const BUILTIN_INDUSTRIES: IndustryConfig[] =
  industriesRaw.industries as IndustryConfig[];

export const BUILTIN_GLOSSARY: GlossaryTerm[] = [
  ...(homeTradeGlossary as GlossaryTerm[]),
  ...(consumerTechGlossary as GlossaryTerm[])
];
