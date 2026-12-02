import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { DISPLAY_FONT, MONO_FONT } from './svg/fonts/data.js'
import './index.css'
import App from './App.jsx'

// The site is set in the same embedded faces the plate cards use.
const faces = document.createElement('style')
faces.textContent = [DISPLAY_FONT, MONO_FONT]
  .map((f) => `@font-face{font-family:'${f.family}';font-weight:${f.weight};font-display:swap;src:url(data:font/woff2;base64,${f.base64}) format('woff2');}`)
  .join('\n')
document.head.appendChild(faces)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
