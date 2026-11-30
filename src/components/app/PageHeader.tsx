import { useLang, localize } from "@/lib/i18n";
import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, icon, action }: { title: string; subtitle?: string; icon?: ReactNode; action?: ReactNode }) {
  useLang();
  return (
    <div className="mb-5 flex items-start gap-3 animate-rise">
      {localize(icon && <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-muted text-primary">{localize(icon)}</span>)}
      <div className="min-w-0 flex-1">
        <h1 className="font-display text-2xl font-semibold leading-tight">{localize(title)}</h1>
        {localize(subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{localize(subtitle)}</p>)}
      </div>
      {localize(action)}
    </div>
  );
}
