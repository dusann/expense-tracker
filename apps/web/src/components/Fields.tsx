// Form fields. Amounts are typed with the decimal comma (a '.' is taken as the comma, as on mobile)
// and parsed to integer minor units by core's parseAmountInput.
import { formatKeypadInput } from '@expense-tracker/core/lib/keypad';
import { parseAmountInput } from '@expense-tracker/core/lib/money';
import { type InputHTMLAttributes, type ReactNode, useId, useState } from 'react';

export function Field({
  label,
  children,
  error,
}: {
  label: string;
  children: (id: string) => ReactNode;
  error?: string | null;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id} className="field-label t-field-label">
        {label}
      </label>
      {children(id)}
      {error ? (
        <span className="field-error t-meta" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
};

export function TextField({ label, value, onChange, error, autoFocus, ...rest }: TextFieldProps) {
  return (
    <Field label={label} error={error}>
      {(id) => (
        <input
          id={id}
          className="input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          // Focused by Dialog once it opens (autoFocus alone loses to showModal()).
          data-autofocus={autoFocus || undefined}
          autoFocus={autoFocus}
          {...rest}
        />
      )}
    </Field>
  );
}

type AmountFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  currency: string;
  autoFocus?: boolean;
  large?: boolean;
  onEnter?: () => void;
};

/** Raw while typing ('1200,5'), formatted otherwise ('1.200,5'). */
export function AmountField({
  label,
  value,
  onChange,
  currency,
  autoFocus,
  large,
  onEnter,
}: AmountFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <Field label={label}>
      {(id) => (
        <div className={large ? 'amount-field amount-field-large' : 'amount-field'}>
          <input
            id={id}
            className={large ? 't-amount-input' : 't-field-amount'}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            data-autofocus={autoFocus || undefined}
            value={focused ? value : value && formatKeypadInput(value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => {
              const next = e.target.value.replace(/\./g, ',').replace(/\s/g, '');
              if (next === '' || parseAmountInput(next) !== null) onChange(next);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && onEnter) {
                e.preventDefault();
                onEnter();
              }
            }}
          />
          <span className="t-currency muted">{currency}</span>
        </div>
      )}
    </Field>
  );
}

type SelectFieldProps<T extends string> = {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
};

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
}: SelectFieldProps<T>) {
  return (
    <Field label={label}>
      {(id) => (
        <select
          id={id}
          className="select"
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

/** Local date and time ('2026-12-02T14:30:00'); the browser's own picker. */
export function DateTimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
}) {
  return (
    <Field label={label}>
      {(id) => (
        <input
          id={id}
          className="input"
          type="datetime-local"
          value={value.slice(0, 16)}
          onChange={(e) => e.target.value && onChange(`${e.target.value}:00`)}
        />
      )}
    </Field>
  );
}

export function CheckRow({
  title,
  subtitle,
  value,
  onChange,
}: {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="check-row">
      <span className="row-main">
        <span className="t-row-title">{title}</span>
        {subtitle ? <span className="t-meta muted">{subtitle}</span> : null}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}
