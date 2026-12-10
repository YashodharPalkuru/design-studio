import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@studio/monodot-react/tokens.css';
import '@studio/monodot-react/fonts/fonts.css';
import '@studio/monodot-react/monodot.css';
import './site.css';
import { setTheme } from '@studio/monodot-react';
import App from './App.jsx';

// Monodot's default preference is dark. With nothing saved, follow the OS (matches the pre-paint script).
let saved = null;
try { saved = localStorage.getItem('monodot-theme'); } catch { /* no storage */ }
if (!saved) setTheme('system', { persist: false });

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
