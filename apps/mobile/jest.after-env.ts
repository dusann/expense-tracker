import { setCurrentLanguage } from '@expense-tracker/core/i18n';
import { act } from '@testing-library/react-native';

// Every test starts in English (the default); a test that switches to Serbian doesn't leak.
// Inside act(): screens may still be mounted, and the switch re-renders them.
afterEach(async () => {
  await act(async () => setCurrentLanguage('en'));
});
