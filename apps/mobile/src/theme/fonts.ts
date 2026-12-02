import { DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
} from '@expo-google-fonts/poppins';

import { fonts } from '@expense-tracker/core/theme/tokens';

/** Font files keyed by the family names used in `tokens.fonts`. Pass to `useFonts`. */
export const fontAssets = {
  [fonts.regular]: Poppins_400Regular,
  [fonts.medium]: Poppins_500Medium,
  [fonts.semibold]: Poppins_600SemiBold,
  [fonts.numMedium]: DMSans_500Medium,
  [fonts.numSemibold]: DMSans_600SemiBold,
  [fonts.numBold]: DMSans_700Bold,
};
