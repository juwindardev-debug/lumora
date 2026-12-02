import Link from "next/link";
import type { ReactNode } from "react";

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="w-full max-w-md">
      <Link href="/" className="mb-8 flex items-center justify-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-[var(--radius-md)] bg-gold font-display text-lg font-bold text-gold-foreground">
          L
        </span>
        <span className="font-display text-xl font-semibold tracking-tight text-fg">Lumora</span>
      </Link>
      <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-7">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">{title}</h1>
        {subtitle ? <p className="mt-1.5 text-sm text-muted">{subtitle}</p> : null}
        <div className="mt-6">{children}</div>
      </div>
      {footer ? <div className="mt-5 text-center text-sm text-muted">{footer}</div> : null}
    </div>
  );
}
