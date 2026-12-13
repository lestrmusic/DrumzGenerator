import type { HouseStyleName } from "../types";
import {
  ALL_16THS,
  EIGHTH_NOTES,
  EMPTY,
  OFFBEAT_NOTES,
  QUARTER_NOTES,
  WEAK_16THS,
  type StylePatternDef,
} from "./shared";

// HOUSE roles:
//   hat    -> Hat Closed (16th / shuffle / shaker pulse)
//   hatAdd -> Hat Open   (909 offbeat [0.5, 1.5, 2.5, 3.5] + style accents, choked by Hat Closed)
//   layer  -> Clap       (primary backbeat)
//   snare  -> Snare      (complementary backbeat / groove accents)
//   ghost  -> Snare Shuffle (-9 dB, ALWAYS included in every Bar 16 1-bar fill)
//   ride   -> Percussion (bars 9-16)
export const HOUSE_PATTERNS: Record<HouseStyleName, StylePatternDef> = {
  DEEP: {
    kick: (_b, m) => (m === 1 ? [0.0, 1.0, 2.0, 3.0, 3.75] : QUARTER_NOTES),
    layer: () => [1.0, 3.0],
    snare: (_b, m) => (m === 3 ? [1.0, 3.0, 3.5] : [1.0, 3.0]),
    ghost: (_b, m) => (m === 1 ? [0.75, 2.25] : [0.75, 2.25, 3.75]),
    hat: () => [0.25, 0.75, 1.75, 2.25, 2.75, 3.75],
    hatAdd: () => OFFBEAT_NOTES,
    ride: () => [0.5, 2.5],
    bar8: {
      cutOffset: 3.0,
      roles: { "Snare Shuffle": [2.75, 3.25], "Tom High": [3.0], "Tom Low": [3.5], "Hat Open": [3.5] },
    },
    bar16: {
      cutOffset: 0.0,
      vacuumCuts: [3.75],
      roles: {
        Kick: [0.0, 1.0, 2.0, 3.25],
        Clap: [1.0, 3.0],
        "Snare Shuffle": [0.75, 1.75, 2.75],
        "Tom High": [1.5, 2.25],
        "Tom Main": [2.5, 3.0],
        "Tom Low": [3.5],
        "Hat Open": [0.5, 2.5],
      },
    },
  },
  TECH: {
    kick: (_b, m) => (m === 3 ? [0.0, 1.0, 2.0, 3.5] : QUARTER_NOTES),
    layer: () => [1.0, 3.0],
    snare: (_b, m) => (m === 1 || m === 3 ? [1.0, 3.0] : EMPTY),
    ghost: (_b, m) =>
      m === 1 ? [0.75, 1.75, 3.5] : m === 3 ? [0.75, 1.75, 3.25] : [1.75, 3.75],
    hat: () => WEAK_16THS,
    hatAdd: () => OFFBEAT_NOTES,
    ride: () => EIGHTH_NOTES,
    bar8: {
      cutOffset: 2.75,
      roles: { Clap: [3.0], Snare: [3.0, 3.5], Kick: [3.25], "Tom Low": [3.75], "Hat Open": [3.5] },
    },
    bar16: {
      cutOffset: 0.0,
      vacuumCuts: [3.75],
      roles: {
        Kick: [0.0, 1.0, 1.5, 2.5],
        Clap: [1.0, 3.0, 3.5],
        Snare: [3.0, 3.5],
        "Snare Shuffle": [0.75, 1.25, 2.75],
        "Tom High": [1.75, 2.25],
        "Tom Main": [2.0, 2.5],
        "Tom Low": [3.25],
        "Hat Open": [0.5, 2.5, 3.5],
      },
    },
  },
  UK: {
    rideStartBar: 0,
    kick: (_b, m) =>
      m === 1 ? [0.0, 1.0, 2.0, 2.75, 3.0] : m === 3 ? [0.0, 1.0, 2.0, 3.5] : QUARTER_NOTES,
    layer: () => [1.0, 3.0],
    snare: () => [1.0, 3.0],
    ghost: (_b, m) => (m === 1 ? [1.75, 2.25, 3.75] : [1.75, 2.25, 3.25]),
    hat: () => [0.0, 0.5, 0.75, 1.0, 1.5, 1.75, 2.0, 2.5, 2.75, 3.0, 3.5, 3.75],
    hatAdd: () => OFFBEAT_NOTES,
    ride: () => OFFBEAT_NOTES,
    bar8: {
      cutOffset: 2.5,
      roles: {
        Kick: [2.5, 3.25],
        "Snare Shuffle": [2.75],
        Clap: [3.0],
        Snare: [3.0, 3.5],
        "Tom Low": [3.75],
        "Hat Open": [2.5, 3.5],
      },
    },
    bar16: {
      cutOffset: 0.0,
      roles: {
        Kick: [0.0, 1.5, 2.25],
        Clap: [1.0, 3.0, 3.75],
        Snare: [1.0, 2.0, 2.5, 3.0, 3.5, 3.75],
        "Snare Shuffle": [0.75, 1.25, 1.75, 3.25],
        "Tom High": [2.0, 2.75],
        "Tom Main": [2.5, 3.0],
        "Tom Low": [3.5],
        Percussion: [1.0, 2.0, 3.0, 3.5],
      },
    },
  },
  UKG: {
    kick: (_b, m) =>
      m === 0 || m === 2 ? [0.0, 1.0, 2.5, 3.0] : m === 1 ? QUARTER_NOTES : [0.0, 1.0, 2.5],
    layer: (_b, m) => (m === 3 ? [1.0, 2.75] : [1.0, 3.0]),
    snare: (_b, m) => (m === 3 ? [1.0, 2.75] : [1.0, 3.0]),
    ghost: (_b, m) => (m === 3 ? [0.75, 2.25, 3.5] : [0.75, 2.25, 3.75]),
    hat: () => [0.5, 0.75, 1.5, 1.75, 2.5, 2.75, 3.5, 3.75],
    hatAdd: () => [0.5, 2.5],
    ride: () => [0.5, 0.75, 2.5, 2.75],
    bar8: {
      cutOffset: null,
      roles: { "Tom High": [1.75, 3.0], "Tom Low": [3.25] },
    },
    bar16: {
      cutOffset: 0.0,
      roles: {
        Kick: [0.0, 1.0, 2.5, 3.5],
        Clap: [1.0, 2.75],
        Snare: [1.0, 2.75],
        "Snare Shuffle": [0.75, 1.75, 3.0],
        "Tom High": [1.5, 2.0],
        "Tom Main": [2.25, 3.25],
        "Tom Low": [3.5, 3.75],
        "Hat Closed": [0.5, 0.75, 2.5, 2.75, 3.5, 3.75],
      },
    },
  },
  AFRO: {
    kick: (_b, m) => (m === 3 ? [0.0, 1.0, 2.0, 3.5] : QUARTER_NOTES),
    layer: (_b, m) => (m === 0 || m === 2 ? [3.0] : [1.0, 3.0]),
    snare: (_b, m) => (m === 1 || m === 3 ? [1.0, 3.0] : EMPTY),
    ghost: () => [0.75, 1.5, 2.25, 2.75, 3.75],
    hat: () => [0.0, 0.5, 0.75, 1.0, 1.5, 1.75, 2.0, 2.5, 2.75, 3.0, 3.5, 3.75],
    hatAdd: () => [0.75, 1.5, 2.75, 3.5],
    ride: () => [0.0, 0.75, 1.5, 2.0, 2.75, 3.5],
    bar8: {
      cutOffset: null,
      roles: { "Tom High": [1.75, 2.5], "Tom Low": [3.25] },
    },
    bar16: {
      cutOffset: 0.0,
      roles: {
        Kick: [0.0, 1.0, 2.0, 3.5],
        Clap: [1.0, 3.0, 3.75],
        Snare: [3.0, 3.75],
        "Snare Shuffle": [0.75, 1.75, 2.5, 3.25],
        "Tom High": [1.5, 2.25],
        "Tom Main": [2.0, 3.0],
        "Tom Low": [2.75, 3.5],
        Percussion: [0.0, 0.75, 2.0, 2.75, 3.5],
      },
    },
  },
  WONKY: {
    kick: (_b, m) =>
      m === 1 ? [0.0, 1.0, 2.25, 3.0] : m === 3 ? [0.0, 0.75, 2.0, 2.75] : QUARTER_NOTES,
    layer: (_b, m) =>
      m === 1 ? [1.0, 3.25] : m === 3 ? [1.0, 2.5, 3.5] : [1.0, 3.0],
    snare: (_b, m) => (m === 3 ? [1.0, 2.5, 3.5] : [1.0, 3.0]),
    ghost: (_b, m) =>
      m === 1 ? [0.5, 1.75] : m === 3 ? [1.5, 3.25] : [1.25, 2.75],
    hat: () => [0.5, 1.25, 1.5, 2.5, 3.25, 3.5],
    hatAdd: () => [0.25, 2.25, 3.75],
    ride: () => [0.5, 1.75, 2.5, 3.75],
    bar8: {
      cutOffset: 2.75,
      roles: { Kick: [2.75], "Tom High": [3.0], Clap: [3.25], Snare: [3.25], "Tom Low": [3.75], "Hat Open": [3.25] },
    },
    bar16: {
      cutOffset: 0.0,
      vacuumCuts: [2.5, 3.75],
      roles: {
        Kick: [0.0, 1.0, 2.0, 3.5],
        Clap: [1.0, 3.0],
        Snare: [1.0, 3.0],
        "Snare Shuffle": [0.75, 1.5, 2.75],
        "Tom High": [1.75, 2.25],
        "Tom Main": [2.0, 3.0],
        "Tom Low": [3.25],
        "Hat Closed": [0.5, 1.25, 2.25, 3.5],
      },
    },
  },
  BASS: {
    kick: (_b, m) =>
      m === 1 ? [0.0, 1.0, 2.0, 3.0, 3.5] : m === 3 ? [0.0, 0.5, 1.0, 2.0, 3.0] : QUARTER_NOTES,
    layer: (_b, m) => (m === 3 ? [1.0, 3.0, 3.75] : [1.0, 3.0]),
    snare: (_b, m) => (m === 3 ? [1.0, 3.0, 3.75] : [1.0, 3.0]),
    ghost: (_b, m) => (m === 1 ? [2.75] : m === 3 ? [2.25, 3.25] : EMPTY),
    hat: (_b, m) =>
      m === 1 || m === 3 ? [0.0, 0.5, 1.5, 1.75, 2.0, 2.5, 3.5] : [0.0, 0.5, 1.5, 2.0, 2.5, 3.5],
    hatAdd: () => OFFBEAT_NOTES,
    ride: () => [0.0, 0.5, 2.0, 2.5],
    bar8: {
      cutOffset: 2.5,
      roles: { Kick: [2.5, 2.75], Clap: [3.0, 3.75], Snare: [3.0, 3.75], "Tom Low": [3.25, 3.5], "Hat Open": [2.5, 3.5] },
    },
    bar16: {
      cutOffset: 0.0,
      roles: {
        Kick: [0.0, 1.0, 2.25, 3.0],
        Clap: [1.0, 2.5, 3.25, 3.75],
        Snare: [1.0, 2.5, 3.25, 3.5, 3.75],
        "Snare Shuffle": [0.75, 1.75, 2.75],
        "Tom High": [1.5, 2.0],
        "Tom Main": [2.5, 3.0],
        "Tom Low": [3.25, 3.5],
        "Hat Open": [0.5, 2.5, 3.5],
      },
    },
  },
  TRANCY: {
    kick: () => QUARTER_NOTES,
    layer: () => [1.0, 3.0],
    snare: () => [1.0, 3.0],
    ghost: (_b, m) => (m === 1 ? [3.75] : m === 3 ? [3.25, 3.5, 3.75] : EMPTY),
    hat: () => ALL_16THS,
    hatAdd: () => OFFBEAT_NOTES,
    ride: () => EIGHTH_NOTES,
    bar8: {
      cutOffset: 3.0,
      roles: { Kick: [3.0], Clap: [3.5], Snare: [3.5], "Hat Open": [3.5] },
    },
    bar16: {
      cutOffset: 0.0,
      vacuumCuts: [3.75],
      roles: {
        Kick: [0.0, 1.0, 2.0, 3.0],
        Clap: [1.0, 3.5],
        Snare: [1.0, 3.5],
        "Snare Shuffle": [0.75, 1.5, 2.25, 2.75, 3.25],
        "Tom High": [1.75, 2.5],
        "Tom Main": [2.0, 3.0],
        "Tom Low": [2.75, 3.25],
        Crash: [3.5],
      },
    },
  },
  FRENCH: {
    kick: (_b, m) =>
      m === 1
        ? [0.0, 1.0, 1.75, 2.0, 3.0]
        : m === 3
          ? [0.0, 0.75, 1.0, 2.0, 3.0, 3.5]
          : [0.0, 1.0, 2.0, 2.75, 3.0],
    layer: (_b, m) => (m === 3 ? [1.0, 2.5, 3.0] : [1.0, 3.0]),
    snare: (_b, m) => (m === 3 ? [1.0, 2.5, 3.0] : [1.0, 3.0]),
    ghost: (_b, m) => (m === 1 ? [2.5, 3.5] : m === 3 ? [1.5, 3.75] : [1.5, 3.5]),
    hat: () => EIGHTH_NOTES,
    hatAdd: () => OFFBEAT_NOTES,
    ride: () => QUARTER_NOTES,
    bar8: {
      cutOffset: 2.0,
      roles: { Clap: [2.0, 3.0], Snare: [2.0, 3.0], "Tom High": [2.5], "Tom Low": [3.5, 3.75], Crash: [2.0] },
    },
    bar16: {
      cutOffset: 0.0,
      roles: {
        Kick: [0.0, 1.0, 1.5, 2.5],
        Clap: [1.0, 2.0, 3.0, 3.5],
        Snare: [1.0, 2.0, 3.0, 3.5],
        "Snare Shuffle": [0.75, 1.25, 2.25, 3.25],
        "Tom High": [1.75, 2.25],
        "Tom Main": [2.5, 3.0],
        "Tom Low": [2.75, 3.25, 3.75],
        "Hat Open": [0.5, 2.0, 3.0, 3.5],
      },
    },
  },
  HARDGROOVE: {
    kick: (_b, m) => (m === 3 ? [0.0, 1.0, 1.75, 2.5, 3.0] : QUARTER_NOTES),
    layer: (_b, m) =>
      m === 1 ? [1.0, 2.25, 3.0] : m === 3 ? [1.0, 2.75, 3.0] : [1.0, 3.0],
    snare: (_b, m) =>
      m === 1 ? [1.0, 2.25, 3.0] : m === 3 ? [1.0, 2.75, 3.0] : [1.0, 3.0],
    ghost: (_b, m) =>
      m === 1
        ? [0.75, 1.5, 2.75, 3.5]
        : m === 3
          ? [0.75, 1.25, 2.25, 3.5]
          : [0.75, 1.5, 2.25, 3.5],
    hat: () => [0.0, 0.25, 0.75, 1.0, 1.25, 1.75, 2.0, 2.25, 2.75, 3.0, 3.25, 3.75],
    hatAdd: () => OFFBEAT_NOTES,
    ride: () => [0.0, 0.5, 1.5, 2.0, 2.5, 3.5],
    bar8: {
      cutOffset: 2.75,
      roles: { "Tom High": [2.75, 3.25], "Tom Low": [3.0, 3.5], "Snare Shuffle": [3.75], "Hat Open": [3.5] },
    },
    bar16: {
      cutOffset: 0.0,
      roles: {
        Kick: [0.0, 1.0, 2.0, 3.0],
        Clap: [1.0, 3.0],
        Snare: [1.0, 3.0],
        "Snare Shuffle": [0.75, 1.5, 2.75, 3.75],
        "Tom High": [1.75, 2.0, 2.5, 3.25],
        "Tom Main": [2.25, 2.75],
        "Tom Low": [3.0, 3.5],
        Percussion: [0.0, 0.5, 1.5, 2.0, 2.5, 3.5],
      },
    },
  },
} as Record<HouseStyleName, StylePatternDef>;
