import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Icon, iconNames } from '../src/monodot.js';
const a = renderToStaticMarkup(React.createElement(Icon, { name: 'home' }));
const b = renderToStaticMarkup(React.createElement(Icon, { name: 'house' }));
const ok = a === b && a.includes('<path') && a.includes('stroke-width="1.5"') && iconNames.length === 64;
console.log(ok ? 'icons ok: ' + iconNames.length : 'ICON FAIL\n' + a); process.exit(ok ? 0 : 1);
