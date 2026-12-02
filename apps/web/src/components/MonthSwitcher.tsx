import { ChevronLeft, ChevronRight } from 'lucide-react';

import { IconButton } from './Button';

type Props = {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
};

export function MonthSwitcher({ label, onPrevious, onNext, nextDisabled }: Props) {
  return (
    <div className="month-switcher">
      <IconButton icon={ChevronLeft} label="Previous month" onClick={onPrevious} />
      <h2 className="t-row-title-strong" aria-live="polite">
        {label}
      </h2>
      <IconButton icon={ChevronRight} label="Next month" onClick={onNext} disabled={nextDisabled} />
    </div>
  );
}
