import '@fontsource-variable/anek-bangla';
import '@fontsource-variable/bricolage-grotesque';
import './styles/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App, ErrorBoundary } from './app/App';
import { AppProvider } from './app/store';
import { ToastProvider } from './ui/toast';

// BASE_URL is '/' on a root domain and '/poshra/' on GitHub Pages; the router wants it without the trailing slash.
const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter basename={BASENAME}>
        <AppProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
