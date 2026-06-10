import { endsAt } from "./time";

export interface ClashCandidate {
  id: string;
  fsNumber: number;
  sellerName: string;
  startsAt: string; // ISO
  durationMin: number;
  stage: string;
}

/** Two windows clash if they overlap at all (spec §2.3). Cancelled never clash. */
export function windowsOverlap(
  aStart: Date,
  aDur: number,
  bStart: Date,
  bDur: number,
): boolean {
  const aEnd = endsAt(aStart, aDur).getTime();
  const bEnd = endsAt(bStart, bDur).getTime();
  return aStart.getTime() < bEnd && bStart.getTime() < aEnd;
}

/**
 * Given a proposed/existing window and the full set of sales, return all
 * non-cancelled sales (excluding self) whose live windows overlap.
 */
export function findClashes(
  selfId: string | null,
  startsAt: Date,
  durationMin: number,
  all: ClashCandidate[],
): ClashCandidate[] {
  return all.filter((c) => {
    if (c.id === selfId) return false;
    if (c.stage === "cancelled") return false;
    return windowsOverlap(startsAt, durationMin, new Date(c.startsAt), c.durationMin);
  });
}
