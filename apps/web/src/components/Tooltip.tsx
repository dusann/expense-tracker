// A dark bubble under its trigger with the full text: on hover or keyboard focus, or a click
// (touch screens). Screen readers get the text as the trigger's label.
import { type ReactNode, useEffect, useState } from 'react';

import { motion } from '@expense-tracker/core/theme/tokens';

export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), motion.toastMs);
    return () => clearTimeout(timer);
  }, [open]);

  return (
    <span className="tooltip-wrap">
      <button
        type="button"
        className="tooltip-trigger"
        aria-label={text}
        onClick={() => setOpen(true)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {children}
      </button>
      {open ? (
        <span className="tooltip t-meta" role="tooltip" aria-hidden>
          {text}
        </span>
      ) : null}
    </span>
  );
}
