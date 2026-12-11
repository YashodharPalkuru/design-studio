import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@studio/monodot-react/tokens.css';
import '@studio/monodot-react/fonts/fonts.css';
import '@studio/monodot-react/monodot.css';
import './brands.gen.css';
import './site.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
