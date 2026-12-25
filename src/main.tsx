import { createRoot } from 'react-dom/client'
import { App } from './App'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { listenInstall } from './pwa/install'
import './index.css'

listenInstall()

createRoot(document.getElementById('root')!).render(<ErrorBoundary><App /></ErrorBoundary>)
