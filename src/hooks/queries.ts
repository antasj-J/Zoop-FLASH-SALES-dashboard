"use client";

import { useQuery } from "@tanstack/react-query";
import type { SaleDTO, SellerDTO, UserDTO, ScoreboardRow, ActivityDTO } from "@/lib/types";

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export function useSales(initialData?: SaleDTO[]) {
  return useQuery({
    queryKey: ["sales"],
    queryFn: () => fetchJson<SaleDTO[]>("/api/sales"),
    initialData,
  });
}

export function useSellers(initialData?: SellerDTO[]) {
  return useQuery({
    queryKey: ["sellers"],
    queryFn: () => fetchJson<SellerDTO[]>("/api/sellers"),
    initialData,
  });
}

export function useUsers(initialData?: UserDTO[]) {
  return useQuery({
    queryKey: ["users"],
    queryFn: () => fetchJson<UserDTO[]>("/api/users"),
    initialData,
  });
}

export function useScoreboard(initialData?: ScoreboardRow[]) {
  return useQuery({
    queryKey: ["scoreboard"],
    queryFn: () => fetchJson<ScoreboardRow[]>("/api/scoreboard"),
    initialData,
  });
}

export function useSaleActivity(saleId: string | null) {
  return useQuery({
    queryKey: ["activity", saleId],
    queryFn: () => fetchJson<ActivityDTO[]>(`/api/sales/${saleId}/activity`),
    enabled: !!saleId,
  });
}
