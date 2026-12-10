# Indian-script typography

Inter, Space Mono and Space Grotesk cover Latin (Space Grotesk also Vietnamese) only. Indian scripts fall back to Noto Sans, which is free under the SIL Open Font License.

| Script | Font (all OFL) | Languages |
|---|---|---|
| Devanagari | Noto Sans Devanagari | Hindi, Marathi, Nepali |
| Telugu | Noto Sans Telugu | Telugu |
| Tamil | Noto Sans Tamil | Tamil |
| Kannada | Noto Sans Kannada | Kannada |
| Malayalam | Noto Sans Malayalam | Malayalam |
| Bengali | Noto Sans Bengali | Bengali, Assamese |
| Gujarati | Noto Sans Gujarati | Gujarati |
| Gurmukhi | Noto Sans Gurmukhi | Punjabi |

Rules:
1. Set `lang` on the page or element (`<html lang="te">`). The CSS switches automatically.
2. Labels: no uppercase, no letter-spacing (Indic scripts have no case; tracking breaks conjuncts). Use `font.sans`.
3. Line height ≥ 1.6 for Indic text (matras above and below).
4. Display (`font.display`, Space Grotesk) is for numbers and Latin codes only. Never for Indic text.
5. Numbers: keep Western digits (0–9) unless the product explicitly needs native numerals.
6. Load only the scripts you need, e.g. Google Fonts `family=Noto+Sans+Telugu:wght@400;500`.
7. Mobile: iOS and Android ship system Indic fonts. Bundle Noto only if the visual match matters.
