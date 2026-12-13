import type { DnbStyleName } from "../types";
import {
  EIGHTH_NOTES,
  EMPTY,
  OFFBEAT_NOTES,
  QUARTER_NOTES,
  type StylePatternDef,
} from "./shared";

export const DNB_PATTERNS: Record<DnbStyleName, StylePatternDef> = {
  STANDARD: {
    kick: (b) => (b % 8 === 7 ? [0.0, 2.5, 3.5] : [0.0, 2.5]),
    snare: () => [1.0, 3.0],
    ghost: (_b, m) => (m === 3 ? [2.25, 3.5, 3.75] : EMPTY),
    hat: () => QUARTER_NOTES,
    hatAdd: () => EIGHTH_NOTES,
    ride: () => [0.0, 2.0],
    bar8: {
      cutOffset: 3.25,
      roles: { "Snare Ghost": [2.75], "Tom High": [3.25], "Tom Low": [3.5, 3.75] },
    },
    bar16: {
      cutOffset: 0.0,
      roles: {
        Snare: [0.0, 1.0, 3.0],
        Kick: [0.5, 2.25],
        "Snare Ghost": [0.75, 1.25],
        "Tom High": [1.5, 1.75, 2.5],
        "Tom Low": [2.0, 2.75, 3.25, 3.5, 3.75],
      },
    },
  },
  STRAIGHT: {
    kick: (b) => (b === 7 ? [0.0, 3.5] : [0.0]),
    snare: () => [1.0, 3.0],
    ghost: () => EMPTY,
    hat: () => EIGHTH_NOTES,
    hatAdd: () => [0.0, 2.0],
    ride: () => [0.0, 2.0],
    bar8: {
      cutOffset: 3.0,
      roles: { Snare: [3.0, 3.5], Kick: [3.25], "Tom Low": [3.75], Hat: [3.0, 3.5] },
    },
    bar16: {
      cutOffset: 1.5,
      roles: {
        Kick: [1.5, 2.5],
        "Snare Ghost": [1.75, 2.0, 2.25],
        "Tom High": [2.75, 3.0],
        "Tom Low": [3.25],
        Snare: [3.5, 3.75],
        Hat: [1.5, 2.5, 3.5],
      },
    },
  },
  ROLLING: {
    kick: (_b, m) => (m === 0 ? [0.0, 0.5, 2.5] : m === 1 ? [0.0] : [0.0, 2.5]),
    snare: () => [1.0, 3.0],
    ghost: (_b, m) => (m === 2 ? [0.75, 1.75, 2.25] : EMPTY),
    hat: () => QUARTER_NOTES,
    hatAdd: () => EIGHTH_NOTES,
    ride: () => [0.0, 2.0],
    crashOffset: 2.0,
    bar8: {
      cutOffset: null,
      roles: { "Snare Ghost": [1.75, 2.25, 3.25, 3.75], "Tom High": [2.75], "Tom Low": [3.5] },
    },
    bar16: {
      cutOffset: 2.0,
      roles: {
        Kick: [2.25],
        Snare: [3.0],
        "Snare Ghost": [2.0, 2.75, 3.25, 3.75],
        "Tom High": [2.5],
        "Tom Low": [3.5],
        "Hat Add": [2.0, 2.5, 3.0, 3.5],
      },
    },
  },
  MINIMAL: {
    kick: (_b, m) => (m === 1 ? [0.0] : m === 3 ? [0.0, 1.5, 3.5] : [0.0, 2.5]),
    snare: (_b, m) => (m === 3 ? [1.0] : [1.0, 3.0]),
    ghost: (_b, m) => (m === 3 ? [1.75, 2.25, 3.25] : [1.75, 2.25]),
    hat: () => [0.5, 1.5, 2.5, 3.5, 3.75],
    hatAdd: () => [0.0, 2.0],
    ride: () => [0.5, 2.5],
    bar8: {
      cutOffset: 3.0,
      roles: { "Tom High": [2.5], "Snare Ghost": [3.25], "Tom Low": [3.5] },
    },
    bar16: {
      cutOffset: 1.5,
      vacuumCuts: [3.5],
      roles: { Kick: [2.0, 3.25], "Tom High": [2.25], Hat: [2.5], "Snare Ghost": [2.75], Snare: [3.0] },
    },
  },
  STEPPER: {
    kick: (_b, m) =>
      m === 0 || m === 2 ? [0.0, 1.75, 2.5] : m === 3 ? [0.0, 2.5, 3.5] : [0.0, 2.5],
    snare: () => [1.0, 3.0],
    ghost: (_b, m) => (m === 1 || m === 3 ? [3.75] : EMPTY),
    hat: () => OFFBEAT_NOTES,
    hatAdd: (_b, m) => (m === 1 || m === 3 ? [0.0, 2.0, 3.5, 3.75] : [0.0, 2.0]),
    ride: () => OFFBEAT_NOTES,
    bar8: {
      cutOffset: null,
      roles: { "Snare Ghost": [2.25], "Tom High": [1.75, 2.75], "Tom Low": [3.25] },
    },
    bar16: {
      cutOffset: 2.0,
      roles: {
        Kick: [2.0, 2.75],
        "Tom High": [2.25, 2.5],
        Snare: [3.0],
        "Tom Low": [3.25, 3.5],
        "Snare Ghost": [3.75],
        Hat: [2.5, 3.5],
      },
    },
  },
  NEURO: {
    kick: (_b, m) =>
      m === 1 ? [0.0, 3.5] : m === 3 ? [0.0, 0.75, 2.5] : [0.0, 2.5],
    snare: (_b, m) => (m === 3 ? [1.0, 3.0, 3.5] : [1.0, 3.0]),
    ghost: (_b, m) => (m === 1 ? [1.75, 2.25, 2.75, 3.75] : [1.75, 2.25, 3.75]),
    hat: () => EIGHTH_NOTES,
    hatAdd: () => [0.75, 1.25, 2.75, 3.25],
    ride: () => EIGHTH_NOTES,
    bar8: {
      cutOffset: 2.75,
      roles: { Snare: [3.0, 3.5], Kick: [3.25], "Tom Low": [3.75], "Hat Add": [3.25, 3.75] },
    },
    bar16: {
      cutOffset: 0.0,
      roles: {
        Kick: [0.0, 1.25, 2.75],
        "Snare Ghost": [0.25, 2.0],
        Snare: [0.5, 1.75, 3.5, 3.75],
        "Tom High": [0.75, 1.0, 2.25, 2.5],
        "Tom Low": [1.5, 3.0, 3.25],
        "Hat Add": [0.5, 1.75, 3.5],
      },
    },
  },
  TECHSTEP: {
    kick: (_b, m) =>
      m === 1 ? [0.0, 1.5, 3.25] : m === 3 ? [0.0, 2.25, 3.5] : [0.0, 2.5],
    snare: () => [1.0, 3.0],
    ghost: (b) => (b % 2 === 0 ? [0.75, 1.75, 2.25, 3.5] : [0.75, 1.75, 2.25]),
    hat: () => EIGHTH_NOTES,
    hatAdd: () => [0.75, 2.75, 3.5],
    ride: () => [0.0, 1.5, 2.0, 3.5],
    bar8: {
      cutOffset: null,
      roles: { "Tom High": [2.5, 2.75], "Tom Low": [3.25], "Snare Ghost": [3.75] },
    },
    bar16: {
      cutOffset: 2.0,
      roles: {
        Kick: [2.0, 2.75],
        "Snare Ghost": [2.25, 3.25],
        "Tom High": [2.5],
        Snare: [3.0, 3.5],
        "Tom Low": [3.75],
        Ride: [2.0, 2.75, 3.5],
      },
    },
  },
  FUNKY: {
    kick: (_b, m) =>
      m === 1 ? [0.0, 0.5, 2.5] : m === 3 ? [0.0, 1.5, 2.5] : [0.0, 2.5, 3.5],
    snare: () => [1.0, 3.0],
    ghost: () => [1.75, 2.25, 3.25, 3.75],
    hat: () => EIGHTH_NOTES,
    hatAdd: () => [0.5, 2.5, 3.5],
    ride: () => [0.0, 0.5, 1.5, 2.0, 2.5, 3.5],
    bar8: {
      cutOffset: null,
      roles: { "Tom High": [2.0, 2.75], "Tom Low": [3.5] },
    },
    bar16: {
      cutOffset: 1.75,
      roles: {
        "Snare Ghost": [1.75, 2.25, 3.25],
        Kick: [2.0, 3.0],
        Snare: [2.5, 3.5],
        "Tom High": [2.75],
        "Tom Low": [3.75],
        "Hat Add": [2.5, 3.5],
      },
    },
  },
  JUNGLE: {
    kick: (_b, m) =>
      m === 0 || m === 1 ? [0.0, 0.5, 2.5, 2.75] : m === 2 ? [0.0, 0.5, 2.5] : [0.5, 0.75, 2.5],
    snare: (_b, m) => (m === 0 || m === 1 ? [1.0, 3.0] : [1.0, 3.5]),
    ghost: (_b, m) =>
      m === 0 || m === 1 ? [1.75, 2.25, 3.75] : m === 3 ? [0.0, 1.75, 2.25] : [1.75, 2.25],
    hat: () => EIGHTH_NOTES,
    hatAdd: () => [0.5, 1.5, 2.5, 3.5, 3.75],
    ride: () => EIGHTH_NOTES,
    bar8: {
      cutOffset: 2.5,
      roles: { Snare: [2.5, 3.25], Kick: [2.75, 3.0], "Snare Ghost": [3.5], "Tom Low": [3.75], Ride: [2.5, 3.25] },
    },
    bar16: {
      cutOffset: 1.0,
      roles: {
        Snare: [1.0, 1.75, 2.5, 3.25, 3.5],
        Kick: [1.5, 2.25, 3.0],
        "Snare Ghost": [1.25, 2.0, 2.75],
        "Tom Low": [3.75],
        Ride: [1.0, 1.75, 2.5, 3.5],
      },
    },
  },
  HALFTIME: {
    kick: (b) => (b % 2 === 0 ? [0.0, 1.5, 3.25] : [0.0, 2.75, 3.5]),
    snare: () => [2.0],
    ghost: (b) => (b % 2 === 1 ? [1.25, 1.75, 3.75] : [1.75, 3.75]),
    hat: () => EIGHTH_NOTES,
    hatAdd: () => [1.25, 1.75, 3.25, 3.5, 3.75],
    ride: () => QUARTER_NOTES,
    bar8: {
      cutOffset: 2.5,
      roles: {
        Kick: [2.75],
        "Tom High": [3.0],
        "Tom Low": [3.25, 3.5],
        "Snare Ghost": [3.75],
        "Hat Add": [2.5, 2.75, 3.0, 3.25],
      },
    },
    bar16: {
      cutOffset: 0.0,
      roles: {
        Kick: [0.0, 1.0, 2.5],
        Snare: [0.5, 2.0, 3.5],
        "Snare Ghost": [0.75, 1.75, 3.75],
        "Tom High": [1.25, 1.5, 2.25, 2.75],
        "Tom Low": [1.75, 3.0, 3.25],
        "Hat Add": [0.0, 0.5, 1.0, 2.0, 2.5, 3.5],
      },
    },
  },
};
