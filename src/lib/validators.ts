import { z } from "zod";
import { SALE_STAGES, PAYOUT_STATUSES, SELLER_STAGES } from "./domain";

const optionalPct = z.union([z.number(), z.nan()]).nullable().optional()
  .transform((v) => (v == null || Number.isNaN(v) ? null : v));
const optionalInt = z.union([z.number(), z.nan()]).nullable().optional()
  .transform((v) => (v == null || Number.isNaN(v) ? null : Math.round(v)));

export const saleInputSchema = z.object({
  sellerId:    z.string().uuid({ message: "Pick a seller" }),
  pocUserId:   z.string().uuid({ message: "Pick a POC" }),
  dateISO:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeHHmm:    z.string().regex(/^\d{2}:\d{2}$/),
  durationMin: z.number().int().min(15).max(600).default(90),
  stage:       z.enum(SALE_STAGES).default("date_locked"),
  streamIds:   z.array(z.string()).nullable().optional(),
  customerDiscountPct: optionalPct,
  sellerBornePct:      optionalPct,
  capInr:              optionalInt,
  payoutStatus: z.enum(PAYOUT_STATUSES).default("na"),
  prepBannerDone:         z.boolean().default(false),
  prepScheduledLiveDone:  z.boolean().default(false),
  prepClevertapDone:      z.boolean().default(false),
  prepWaBroadcastDone:    z.boolean().default(false),
  linkrunnerUrl: z.string().url().nullable().optional().or(z.literal("").transform(() => null)),
  ordersCount: optionalInt,
  netGmvInr:   optionalInt,
  notes:       z.string().max(5000).nullable().optional(),
});

export type SaleInput = z.input<typeof saleInputSchema>;
export type SaleParsed = z.output<typeof saleInputSchema>;

export const sellerInputSchema = z.object({
  name:           z.string().min(1).max(200),
  ownerUserId:    z.string().uuid().nullable().optional(),
  stage:          z.enum(SELLER_STAGES).default("lead"),
  location:       z.string().max(200).nullable().optional(),
  visitBy:        z.string().max(200).nullable().optional(),
  avgPriceInr:    optionalInt,
  contactHandle:  z.string().max(200).nullable().optional(),
  lastContactAt:  z.string().nullable().optional(),
  nextFollowupAt: z.string().nullable().optional(),
  notes:          z.string().max(5000).nullable().optional(),
  repeatCadence:  z.string().max(200).nullable().optional(),
});
