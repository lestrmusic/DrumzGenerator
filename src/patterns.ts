import { DNB_PATTERNS } from "./patterns/dnb";
import { HOUSE_PATTERNS } from "./patterns/house";
import type { BarFillSpec, StylePatternDef } from "./patterns/shared";
import { OTHER_PATTERNS } from "./patterns/other";
import {
  ACCENT_WEAK_GAIN_DB,
  BEATS_PER_BAR,
  EPS,
  FILL_BAR_INDEX,
  getGenreForStyle,
  HAT_DUCK_KICK_DB,
  HAT_DUCK_SNARE_DB,
  LIGHT_FILL_BAR_INDEX,
  SNARE_GHOST_GAIN_DB,
  SWING_OFFSETS,
  TOTAL_BARS,
  type DrumRole,
  type PatternEvent,
  type StyleName,
  type SwingAmount,
} from "./types";

const GRID_TICKS_PER_BEAT = 64;

const STYLE_PATTERNS: Record<StyleName, StylePatternDef> = {
  ...DNB_PATTERNS,
  ...HOUSE_PATTERNS,
  ...OTHER_PATTERNS,
};

function toGridTick(beat: number): number {
  return Math.round(beat * GRID_TICKS_PER_BEAT);
}

function buildTickSet(times: number[]): Set<number> {
  const set = new Set<number>();
  for (const t of times) {
    set.add(toGridTick(t));
  }
  return set;
}

function matchesTickSet(tickSet: Set<number>, beat: number): boolean {
  const tick = toGridTick(beat);
  return tickSet.has(tick) || tickSet.has(tick - 1) || tickSet.has(tick + 1);
}

function isWeak16th(inBar: number): boolean {
  return Math.abs((inBar % 0.5) - 0.25) < 1e-4;
}

function getFillEventsForRole(fill: BarFillSpec, barIndex: number, role: DrumRole): number[] {
  let offsets = fill.roles[role];
  if ((!offsets || offsets.length === 0) && role === "Snare Layer") {
    offsets = fill.roles.Snare;
  }
  if (!offsets || offsets.length === 0) return [];
  const barStart = barIndex * BEATS_PER_BAR;
  return offsets.map((off) => barStart + off);
}

