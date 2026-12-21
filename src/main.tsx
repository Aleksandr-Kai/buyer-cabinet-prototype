import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

const queryClient = new QueryClient()

async function bootstrap() {
  if (import.meta.env.VITE_API_MODE === 'mock') {
    const { installMockApi } = await import('./mocks/install')
    installMockApi()
  }
  const demo = import.meta.env.VITE_DEMO === 'true'
  if (demo) (await import('./demo/demoState')).initDemo()
  const DemoPanel = demo ? (await import('./demo/DemoPanel')).default : null

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
        {DemoPanel && <DemoPanel />}
      </QueryClientProvider>
    </StrictMode>,
  )
}

void bootstrap()
