import type { LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  icon?: LucideIcon;
  block?: boolean;
  large?: boolean;
  children: ReactNode;
};

export function Button({
  variant = 'primary',
  icon: Icon,
  block,
  large,
  className,
  children,
  type = 'button',
  ...rest
}: Props) {
  const classes = ['btn', `btn-${variant}`, block && 'btn-block', large && 'btn-large', className]
    .filter(Boolean)
    .join(' ');
  return (
    <button type={type} className={`${classes} t-button-secondary`} {...rest}>
      {Icon ? <Icon size={20} strokeWidth={1.75} aria-hidden /> : null}
      {children}
    </button>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  /** Required: the button has no visible text. */
  label: string;
};

export function IconButton({
  icon: Icon,
  label,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={['icon-btn', className].filter(Boolean).join(' ')}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon size={20} strokeWidth={1.75} aria-hidden />
    </button>
  );
}
