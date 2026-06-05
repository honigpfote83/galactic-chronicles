"use client";

import { ReactNode } from "react";

export function PageTitle({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="heading text-3xl text-gold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-nebula-soft/70">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="panel p-4">
      <div className="label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint && <div className="mt-1 text-xs text-nebula-soft/60">{hint}</div>}
    </div>
  );
}

export function Section({
  title,
  children,
  right,
}: {
  title: string;
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <section className="panel mb-6 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="heading text-xl text-nebula-soft">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="panel p-10 text-center text-nebula-soft/60">{children}</div>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center py-20 text-nebula-soft/60">
      <span className="animate-pulse">Scanning the galaxy…</span>
    </div>
  );
}
