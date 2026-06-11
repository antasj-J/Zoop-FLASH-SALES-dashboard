import { cn } from "@/lib/utils";

/** 56px header bar: title (left), context filters (center), primary action (right). */
export function PageHeader({
  title,
  center,
  actions,
  className,
}: {
  title: React.ReactNode;
  center?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "relative flex h-14 shrink-0 items-center gap-4 border-b border-[var(--border)] bg-[var(--surface)] px-6",
        "after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-gradient-to-r after:from-[var(--zoop-yellow)] after:via-[var(--blue)] after:to-transparent after:opacity-60",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        {typeof title === "string" ? (
          <h1 className="truncate text-xl font-semibold text-[var(--text-primary)]">
            {title}
          </h1>
        ) : (
          title
        )}
      </div>
      {center && <div className="flex min-w-0 flex-1 items-center justify-center">{center}</div>}
      {!center && <div className="flex-1" />}
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
