import type { AudioClip, AudioTrack } from "@ableton-extensions/sdk";

export const EPS = 1e-6;
export const FADE_OUT_MS = 3;
export const DECLICK_FADE_OUT_MS = 1.5;
export const SNARE_GHOST_GAIN_DB = -9;
export const ACCENT_WEAK_GAIN_DB = -3;
export const HAT_DUCK_KICK_DB = -5;
export const HAT_DUCK_SNARE_DB = -3;
export const ASSIGNMENT_MEMORY_TTL_MS = 15 * 60 * 1000;
export const MAX_REMEMBERED_KEYS = 200;
export const BACKUP_CLIP_PREFIX = "[OG] ";
export const LEGACY_BACKUP_CLIP_PREFIX = "[BAK] ";

export const TOTAL_BARS = 16 as const;
export const BEATS_PER_BAR = 4 as const;
export const LIGHT_FILL_BAR_INDEX = 7 as const;
export const FILL_BAR_INDEX = 15 as const;

export const DIALOG_WIDTH = 560;
export const DIALOG_HEIGHT = 804;
export const ERROR_DIALOG_WIDTH = 380;
export const ERROR_DIALOG_HEIGHT = 210;

export const PALETTE_COLORS = [
  0x59b4d9,
  0xe38b56,
  0x6fc98b,
  0xc97ae3,
  0xe3c256,
  0x568fe3,
  0xe36b7f,
  0x56d9b8,
  0xa4d956,
  0x9a82e3,
  0xe37a56,
  0x56c7e3,
];

export type GenreId = "DNB" | "HOUSE" | "OTHER";
export type SwingAmount = "off" | "light" | "heavy";

export const SWING_OFFSETS: Record<SwingAmount, number> = {
  off: 0,
  light: 0.025,
  heavy: 0.06,
};

export const DNB_ROLES = [
  "Kick",
  "Snare",
  "Snare Layer",
  "Snare Ghost",
  "Hat",
  "Hat Add",
  "Ride",
  "Crash",
  "Tom Low",
  "Tom High",
] as const;

export const HOUSE_ROLES = [
  "Kick",
  "Snare",
  "Clap",
  "Snare Shuffle",
  "Hat Closed",
  "Hat Open",
  "Percussion",
  "Crash",
  "Tom Main",
  "Tom High",
  "Tom Low",
] as const;

export const OTHER_ROLES = [
  "Kick",
  "Snare",
  "Rim / Clap",
  "Snare Ghost",
  "Hat Closed",
  "Hat Open",
  "Percussion",
  "Crash",
  "Tom Main",
  "Tom High",
  "Tom Low",
] as const;

export const ALL_ROLES = [
  "Kick",
  "Snare",
  "Snare Layer",
  "Clap",
  "Rim / Clap",
  "Snare Ghost",
  "Snare Shuffle",
  "Hat",
  "Hat Closed",
  "Hat Add",
  "Hat Open",
  "Ride",
  "Percussion",
  "Crash",
  "Tom High",
  "Tom Main",
  "Tom Low",
] as const;

export const DNB_STYLES = [
  "STANDARD",
  "STRAIGHT",
  "ROLLING",
  "MINIMAL",
  "STEPPER",
  "NEURO",
  "TECHSTEP",
  "FUNKY",
  "JUNGLE",
  "HALFTIME",
] as const;

export const HOUSE_STYLES = [
  "DEEP",
  "TECH",
  "UK",
  "UKG",
  "AFRO",
  "WONKY",
  "BASS",
  "TRANCY",
  "FRENCH",
  "HARDGROOVE",
] as const;

export const OTHER_STYLES = [
  "2STEP",
  "GARAGE",
  "140",
  "STOMPER",
  "BREAKBEATS",
  "RAVEBREAK",
  "BROKEN",
  "GLITCHY",
  "ELECTRO",
  "JERSEY",
] as const;

export const ALL_STYLES = [
  ...DNB_STYLES,
  ...HOUSE_STYLES,
  ...OTHER_STYLES,
] as const;

export const ROLE_DONT_USE = "*NOT USING*" as const;

export type DrumRole = (typeof ALL_ROLES)[number];
export type TrackRoleAssignment = DrumRole | typeof ROLE_DONT_USE;
export type DnbStyleName = (typeof DNB_STYLES)[number];
export type HouseStyleName = (typeof HOUSE_STYLES)[number];
export type OtherStyleName = (typeof OTHER_STYLES)[number];
export type StyleName = (typeof ALL_STYLES)[number];

