import { useI18n } from '@expense-tracker/core/i18n';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { IconButton } from './Button';

type Props = {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
};

export function MonthSwitcher({ label, onPrevious, onNext, nextDisabled }: Props) {
  const { t } = useI18n();
  return (
    <div className="month-switcher">
      <IconButton icon={ChevronLeft} label={t('common.previousMonth')} onClick={onPrevious} />
      <h2 className="t-row-title-strong" aria-live="polite">
        {label}
      </h2>
      <IconButton
        icon={ChevronRight}
        label={t('common.nextMonth')}
        onClick={onNext}
        disabled={nextDisabled}
      />
    </div>
  );
}
