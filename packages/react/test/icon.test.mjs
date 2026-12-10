import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Icon, iconNames } from '../src/monodot.js';
const a = renderToStaticMarkup(React.createElement(Icon, { name: 'home' }));
const b = renderToStaticMarkup(React.createElement(Icon, { name: 'house' }));
const ok = a === b && a.includes('<path') && a.includes('stroke-width="1.5"') && iconNames.length === 67 && ['brand-linkedin', 'brand-github', 'brand-x'].every((n) => iconNames.includes(n));
console.log(ok ? 'icons ok: ' + iconNames.length : 'ICON FAIL\n' + a); process.exit(ok ? 0 : 1);

// Regression: a string passed as `icon` must render the built-in SVG, not an unknown <home> element.
{
  const React2 = await import('react'); const { renderToStaticMarkup: r } = await import('react-dom/server'); const M = await import('../src/monodot.js');
  for (const el of [React2.createElement(M.Icon, { icon: 'home' }), React2.createElement(M.IconButton, { icon: 'plus', label: 'Add' }), React2.createElement(M.Button, { icon: 'plus' }, 'Add')]) {
    const html = r(el); if (!html.includes('<svg') || /<(home|plus)\b/.test(html)) { console.error('icon string regression', html); process.exit(1); }
  }
  console.log('icon string form ok');
}
