import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '@studio/monodot-react/tokens.css';
import '@studio/monodot-react/fonts/fonts.css';
import '@studio/monodot-react/monodot.css';
import './brands.gen.css';
import './site.css';
import Root from './Root.jsx';

// Pre-rendered pages carry their props in #pf-props; the dev server has none and renders the home page.
const el = document.getElementById('root');
const tag = document.getElementById('pf-props');
const props = tag ? JSON.parse(tag.textContent) : {};
const tree = <StrictMode><Root {...props} /></StrictMode>;
if (tag && el.hasChildNodes()) hydrateRoot(el, tree); else createRoot(el).render(tree);
