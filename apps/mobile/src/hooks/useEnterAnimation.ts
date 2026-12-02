import { useEffect, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';

import { motion } from '@expense-tracker/core/theme/tokens';

/** 0 → 1 over the design's motion duration (ease-out, no bounce), once on mount. */
export function useEnterAnimation(): Animated.Value {
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: motion.duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [progress]);
  return progress;
}
