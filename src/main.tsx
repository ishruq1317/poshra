import '@fontsource-variable/anek-bangla';
import '@fontsource-variable/bricolage-grotesque';
import './styles/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App, ErrorBoundary } from './app/App';
import { AppProvider } from './app/store';
import { Intro } from './ui/Intro';
import { ToastProvider } from './ui/toast';

// BASE_URL is '/' on a root domain and '/poshra/' on GitHub Pages. Keep its trailing slash: then Home is
// '/poshra/', inside the service worker's scope. '/poshra' is outside it and fails to reload offline.
const BASENAME = import.meta.env.BASE_URL;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Intro />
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
