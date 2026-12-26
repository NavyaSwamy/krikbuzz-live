import type { ReactNode } from "react";
import { AlertTriangle, Inbox, Loader2 } from "lucide-react";

export function LiveBadge({ status }: { status: string }) {
  if (status === "LIVE")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-red-400">
        <span className="live-dot h-1.5 w-1.5 rounded-full bg-red-500" /> Live
      </span>
    );
  if (status === "INNINGS_BREAK")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-goldbright">
        <span className="h-1.5 w-1.5 rounded-full bg-goldbright" /> Innings Break
      </span>
    );
  if (status === "COMPLETED")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-muted">
        Completed
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-sky-400">
      <span className="h-1.5 w-1.5 rounded-full bg-sky-400" /> Upcoming
    </span>
  );
}

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-muted">
      <Loader2 className="animate-spin text-gold" size={20} />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-8 text-center">
      <AlertTriangle className="text-red-400" size={28} />
      <p className="text-sm text-muted">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="rounded-full bg-gold-gradient px-4 py-1.5 text-sm font-bold text-ink">
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      <Inbox className="text-muted/50" size={30} />
      <p className="font-semibold text-paper">{title}</p>
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="font-display text-lg tracking-wide text-paper">{children}</h2>
      {right}
    </div>
  );
}

export function TeamBadge({ code, name }: { code: string; name: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold/40 bg-gold/10 font-display text-xs text-goldbright">
        {code}
      </span>
      <span className="text-sm font-semibold text-paper">{name}</span>
    </div>
  );
}
