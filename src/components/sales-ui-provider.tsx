"use client";

import { createContext, useCallback, useContext, useMemo, useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSales, useSellers, useUsers } from "@/hooks/queries";
import { SaleModal, type SalePrefill } from "@/components/sale-modal";
import { SaleDrawer } from "@/components/sale-drawer";
import { SellerEditModal } from "@/components/sellers-view";
import { createSeller, getUserIdByName } from "@/server/actions";
import { useCurrentUser } from "@/components/user-context";
import { popPikachu } from "@/components/pikachu";
import { istDateKey, istTimeValue } from "@/lib/time";
import type { SaleDTO } from "@/lib/types";

interface SalesUI {
  openCreate: (prefill?: SalePrefill) => void;
  openCreateAt: (dateISO: string, timeHHmm: string) => void;
  openSale: (id: string) => void;
  closeDrawer: () => void;
  currentUserId: string | null;
}

const Ctx = createContext<SalesUI>({
  openCreate: () => {},
  openCreateAt: () => {},
  openSale: () => {},
  closeDrawer: () => {},
  currentUserId: null,
});

export const useSalesUI = () => useContext(Ctx);

export function SalesUIProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const { data: sales = [] } = useSales();
  const { data: sellers = [] } = useSellers();
  const { data: users = [] } = useUsers();
  const { currentUser } = useCurrentUser();

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [prefill, setPrefill] = useState<SalePrefill>({});
  const [drawerSaleId, setDrawerSaleId] = useState<string | null>(null);
  const [editSellerId, setEditSellerId] = useState<string | null>(null);

  // Keep user ID in sync with selected operator name
  useEffect(() => {
    if (!currentUser || currentUser === "Guest") { setCurrentUserId(null); return; }
    const u = users.find((u) => u.name === currentUser);
    if (u) setCurrentUserId(u.id);
    else getUserIdByName(currentUser).then((id) => setCurrentUserId(id));
  }, [currentUser, users]);

  const openCreate = useCallback((p: SalePrefill = {}) => {
    setMode("create");
    setPrefill(p);
    setModalOpen(true);
  }, []);

  const openCreateAt = useCallback((dateISO: string, timeHHmm: string) => {
    openCreate({ dateISO, timeHHmm });
  }, [openCreate]);

  const openSale = useCallback((id: string) => setDrawerSaleId(id), []);
  const closeDrawer = useCallback(() => setDrawerSaleId(null), []);

  const openEdit = useCallback((sale: SaleDTO) => {
    setMode("edit");
    setPrefill({
      saleId: sale.id,
      sellerId: sale.sellerId,
      pocUserId: sale.pocUserId,
      dateISO: istDateKey(sale.startsAt),
      timeHHmm: istTimeValue(sale.startsAt),
      durationMin: sale.durationMin,
      stage: sale.stage,
      customerDiscountPct: sale.customerDiscountPct,
      sellerBornePct: sale.sellerBornePct,
      capInr: sale.capInr,
      notes: sale.notes,
    });
    setModalOpen(true);
    setDrawerSaleId(null);
  }, []);

  const openDuplicate = useCallback((sale: SaleDTO) => {
    const d = new Date(istDateKey(sale.startsAt) + "T00:00:00");
    d.setDate(d.getDate() + 7);
    openCreate({
      sellerId: sale.sellerId,
      pocUserId: sale.pocUserId,
      dateISO: d.toISOString().slice(0, 10),
      timeHHmm: istTimeValue(sale.startsAt),
      durationMin: sale.durationMin,
      customerDiscountPct: sale.customerDiscountPct,
      sellerBornePct: sale.sellerBornePct,
      capInr: sale.capInr,
    });
    setDrawerSaleId(null);
  }, [openCreate]);

  const handleCreateSeller = useCallback(async (name: string, ownerUserId: string): Promise<string> => {
    const { id } = await createSeller({ name, stage: "lead", ownerUserId });
    await qc.invalidateQueries({ queryKey: ["sellers"] });
    return id;
  }, [qc]);

  const value = useMemo<SalesUI>(
    () => ({ openCreate, openCreateAt, openSale, closeDrawer, currentUserId }),
    [openCreate, openCreateAt, openSale, closeDrawer, currentUserId],
  );

  const drawerSale = drawerSaleId ? (sales.find((s) => s.id === drawerSaleId) ?? null) : null;

  return (
    <Ctx.Provider value={value}>
      {children}
      <SaleModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        mode={mode}
        prefill={prefill}
        sellers={sellers}
        users={users}
        allSales={sales}
        currentUserId={currentUserId ?? ""}
        currentUserName={currentUser ?? undefined}
        onCreateSeller={handleCreateSeller}
        onChangeSellerPoc={(id) => setEditSellerId(id)}
        onSaved={() => { popPikachu(); qc.invalidateQueries(); }}
        onDuplicate={(base) => openCreate(base)}
      />
      <SellerEditModal
        seller={editSellerId ? (sellers.find((s) => s.id === editSellerId) ?? null) : null}
        users={users}
        onClose={() => setEditSellerId(null)}
        onSaved={() => qc.invalidateQueries()}
      />
      <SaleDrawer
        sale={drawerSale}
        users={users}
        onClose={closeDrawer}
        onEdit={openEdit}
        onDuplicate={openDuplicate}
        currentUserName={currentUser ?? undefined}
      />
    </Ctx.Provider>
  );
}
