import { type ReactNode, useId } from 'react';

type Props = {
  title?: string;
  /** Right side of the header (a link or button). */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Padding around the children (off for lists that run edge to edge). */
  padded?: boolean;
};

export function Card({ title, action, children, className, padded }: Props) {
  const titleId = useId();
  return (
    <section
      className={['card', className].filter(Boolean).join(' ')}
      aria-labelledby={title ? titleId : undefined}
    >
      {title ? (
        <header className="card-header">
          <h2 id={titleId} className="t-row-title-strong">
            {title}
          </h2>
          {action}
        </header>
      ) : null}
      {padded ? <div className={title ? 'card-body' : 'card-pad'}>{children}</div> : children}
    </section>
  );
}
