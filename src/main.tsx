import { createRoot } from 'react-dom/client'
import { App } from './App'
import { LanguageProvider } from './locale'
import './style.css'

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
)
