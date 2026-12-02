// F6 Export to Excel: pick a period, see what the workbook holds and its file name, then download.
import '@/styles/settings.css';

import { firstExpenseDay } from '@expense-tracker/core/db/export';
import { getMonthStartDay } from '@expense-tracker/core/db/repository';
import { type ExportPeriod, resolveExport } from '@expense-tracker/core/export/period';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { periodKeyFor, periodRange, toLocalIso } from '@expense-tracker/core/lib/dates';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { Download, FileText } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Field } from '@/components/Fields';
import { exportWorkbook } from '@/lib/exportWorkbook';

type Kind = ExportPeriod['kind'];

const INCLUDES = [
  ['Summary', 'Totals and share by category'],
  ['Monthly', 'Months × categories, with totals'],
  ['Entries', 'Every expense, ready to filter'],
] as const;

function PeriodOption({
  value,
  title,
  subtitle,
  selected,
  onSelect,
  children,
}: {
  value: Kind;
  title: string;
  subtitle: string;
  selected: boolean;
  onSelect: (kind: Kind) => void;
  children?: ReactNode;
}) {
  return (
    <div className={selected ? 'radio-card selected' : 'radio-card'}>
      <label className="radio-card-row">
        <input
          type="radio"
          name="export-period"
          value={value}
          checked={selected}
          onChange={() => onSelect(value)}
        />
        <span className="row-main">
          <span className="t-row-title">{title}</span>
          <span className="t-meta muted">{subtitle}</span>
        </span>
      </label>
      {selected && children ? <div className="radio-card-extra">{children}</div> : null}
    </div>
  );
}

function DateInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (day: string) => void;
}) {
  return (
    <Field label={label}>
      {(id) => (
        <input
          id={id}
          className="input"
          type="date"
          value={value}
          required
          onChange={(e) => e.target.value && onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const showToast = useUiStore((s) => s.showToast);
  const [now] = useState(() => new Date());
  const data = useDbQuery((db) => ({
    monthStartDay: getMonthStartDay(db),
    firstDay: firstExpenseDay(db),
  }));
  const [kind, setKind] = useState<Kind>('month');
  const [from, setFrom] = useState(() => {
    const key = periodKeyFor(now, data.monthStartDay);
    return periodRange(key, data.monthStartDay).start.slice(0, 10);
  });
  const [to, setTo] = useState(() => toLocalIso(now).slice(0, 10));

  const period: ExportPeriod = kind === 'range' ? { kind, from, to } : { kind };
  const month = resolveExport({ kind: 'month' }, data.monthStartDay, now, data.firstDay);
  const selected = resolveExport(period, data.monthStartDay, now, data.firstDay);

  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const fileName = await exportWorkbook(period, now);
      onClose();
      showToast({ message: `Downloaded ${fileName}` });
    } catch (error) {
      showToast({
        message: `Export failed: ${error instanceof Error ? error.message : String(error)}`,
      });
      setBusy(false);
    }
  };

  return (
    <Dialog title="Export to Excel" onClose={onClose}>
      <form
        className="dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) void run();
        }}
      >
        <fieldset className="export-periods">
          <legend className="t-label muted">Period</legend>
          <PeriodOption
            value="month"
            title="This month"
            subtitle={month.label}
            selected={kind === 'month'}
            onSelect={setKind}
          />
          <PeriodOption
            value="range"
            title="Custom range"
            subtitle="Pick a start and end date"
            selected={kind === 'range'}
            onSelect={setKind}
          >
            <DateInput label="From" value={from} onChange={setFrom} />
            <DateInput label="To" value={to} onChange={setTo} />
          </PeriodOption>
          <PeriodOption
            value="all"
            title="All time"
            subtitle="Every entry you have saved"
            selected={kind === 'all'}
            onSelect={setKind}
          />
        </fieldset>

        <section className="export-includes" aria-label="The workbook includes">
          <h3 className="t-label muted">The workbook includes</h3>
          <dl>
            {INCLUDES.map(([name, description]) => (
              <div key={name} className="export-include">
                <dt className="t-row-title-strong">{name}</dt>
                <dd className="t-meta muted">{description}</dd>
              </div>
            ))}
          </dl>
        </section>

        <p className="export-file">
          <FileText size={16} className="muted" aria-hidden />
          <span className="visually-hidden">File name </span>
          <span className="t-small-number muted">{selected.fileName}</span>
        </p>

        <Button type="submit" icon={Download} large block disabled={busy}>
          Export and download
        </Button>
      </form>
    </Dialog>
  );
}
