import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import './styles/app.css';

import { isLanguage, setCurrentLanguage, useLanguageStore } from '@expense-tracker/core/i18n';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { Boot } from './Boot';
import { installTokens } from './theme/tokens.css';

installTokens();

// The boot screens ("Already open in another tab"…) show before the database (which holds the
// language setting) is open, so the last language on screen is mirrored in localStorage.
const LANGUAGE_KEY = 'expense-tracker.language';
try {
  const saved = localStorage.getItem(LANGUAGE_KEY);
  if (isLanguage(saved)) setCurrentLanguage(saved);
} catch {
  // Storage blocked: start in English until the database says otherwise.
}
useLanguageStore.subscribe(({ language }) => {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // Storage blocked: nothing to mirror into.
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Boot />
    </BrowserRouter>
  </StrictMode>,
);
