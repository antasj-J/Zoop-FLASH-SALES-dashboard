import { Sidebar } from "@/components/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SalesUIProvider } from "@/components/sales-ui-provider";
import { PosterJobsProvider } from "@/components/poster-jobs";
import { PikachuToaster } from "@/components/pikachu";
import { IdentityGate } from "@/components/identity-gate";
import { PrepDock } from "@/components/prep-dock";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={250}>
      <PosterJobsProvider>
        <div className="flex h-dvh overflow-hidden bg-[var(--bg)]">
          <Sidebar />
          <SalesUIProvider>
            <div className="flex min-w-0 flex-1 flex-col">{children}</div>
            <PrepDock />
          </SalesUIProvider>
        </div>
        <PikachuToaster />
        <IdentityGate />
      </PosterJobsProvider>
    </TooltipProvider>
  );
}
