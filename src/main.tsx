import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { inject } from '@vercel/analytics'
import './index.css'
import App from './App'

inject()

const container = document.getElementById('root')!

/**
 * Die Startseite wird zur Build-Zeit vorgerendert (scripts/prerender.mjs), damit Crawler ohne
 * JavaScript-Ausführung mehr als den leeren Wurzel-Container sehen. Dieses Markup wird
 * hydriert statt ersetzt: das spart einen kompletten Render-Durchgang und vermeidet, dass der
 * bereits sichtbare Inhalt kurz verschwindet.
 *
 * Nur auf "/": /check und /ergebnis werden in vercel.json auf dieselbe Datei umgeschrieben,
 * dort startet App.tsx aber in einer anderen Ansicht als der vorgerenderten. Hydrieren würde
 * dort zwangsläufig abweichen, also wird das Markup verworfen und normal gerendert.
 */
const istVorgerendert = container.hasChildNodes() && window.location.pathname === '/'

const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

if (istVorgerendert) {
  hydrateRoot(container, app)
} else {
  container.replaceChildren()
  createRoot(container).render(app)
}
