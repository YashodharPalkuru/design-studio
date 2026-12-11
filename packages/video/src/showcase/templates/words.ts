import type { Lang } from '../../video-core/tokens.ts';

/** Built-in UI words. hi/te are drafts: native review before a real upload. Every one can be overridden by a prop. */
export const WORDS: Record<string, Record<Lang, string>> = {
  myth: { en: 'Myth', hi: 'मिथक', te: 'అపోహ' },
  fact: { en: 'Fact', hi: 'सच', te: 'నిజం' },
  step: { en: 'Step', hi: 'चरण', te: 'దశ' },
  recap: { en: 'Recap', hi: 'सारांश', te: 'సారాంశం' },
  next: { en: 'Up next', hi: 'आगे देखें', te: 'తర్వాత చూడండి' },
  learn: { en: "In this video", hi: 'इस वीडियो में', te: 'ఈ వీడియోలో' },
  subscribe: { en: 'Subscribe', hi: 'सब्सक्राइब करें', te: 'సబ్‌స్క్రైబ్ చేయండి' },
  vs: { en: 'vs', hi: 'बनाम', te: 'vs' },
};
