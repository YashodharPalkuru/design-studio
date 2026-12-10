import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// tokens.css is not part of the React package yet; import it from the repo's build output.
import '../../../dist/monodot/web/tokens.css';
import '@studio/monodot-react/fonts/fonts.css';
import '@studio/monodot-react/monodot.css';
import './site.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
