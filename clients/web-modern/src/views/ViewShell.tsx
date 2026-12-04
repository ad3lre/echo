import type { ReactNode } from 'react';

type ViewShellProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
};

export function ViewShell({
  eyebrow,
  title,
  subtitle,
  actions,
  children,
}: ViewShellProps) {
  return (
    <section className="vw">
      <header className="vw-top">
        <div className="vw-heading">
          {eyebrow ? <p className="vw-eyebrow">{eyebrow}</p> : null}
          <h1 className="vw-title">{title}</h1>
          {subtitle ? <p className="vw-subtitle">{subtitle}</p> : null}
        </div>
        {actions ? <div className="vw-actions">{actions}</div> : null}
      </header>
      <div className="vw-body">{children}</div>
    </section>
  );
}
