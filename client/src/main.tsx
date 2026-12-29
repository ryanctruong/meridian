import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "@fontsource-variable/work-sans";
import "@fontsource-variable/lora";
import './index.css'
import { BrowserRouter } from 'react-router';
import Auth from './auth/Auth.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Auth />
    </BrowserRouter>
  </StrictMode>,
)
