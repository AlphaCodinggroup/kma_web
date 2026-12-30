import { Loader2 } from "lucide-react";
import { cn } from "@shared/lib/cn";

type Props = {
  text?: string;
  className?: string;
};

export const Loading: React.FC<Props> = ({ text, className }) => {
  return (
    <div
      role="status"
      aria-label={text ?? "Loading"}
      aria-live="polite"
      className={cn("w-full py-4", className)}
    >
      <div className="mb-4 flex items-center gap-2 text-sm font-medium text-[var(--kma-muted)]">
        <Loader2
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-[var(--kma-primary)] motion-safe:animate-spin"
        />
        <span>{text ?? "Loading…"}</span>
      </div>
      <div aria-hidden="true" className="space-y-3 motion-safe:animate-pulse">
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className="flex min-h-16 items-center gap-4 rounded-lg border border-[var(--kma-border)] bg-[var(--kma-subtle)] px-4 py-3"
          >
            <div className="h-9 w-9 shrink-0 rounded-md bg-[var(--kma-border)]" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3 w-2/3 rounded-full bg-[var(--kma-border)]" />
              <div className="h-2.5 w-1/3 rounded-full bg-[var(--kma-border)] opacity-75" />
            </div>
            <div className="hidden h-5 w-16 shrink-0 rounded-full bg-[var(--kma-border)] opacity-75 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
};
