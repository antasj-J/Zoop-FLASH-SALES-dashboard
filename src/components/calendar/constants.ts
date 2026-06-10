export const START_HOUR = 7; // grid top
export const END_HOUR = 23; // grid bottom (11 PM)
export const HOUR_PX = 96; // 96px = 1 hour (UI guidelines §6)
export const SNAP_MIN = 15;
export const DAY_HEADER_PX = 40;

export const TOTAL_HOURS = END_HOUR - START_HOUR;
export const GRID_HEIGHT = TOTAL_HOURS * HOUR_PX;

export function minutesToY(minutesIntoDay: number): number {
  return ((minutesIntoDay - START_HOUR * 60) / 60) * HOUR_PX;
}

export function yToMinutes(y: number): number {
  return Math.round(((y / HOUR_PX) * 60 + START_HOUR * 60) / SNAP_MIN) * SNAP_MIN;
}
