import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

import { size } from '@expense-tracker/core/theme/tokens';

/** "↘ 12% less than November so far": a white pill in the total card. */
export function ChangePill({ change, text }: { change: number; text: string }) {
  const Arrow = change < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <span className="pill t-body">
      {change !== 0 ? <Arrow size={size.iconSmall} strokeWidth={2} aria-hidden /> : null}
      {text}
    </span>
  );
}