export function buildRolePattern(
  style: StyleName,
  role: DrumRole,
  kickTimes: number[],
  snareTimes: number[],
  scToHat: boolean,
  scToHatAdd: boolean,
  scToThird: boolean,
  scFromKick: boolean,
  scFromSnare: boolean,
  swing: SwingAmount = "off",
  hatClosedTimes?: number[],
): PatternEvent[] {
  const def = STYLE_PATTERNS[style];
  const genre = getGenreForStyle(style);
  const halfBars = TOTAL_BARS / 2;
  const times: number[] = [];

  if (role === "Crash") {
    const offset = def.crashOffset ?? 0.0;
    times.push(offset, halfBars * BEATS_PER_BAR + offset);
  } else {
    const startBar = role === "Ride" || role === "Percussion" ? (def.rideStartBar ?? halfBars) : 0;
    const slotFn =
      role === "Kick"
        ? def.kick
        : role === "Snare"
          ? def.snare
          : role === "Snare Layer" || role === "Clap" || role === "Rim / Clap"
            ? (def.layer ?? def.snare)
            : role === "Snare Ghost" || role === "Snare Shuffle"
              ? def.ghost
              : role === "Hat" || role === "Hat Closed"
                ? def.hat
                : role === "Hat Add" || role === "Hat Open"
                  ? def.hatAdd
                  : role === "Ride" || role === "Percussion"
                    ? def.ride
                    : null;

    if (slotFn) {
      for (let b = startBar; b < TOTAL_BARS; b++) {
        const barStart = b * BEATS_PER_BAR;
        const m = b % 4;
        for (const off of slotFn(b, m)) {
          times.push(barStart + off);
        }
      }
    }
  }

  // Cut main groove on Bar 8 / Bar 16 when the fill specifies a Cut offset
  const filteredTimes = times.filter((t) => {
    const barIdx = Math.floor(t / BEATS_PER_BAR);
    const inBar = t - barIdx * BEATS_PER_BAR;
    if (barIdx === LIGHT_FILL_BAR_INDEX && def.bar8.cutOffset !== null && role !== "Crash") {
      return inBar < def.bar8.cutOffset - EPS;
    }
    if (barIdx === FILL_BAR_INDEX && def.bar16.cutOffset !== null && role !== "Crash") {
      return inBar < def.bar16.cutOffset - EPS;
    }
    return true;
  });

  // Append reworked multi-role Bar 8 and Bar 16 fills (including Crash fills)
  filteredTimes.push(...getFillEventsForRole(def.bar8, LIGHT_FILL_BAR_INDEX, role));
  filteredTimes.push(...getFillEventsForRole(def.bar16, FILL_BAR_INDEX, role));

  const totalBeats = TOTAL_BARS * BEATS_PER_BAR;
  const uniqueGridTimes: number[] = [];
  filteredTimes.sort((a, b) => a - b);
  for (const t of filteredTimes) {
    if (
      t >= 0 &&
      t < totalBeats - EPS &&
      (uniqueGridTimes.length === 0 || t - uniqueGridTimes[uniqueGridTimes.length - 1]! > EPS)
    ) {
      uniqueGridTimes.push(t);
    }
  }

  const [scTarget1, scTarget2, scTarget3] = genre.sidechain.targets;
  const isSidechainTarget =
    (role === scTarget1 && scToHat) ||
    (role === scTarget2 && scToHatAdd) ||
    (role === scTarget3 && scToThird);

  const effectiveScFromSnare = genre.sidechain.allowFromSnare && scFromSnare;
  const swingOffset = SWING_OFFSETS[swing];
  const roleSwingOffset = def.noSwingRoles?.includes(role) ? 0 : swingOffset;
  const kickTickSet = isSidechainTarget && scFromKick ? buildTickSet(kickTimes) : null;
  const snareTickSet = isSidechainTarget && effectiveScFromSnare ? buildTickSet(snareTimes) : null;

  const isHatChokeTarget =
    genre.id === "HOUSE" && role === "Hat Open" && hatClosedTimes && hatClosedTimes.length > 0;
  let chokeIdx = 0;

  return uniqueGridTimes.map((gridTime) => {
    const barIdx = Math.floor(gridTime / BEATS_PER_BAR);
    const inBar = gridTime - barIdx * BEATS_PER_BAR;
    const weak16th = isWeak16th(inBar);
    const startTime =
      roleSwingOffset > 0 && weak16th && gridTime + roleSwingOffset < totalBeats - EPS
        ? gridTime + roleSwingOffset
        : gridTime;

    let gainDb = 0;

    if (role === "Snare Ghost" || role === "Snare Shuffle") {
      gainDb = SNARE_GHOST_GAIN_DB;
    } else if (
      weak16th &&
      (role === "Hat" ||
        role === "Hat Add" ||
        role === "Hat Closed" ||
        role === "Percussion" ||
        (barIdx === FILL_BAR_INDEX &&
          (role === "Tom High" || role === "Tom Main" || role === "Tom Low")))
    ) {
      gainDb = ACCENT_WEAK_GAIN_DB;
    }

    if (isSidechainTarget && (kickTickSet || snareTickSet)) {
      const hitsKick = kickTickSet ? matchesTickSet(kickTickSet, startTime) : false;
      const hitsSnare = snareTickSet ? matchesTickSet(snareTickSet, startTime) : false;

      if (hitsKick && hitsSnare) {
        gainDb = Math.min(gainDb, HAT_DUCK_KICK_DB, HAT_DUCK_SNARE_DB);
      } else if (hitsKick) {
        gainDb = Math.min(gainDb, HAT_DUCK_KICK_DB);
      } else if (hitsSnare) {
        gainDb = Math.min(gainDb, HAT_DUCK_SNARE_DB);
      }
    }

    let forceCutAt: number | undefined;

    if (barIdx === LIGHT_FILL_BAR_INDEX && def.bar8.cutOffset !== null && role !== "Crash") {
      if (inBar < def.bar8.cutOffset - EPS) {
        forceCutAt = barIdx * BEATS_PER_BAR + def.bar8.cutOffset;
      }
    } else if (barIdx === FILL_BAR_INDEX) {
      if (role !== "Crash" && def.bar16.cutOffset !== null && inBar < def.bar16.cutOffset - EPS) {
        forceCutAt = barIdx * BEATS_PER_BAR + def.bar16.cutOffset;
      }
      if (def.bar16.vacuumCuts) {
        for (const vCut of def.bar16.vacuumCuts) {
          if (inBar < vCut - EPS) {
            const cutBeat = barIdx * BEATS_PER_BAR + vCut;
            forceCutAt = forceCutAt !== undefined ? Math.min(forceCutAt, cutBeat) : cutBeat;
          }
        }
      }
    }

    if (isHatChokeTarget && hatClosedTimes) {
      while (chokeIdx < hatClosedTimes.length && hatClosedTimes[chokeIdx]! <= startTime + EPS) {
        chokeIdx++;
      }
      if (chokeIdx < hatClosedTimes.length) {
        const chokeTime = hatClosedTimes[chokeIdx]!;
        forceCutAt = forceCutAt !== undefined ? Math.min(forceCutAt, chokeTime) : chokeTime;
      }
    }

    return { startTime, gainDb, forceCutAt };
  });
}
