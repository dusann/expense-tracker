import type { ReactNode } from 'react';

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page-header">
      <h1 className="t-title">{title}</h1>
      {children ? <div className="page-header-actions">{children}</div> : null}
    </header>
  );
}
