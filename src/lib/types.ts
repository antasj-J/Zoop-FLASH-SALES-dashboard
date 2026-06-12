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
  visitBy: string | null;
  linkrunnerUrl: string | null;
  avgPriceInr: number | null;
  contactHandle: string | null;
  lastContactAt: string | null;
  nextFollowupAt: string | null;
  notes: string | null;
  repeatCadence: string | null;
  hasPhoto: boolean;
  posterCategory: string | null;
  posterSubcats: string[] | null;
  posterTheme: string;
  livesDone: number;
  booked: number;
  cancelled: number;
  totalGmv: number;
  totalOrders: number;
  lastLiveAt: string | null;
  avgGmvPerLive: number | null;
}

export interface SaleDTO {
  id: string;
  fsNumber: number;
  displayNo: number | null;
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
  prepSkipped: string[];
  linkrunnerUrl: string | null;
  ordersCount: number | null;
  netGmvInr: number | null;
  notes: string | null;
  createdByUserId: string | null;
  createdByName: string | null;
  endsAt: string;
  hasClash: boolean;
  clashWith: { id: string; fsNumber: number; sellerName: string }[];
  // Performance metrics (old Dashboard tab)
  metrics: SaleMetrics;
}

export interface SaleMetrics {
  zoopFollowers: number | null;
  inLiveSignups: number | null;
  downloadsDriven: number | null;
  purchasesByDownloaders: number | null;
  viewStarts: number | null;
  uniqueViewers: number | null;
  watched3min: number | null;
  peakConcurrent: number | null;
  addToCarts: number | null;
  sellerAttributedOrders: number | null;
  unattributedOrders: number | null;
  paidCampaignOrders: number | null;
  uniqueBuyers: number | null;
  metaSpendInr: number | null;
  aisensyInr: number | null;
  discountsInr: number | null;
  totalCostsInr: number | null;
  profitLossInr: number | null;
}

export const METRIC_FIELDS: { key: keyof SaleMetrics; label: string; money?: boolean }[] = [
  { key: "zoopFollowers", label: "Followers" },
  { key: "inLiveSignups", label: "In-live signups" },
  { key: "downloadsDriven", label: "Downloads" },
  { key: "viewStarts", label: "View starts" },
  { key: "uniqueViewers", label: "Unique viewers" },
  { key: "watched3min", label: "Watched >3min" },
  { key: "peakConcurrent", label: "Peak concurrent" },
  { key: "addToCarts", label: "Add to carts" },
  { key: "uniqueBuyers", label: "Unique buyers" },
  { key: "metaSpendInr", label: "Meta spend", money: true },
  { key: "aisensyInr", label: "Aisensy", money: true },
  { key: "discountsInr", label: "Discounts", money: true },
  { key: "totalCostsInr", label: "Total costs", money: true },
  { key: "profitLossInr", label: "Profit/(Loss)", money: true },
];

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
