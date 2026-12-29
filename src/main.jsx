import { StrictMode } from 'react'
/* Self-hosted variable faces: Plus Jakarta Sans for display headings,
   DM Sans for UI & reading prose, JetBrains Mono for figures and codes. */
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/dm-sans'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/700.css'
import '@fontsource/jetbrains-mono/800.css'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { AppProvider } from './context/AppContext'
import { registerServiceWorker } from './lib/pwa'

/* The worker that makes the app installable. It is registered here, once, so no
   route has to remember to ask for it. */
registerServiceWorker()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </StrictMode>,
)
