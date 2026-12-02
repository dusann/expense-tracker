import type { Category } from '@expense-tracker/core/db/schema';

import { GroupDot } from './GroupDot';

type Props = {
  groups: Category[];
  value: string | null;
  /** Tapping the selected chip clears it (category is optional). */
  onChange: (id: string | null) => void;
  label: string;
};

export function CategoryChips({ groups, value, onChange, label }: Props) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {groups.map((group) => (
        <button
          key={group.id}
          type="button"
          className="chip t-body"
          aria-pressed={group.id === value}
          onClick={() => onChange(group.id === value ? null : group.id)}
        >
          <GroupDot color={group.color} />
          {group.name}
        </button>
      ))}
    </div>
  );
}
