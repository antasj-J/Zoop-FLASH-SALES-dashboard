import type { SaleStage, SellerStage, PayoutStatus } from "./domain";

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  role: "operator";
  active: boolean;
}

export interface SellerDTO {
  id: string;
  name: string;
  ownerUserId: string | null;
  ownerName: string | null;
  stage: SellerStage;
  location: string | null;
  avgPriceInr: number | null;
  contactHandle: string | null;
  lastContactAt: string | null;
  nextFollowupAt: string | null;
  notes: string | null;
  repeatCadence: string | null;
  livesDone: number;
  lastLiveAt: string | null;
  avgGmvPerLive: number | null;
}

export interface SaleDTO {
  id: string;
  fsNumber: number;
  sellerId: string;
  sellerName: string;
  pocUserId: string;
  pocName: string;
  startsAt: string;
  durationMin: number;
  stage: SaleStage;
  streamIds: string[] | null;
  customerDiscountPct: number | null;
  sellerBornePct: number | null;
  zoopBornePct: number | null;
  capInr: number | null;
  payoutStatus: PayoutStatus;
  prepBannerDone: boolean;
  prepScheduledLiveDone: boolean;
  prepClevertapDone: boolean;
  prepWaBroadcastDone: boolean;
  linkrunnerUrl: string | null;
  ordersCount: number | null;
  netGmvInr: number | null;
  notes: string | null;
  createdByUserId: string | null;
  createdByName: string | null;
  endsAt: string;
  hasClash: boolean;
  clashWith: { id: string; fsNumber: number; sellerName: string }[];
}

export interface ActivityDTO {
  id: string;
  action: string;
  detail: string | null;
  actorName: string | null;
  createdAt: string;
}

export interface ScoreboardRow {
  userId: string;
  name: string;
  role: "operator";
  upcoming7d: number;
  salesRun: number;
  cancelled: number;
  totalOrders: number;
  totalGmv: number;
  payoutsPending: number;
  avgGmvPerSale: number | null;
}
