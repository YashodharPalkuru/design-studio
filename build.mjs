// Design Studio token build: every brand x every mode -> web, React Native, iOS, Android, Flutter.
// Usage: npm run build            (all brands)
//        npm run build -- monodot (one brand)
import StyleDictionary from 'style-dictionary';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const kebab = (s) => String(s).replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const pascal = (s) => s.replace(/(^|[-_ ])(\w)/g, (_, __, c) => c.toUpperCase());

// Names match the design-system page: color.bg -> --bg, space.4 -> --space-4
StyleDictionary.registerTransform({
  name: 'name/studio', type: 'name',
  transform: (t) => (t.path[0] === 'color' ? t.path.slice(1) : t.path).map(kebab).join('-'),
});
const pxNum = (v) => (typeof v === 'string' && /^-?[\d.]+px$/.test(v) ? parseFloat(v) : v);
StyleDictionary.registerTransform({
  name: 'size/pxToNumber', type: 'value', filter: (t) => (t.$type ?? t.type) === 'dimension',
  transform: (t) => pxNum(t.$value ?? t.value),
});
StyleDictionary.registerTransform({
  name: 'duration/msToNumber', type: 'value', filter: (t) => (t.$type ?? t.type) === 'duration',
  transform: (t) => parseFloat(t.$value ?? t.value),
});
StyleDictionary.registerTransform({
  name: 'fontFamily/first', type: 'value', filter: (t) => (t.$type ?? t.type) === 'fontFamily',
  transform: (t) => { const v = t.$value ?? t.value; return Array.isArray(v) ? v[0] : String(v).split(',')[0].replace(/["']/g, '').trim(); },
});
// Web text sizes in rem (16px = 1rem), so a user's browser or system default font size scales Monodot text.
// Only type.* font-size / line-height / letter-spacing; spacing, radii and control sizes stay px. Native platforms keep numbers (sp/pt scale there).
const isTypeText = (t) => t.path[0] === 'type' && /^(font-size|line-height|letter-spacing)(-compact)?$/.test(t.path[t.path.length - 1]);
StyleDictionary.registerTransform({
  name: 'size/textRem', type: 'value', filter: (t) => (t.$type ?? t.type) === 'dimension' && isTypeText(t),
  transform: (t) => { const v = t.$value ?? t.value; if (!(typeof v === 'string' && /^-?[\d.]+px$/.test(v))) return v; const r = parseFloat(v) / 16; return r === 0 ? '0' : `${+r.toFixed(4)}rem`; },
});
const typ = (t) => t.$type ?? t.type;
const val = (t) => t.$value ?? t.value;
const isText = (t) => ['font-size', 'line-height', 'letter-spacing'].includes(t.path[t.path.length - 1]);
const fam = (v) => (Array.isArray(v) ? v[0] : String(v).split(',')[0].replace(/["']/g, '').trim());
const nativeValue = (name, fn) => StyleDictionary.registerTransform({ name, type: 'value', filter: (t) => ['dimension', 'duration', 'fontFamily', 'fontWeight', 'number'].includes(typ(t)), transform: fn });
nativeValue('studio/swift', (t) => { const v = val(t), k = typ(t);
  if (k === 'dimension') return `CGFloat(${pxNum(v)})`; if (k === 'duration') return `TimeInterval(${parseFloat(v) / 1000})`;
  if (k === 'fontFamily') return `"${fam(v)}"`; if (k === 'fontWeight') return `CGFloat(${v})`; return `CGFloat(${v})`; });
nativeValue('studio/compose', (t) => { const v = val(t), k = typ(t);
  if (k === 'dimension') return `${pxNum(v)}.${isText(t) ? 'sp' : 'dp'}`; if (k === 'duration') return `${parseInt(v)}`;
  if (k === 'fontFamily') return `"${fam(v)}"`; if (k === 'fontWeight') return `FontWeight(${v})`; return `${v}f`; });
nativeValue('studio/dart', (t) => { const v = val(t), k = typ(t);
  if (k === 'dimension') return `${Number(pxNum(v)).toFixed(1)}`; if (k === 'duration') return `Duration(milliseconds: ${parseInt(v)})`;
  if (k === 'fontFamily') return `'${fam(v)}'`; if (k === 'fontWeight') return `FontWeight.w${v}`; return `${v}`; });
StyleDictionary.registerTransformGroup({ name: 'studio/ios', transforms: ['attribute/cti', 'name/camel', 'color/UIColorSwift', 'studio/swift'] });
StyleDictionary.registerTransformGroup({ name: 'studio/android', transforms: ['attribute/cti', 'name/camel', 'color/composeColor', 'studio/compose'] });
StyleDictionary.registerTransformGroup({ name: 'studio/flutter', transforms: ['attribute/cti', 'name/camel', 'color/hex8flutter', 'studio/dart'] });
StyleDictionary.registerTransformGroup({ name: 'studio/css', transforms: ['name/studio', 'size/textRem', 'fontFamily/css', 'cubicBezier/css', 'shadow/css/shorthand', 'color/css'] });
StyleDictionary.registerTransformGroup({ name: 'studio/rn', transforms: ['name/camel', 'size/pxToNumber', 'duration/msToNumber', 'fontFamily/first', 'color/hex'] });

// React Native: nested object with plain numbers (dp)
StyleDictionary.registerFormat({
  name: 'studio/react-native', format: ({ dictionary, options }) => {
    const out = {};
    for (const t of dictionary.allTokens) {
      let o = out; const p = t.path;
      p.slice(0, -1).forEach((k) => (o = o[k] ??= {}));
      o[p[p.length - 1]] = t.$value ?? t.value;
    }
    return `// Generated. Do not edit. ${options.brand} / ${options.mode}\nexport const tokens = ${JSON.stringify(out, null, 2)} as const;\nexport default tokens;\n`;
  },
});
StyleDictionary.registerFormat({
  name: 'studio/react-native-js', format: ({ dictionary, options }) => {
    const out = {};
    for (const t of dictionary.allTokens) { let o = out; const p = t.path; p.slice(0, -1).forEach((k) => (o = o[k] ??= {})); o[p[p.length - 1]] = t.$value ?? t.value; }
    return `// Generated. Do not edit. ${options.brand} / ${options.mode}\nexport const tokens = ${JSON.stringify(out, null, 2)};\nexport default tokens;\n`;
  },
});
// Tailwind preset: points at CSS variables so light/dark switch with data-theme
StyleDictionary.registerFormat({
  name: 'studio/tailwind', format: ({ dictionary }) => {
    const pick = (top) => Object.fromEntries(dictionary.allTokens.filter((t) => t.path[0] === top && t.path.length === 2).map((t) => [t.path[1], `var(--${t.name})`]));
    const colors = Object.fromEntries(dictionary.allTokens.filter((t) => t.path[0] === 'color' && t.path.length === 2).map((t) => [t.path[1], `var(--${t.name})`]));
    const theme = { colors, spacing: pick('space'), borderRadius: pick('radius'), boxShadow: pick('shadow'), transitionDuration: pick('duration'), transitionTimingFunction: pick('ease'), opacity: pick('opacity'),
      fontFamily: Object.fromEntries(dictionary.allTokens.filter((t) => t.path[0] === 'font').map((t) => [t.path[1], `var(--${t.name})`])),
      // Media queries cannot read CSS variables, so screens are the raw breakpoint values. They replace Tailwind's 640/768/1024 defaults,
      // so `md:` and `lg:` switch at the same widths as Monodot's Grid, Col and AppShell.
      screens: Object.fromEntries(dictionary.allTokens.filter((t) => t.path[0] === 'breakpoint').map((t) => [t.path[1], t.$value ?? t.value])) };
    return `// Generated. Do not edit.\n/** @type {import('tailwindcss').Config} */\nexport default { darkMode: ['selector', '[data-theme="dark"]'], theme: ${JSON.stringify(theme, null, 2)} };\n`;
  },
});

const isWebOnly = (t) => ['shadow', 'cubicBezier'].includes(t.$type ?? t.type) || ['breakpoint', 'z'].includes(t.path[0]);
const native = (t) => !isWebOnly(t);

const only = process.argv[2];
const brands = readdirSync('brands').filter((b) => !b.startsWith('_') && (!only || b === only));
for (const brand of brands) {
  const cfg = JSON.parse(readFileSync(`brands/${brand}/brand.config.json`, 'utf8'));
  const out = `dist/${brand}/`;
  const cssParts = [];
  for (const mode of cfg.modes) {
    const cls = pascal(brand) + pascal(mode);
    const isDefault = mode === cfg.defaultMode;
    const sd = new StyleDictionary({
      log: { verbosity: 'silent', warnings: 'disabled' },
      // Component tokens a brand does not define yet come from the template (new components work in every brand).
      include: brand === '_template' ? [] : ['brands/_template/component.json'],
      source: ['tokens/core/*.json', `brands/${brand}/primitives.json`, `brands/${brand}/brand.json`, `brands/${brand}/semantic.${mode}.json`, `brands/${brand}/chart.${mode}.json`, `brands/${brand}/component.json`],
      platforms: {
        css: { transformGroup: 'studio/css', buildPath: out + 'web/', files: [{ destination: `tokens.${mode}.css`, format: 'css/variables', filter: isDefault ? undefined : (t) => ['color', 'shadow'].includes(t.$type ?? t.type) && !['neutral','red'].includes(t.path[1]),
          options: { selector: isDefault ? `:root, [data-theme="${mode}"]` : `[data-theme="${mode}"]`, outputReferences: false } }] },
        js: { transformGroup: 'js', buildPath: out + 'web/', files: [{ destination: `tokens.${mode}.js`, format: 'javascript/es6' }, { destination: `tokens.${mode}.d.ts`, format: 'typescript/es6-declarations' }] },
        rn: { transformGroup: 'studio/rn', buildPath: out + 'react-native/', files: [{ destination: `tokens.${mode}.ts`, format: 'studio/react-native', filter: native, options: { brand, mode } }, { destination: `tokens.${mode}.js`, format: 'studio/react-native-js', filter: native, options: { brand, mode } }] },
        ios: { transformGroup: 'studio/ios', buildPath: out + 'ios/', files: [{ destination: `${cls}.swift`, format: 'ios-swift/class.swift', filter: native, options: { className: cls, import: ['UIKit'] } }] },
        android: { transformGroup: 'studio/android', buildPath: out + 'android/', files: [{ destination: `${cls}.kt`, format: 'compose/object', filter: native, options: { className: cls, packageName: `studio.tokens.${brand}`, import: ['androidx.compose.ui.graphics.Color', 'androidx.compose.ui.unit.*', 'androidx.compose.ui.text.font.FontWeight'] } }] },
        flutter: { transformGroup: 'studio/flutter', buildPath: out + 'flutter/', files: [{ destination: `${brand}_${mode}.dart`, format: 'flutter/class.dart', filter: native, options: { className: cls } }] },
        ...(isDefault ? { tailwind: { transformGroup: 'studio/css', buildPath: out + 'web/', files: [{ destination: 'tailwind.preset.js', format: 'studio/tailwind' }] } } : {}),
      },
    });
    await sd.buildAllPlatforms();
    // color-scheme: native scrollbars, form controls, select menus and autofill follow the theme (dark pages get dark ones).
    let css = readFileSync(`${out}web/tokens.${mode}.css`, 'utf8');
    if (mode === 'light' || mode === 'dark') { css = css.replace(/\{\n/, `{\n  color-scheme: ${mode};\n`); writeFileSync(`${out}web/tokens.${mode}.css`, css); }
    cssParts.push(css);
  }
  writeFileSync(`${out}web/tokens.css`, `/* ${cfg.name}: all modes. Default ${cfg.defaultMode}; switch with <html data-theme="..."> */\n` + cssParts.join('\n'));
  console.log(`built ${brand}: ${cfg.modes.join(', ')}`);
}