export interface GenreSidechainSpec {
  targets: readonly [DrumRole, DrumRole, DrumRole];
  defaultTo: readonly [boolean, boolean, boolean];
  allowFromSnare: boolean;
  defaultFromKick: boolean;
  defaultFromSnare: boolean;
}

export interface GenreDefinition {
  id: GenreId;
  label: string;
  styles: readonly StyleName[];
  roles: readonly DrumRole[];
  sidechain: GenreSidechainSpec;
}

export const GENRE_DEFINITIONS: readonly GenreDefinition[] = [
  {
    id: "DNB",
    label: "D&B",
    styles: DNB_STYLES,
    roles: DNB_ROLES,
    sidechain: {
      targets: ["Hat", "Hat Add", "Ride"],
      defaultTo: [true, true, false],
      allowFromSnare: true,
      defaultFromKick: true,
      defaultFromSnare: true,
    },
  },
  {
    id: "HOUSE",
    label: "HOUSE",
    styles: HOUSE_STYLES,
    roles: HOUSE_ROLES,
    sidechain: {
      targets: ["Hat Closed", "Hat Open", "Percussion"],
      defaultTo: [true, true, true],
      allowFromSnare: false,
      defaultFromKick: true,
      defaultFromSnare: false,
    },
  },
  {
    id: "OTHER",
    label: "OTHER",
    styles: OTHER_STYLES,
    roles: OTHER_ROLES,
    sidechain: {
      targets: ["Hat Closed", "Hat Open", "Percussion"],
      defaultTo: [true, true, true],
      allowFromSnare: true,
      defaultFromKick: true,
      defaultFromSnare: true,
    },
  },
];

export const DEFAULT_STYLE_SWING: Record<StyleName, SwingAmount> = {
  // D&B
  STANDARD: "off",
  STRAIGHT: "off",
  ROLLING: "light",
  MINIMAL: "off",
  STEPPER: "off",
  NEURO: "off",
  TECHSTEP: "off",
  FUNKY: "light",
  JUNGLE: "off",
  HALFTIME: "off",
  // HOUSE
  DEEP: "light",
  TECH: "light",
  UK: "light",
  UKG: "light",
  AFRO: "light",
  WONKY: "heavy",
  BASS: "light",
  TRANCY: "off",
  FRENCH: "light",
  HARDGROOVE: "light",
  // OTHER
  "2STEP": "heavy",
  GARAGE: "heavy",
  "140": "off",
  STOMPER: "light",
  BREAKBEATS: "light",
  RAVEBREAK: "off",
  BROKEN: "light",
  GLITCHY: "off",
  ELECTRO: "off",
  JERSEY: "off",
};

export function getGenreForStyle(style: StyleName): GenreDefinition {
  return GENRE_DEFINITIONS.find((g) => g.styles.includes(style)) ?? GENRE_DEFINITIONS[0]!;
}

export interface DecodedAudio {
  sampleRate: number;
  numChannels: number;
  frames: number;
  durationSec: number;
  peakAmplitude: number;
  samples: Float32Array;
}

export interface SourceTrackInfo {
  index: number;
  track: AudioTrack<"1.0.0">;
  clip: AudioClip<"1.0.0">;
  trackName: string;
  clipName: string;
  baseClipName: string;
  fileBaseName: string;
  filePath: string;
  sourceBarLabel: string;
  isAtOrAfterPatternEnd: boolean;
  hasGeneratedContent: boolean;
  suggestedRole: TrackRoleAssignment;
}

export interface DialogConfig {
  style: StyleName;
  swing: SwingAmount;
  scToHat: boolean;
  scToHatAdd: boolean;
  scToThird: boolean;
  scFromKick: boolean;
  scFromSnare: boolean;
  assignments: TrackRoleAssignment[];
}

export interface RememberedAssignmentEntry {
  role: TrackRoleAssignment;
  updatedAt: number;
}

export interface RememberedUiState {
  updatedAt: number;
  style: StyleName;
  swing: SwingAmount;
  scToHat: boolean;
  scToHatAdd: boolean;
  scToThird: boolean;
  scFromKick: boolean;
  scFromSnare: boolean;
  byKey: Record<string, RememberedAssignmentEntry>;
}

export interface PatternEvent {
  startTime: number;
  gainDb: number;
  forceCutAt?: number;
}

export interface PendingPlacement {
  startTime: number;
  duration: number;
  variantKey: string;
  name: string;
}

export interface ResolvedClipPlacement {
  startTime: number;
  duration: number;
  filePath: string;
  name: string;
}
