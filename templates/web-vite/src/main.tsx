import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Order matters: fonts, tokens, then component styles.
import '@studio/monodot-react/fonts/fonts.css'
import '@studio/monodot-react/tokens.css'
import '@studio/monodot-react/monodot.css'
import './components/dashboard.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
