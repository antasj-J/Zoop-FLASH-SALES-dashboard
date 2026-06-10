import { Sidebar } from "@/components/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SalesUIProvider } from "@/components/sales-ui-provider";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={250}>
      <div className="flex h-dvh overflow-hidden bg-[var(--bg)]">
        <Sidebar />
        <SalesUIProvider>
          <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        </SalesUIProvider>
      </div>
    </TooltipProvider>
  );
}
