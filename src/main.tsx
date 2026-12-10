import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import '@/styles/globals.css'

/**
 * Capture the entry route before any navigation happens. Lazy chunks evaluate
 * too late to know where the app was loaded (by then the router has already
 * moved), so one-shot behaviours that depend on the entry route read this.
 */
if (sessionStorage.getItem('taskja-entry-path') === null) {
  sessionStorage.setItem('taskja-entry-path', window.location.pathname)
}

const container = document.getElementById('root')

if (!container) {
  throw new Error('Root element #root was not found in index.html')
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
