import { setCurrentLanguage } from '@expense-tracker/core/i18n';

// Every test starts in English (the default); a test that switches to Serbian doesn't leak.
afterEach(() => setCurrentLanguage('en'));
