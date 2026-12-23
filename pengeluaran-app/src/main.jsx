import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-15/latin-400.css'
import '@fontsource-variable/plus-jakarta-sans/wght.css'
import './index.css'
import { applyTheme, savedThemeId } from './theme/themes'
import App from './App.jsx'

applyTheme(savedThemeId())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
