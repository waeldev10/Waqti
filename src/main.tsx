import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

if (import.meta.env.DEV) {
  document.documentElement.classList.add('local-fonts-enabled')

  const localFonts = document.createElement('style')
  localFonts.textContent = `
    @font-face {
      font-family: 'Thmanyah Sans';
      src: url('${import.meta.env.BASE_URL}local-fonts/thmanyahsans-Light.woff2') format('woff2');
      font-style: normal;
      font-weight: 300;
      font-display: swap;
    }
    @font-face {
      font-family: 'Thmanyah Sans';
      src: url('${import.meta.env.BASE_URL}local-fonts/thmanyahsans-Regular.woff2') format('woff2');
      font-style: normal;
      font-weight: 400;
      font-display: swap;
    }
    @font-face {
      font-family: 'Thmanyah Sans';
      src: url('${import.meta.env.BASE_URL}local-fonts/thmanyahsans-Bold.woff2') format('woff2');
      font-style: normal;
      font-weight: 700 900;
      font-display: swap;
    }
  `
  document.head.append(localFonts)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

