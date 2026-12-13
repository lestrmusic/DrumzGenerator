import type { DrumRole } from "../types";

export interface BarFillSpec {
  cutOffset: number | null;
  vacuumCuts?: readonly number[];
  roles: Partial<Record<DrumRole, readonly number[]>>;
}

export type BarSlotFn = (b: number, m: number) => readonly number[];

export interface StylePatternDef {
  crashOffset?: number;
  rideStartBar?: number;
  noSwingRoles?: readonly DrumRole[];
  kick: BarSlotFn;
  snare: BarSlotFn;
  layer?: BarSlotFn;
  ghost: BarSlotFn;
  hat: BarSlotFn;
  hatAdd: BarSlotFn;
  ride: BarSlotFn;
  bar8: BarFillSpec;
  bar16: BarFillSpec;
}

export const EMPTY: readonly number[] = [];
export const QUARTER_NOTES: readonly number[] = [0.0, 1.0, 2.0, 3.0];
export const OFFBEAT_NOTES: readonly number[] = [0.5, 1.5, 2.5, 3.5];
export const EIGHTH_NOTES: readonly number[] = [0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5];
export const WEAK_16THS: readonly number[] = [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25, 3.75];
export const ALL_16THS: readonly number[] = [
  0.0, 0.25, 0.5, 0.75,
  1.0, 1.25, 1.5, 1.75,
  2.0, 2.25, 2.5, 2.75,
  3.0, 3.25, 3.5, 3.75,
];
