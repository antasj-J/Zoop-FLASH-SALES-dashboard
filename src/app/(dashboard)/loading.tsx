import { Skeleton } from "@/components/ui/misc";
import { PikachuSpinner } from "@/components/pikachu";

export default function Loading() {
  return (
    <>
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-6">
        <PikachuSpinner size={22} />
        <Skeleton className="h-7 w-40" />
        <div className="flex-1" />
        <Skeleton className="h-9 w-44" />
      </div>
      <div className="flex-1 p-6">
        <div className="grid h-full grid-cols-7 gap-px">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
