import {
  ALL_ROLES,
  ALL_STYLES,
  ASSIGNMENT_MEMORY_TTL_MS,
  BACKUP_CLIP_PREFIX,
  DEFAULT_STYLE_SWING,
  LEGACY_BACKUP_CLIP_PREFIX,
  MAX_REMEMBERED_KEYS,
  ROLE_DONT_USE,
  type DialogConfig,
  type DrumRole,
  type GenreId,
  type RememberedAssignmentEntry,
  type RememberedUiState,
  type SourceTrackInfo,
  type StyleName,
  type SwingAmount,
  type TrackRoleAssignment,
} from "./types";

// Pure RAM-only session state (15-minute TTL, zero disk writes)
let inMemoryState: RememberedUiState | null = null;

export interface ExtraMemoryBinding {
  trackName: string;
  clipName: string;
  filePaths: string[];
  role: TrackRoleAssignment;
}

function createSafeDict(): Record<string, RememberedAssignmentEntry> {
  return Object.create(null) as Record<string, RememberedAssignmentEntry>;
}

function hasOwn(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

export function stripBackupPrefix(name: string): string {
  let out = name.trim();
  while (out.startsWith(BACKUP_CLIP_PREFIX) || out.startsWith(LEGACY_BACKUP_CLIP_PREFIX)) {
    const prefixLen = out.startsWith(BACKUP_CLIP_PREFIX)
      ? BACKUP_CLIP_PREFIX.length
      : LEGACY_BACKUP_CLIP_PREFIX.length;
    out = out.slice(prefixLen).trim();
  }
  return out;
}

export function normalizeRoleValue(val: unknown): TrackRoleAssignment {
  if (val === "Ignore" || val === "DON'T USE" || val === ROLE_DONT_USE) {
    return ROLE_DONT_USE;
  }
  if (val === "Tom") {
    return "Tom Low";
  }
  if (val === "Tom Add") {
    return "Tom High";
  }
  if (typeof val === "string" && (ALL_ROLES as readonly string[]).includes(val)) {
    return val as DrumRole;
  }
  return ROLE_DONT_USE;
}

export function normalizeStyleValue(val: unknown): StyleName {
  if (val === "UK140") return "140";
  if (val === "SUBSTEP") return "STOMPER";
  if (typeof val === "string" && (ALL_STYLES as readonly string[]).includes(val)) {
    return val as StyleName;
  }
  return "STANDARD";
}

export function normalizeSwingValue(val: unknown, fallbackStyle?: StyleName): SwingAmount {
  if (val === "off" || val === "light" || val === "heavy") {
    return val;
  }
  return fallbackStyle ? DEFAULT_STYLE_SWING[fallbackStyle] : "off";
}

export function mapRoleToGenre(role: TrackRoleAssignment, genreId: GenreId): TrackRoleAssignment {
  if (role === ROLE_DONT_USE) return ROLE_DONT_USE;

  if (role === "Snare Layer" || role === "Clap" || role === "Rim / Clap") {
    return genreId === "HOUSE" ? "Clap" : genreId === "OTHER" ? "Rim / Clap" : "Snare Layer";
  }
  if (role === "Snare Ghost" || role === "Snare Shuffle") {
    return genreId === "HOUSE" ? "Snare Shuffle" : "Snare Ghost";
  }
  if (role === "Hat" || role === "Hat Closed") {
    return genreId === "DNB" ? "Hat" : "Hat Closed";
  }
  if (role === "Hat Add" || role === "Hat Open") {
    return genreId === "DNB" ? "Hat Add" : "Hat Open";
  }
  if (role === "Ride" || role === "Percussion") {
    return genreId === "DNB" ? "Ride" : "Percussion";
  }
  if (role === "Tom Main" && genreId === "DNB") {
    return "Tom Low";
  }
  return role;
}

function isGenericTrackName(trackName: string): boolean {
  const trimmed = trackName.trim();
  if (!trimmed) return true;
  return /^(\d+\s*[-.\s]*)?(audio|track|аудио)(\s*\d+)?$/i.test(trimmed);
}

function getSourceKeys(trackName: string, clipName: string, filePath: string): string[] {
  const keys: string[] = [];
  const cleanTrack = trackName.trim().toLowerCase();
  const cleanClip = stripBackupPrefix(clipName).trim().toLowerCase();
  const cleanFile = filePath.trim().toLowerCase();

  if (cleanFile) {
    if (cleanTrack) {
      keys.push(`file:${cleanFile}|track:${cleanTrack}`);
    }
    keys.push(`file:${cleanFile}`);
  }
  if (cleanTrack && cleanClip) {
    keys.push(`track:${cleanTrack}|clip:${cleanClip}`);
  }
  if (cleanTrack && !isGenericTrackName(trackName)) {
    keys.push(`track:${cleanTrack}`);
  }
  return keys;
}

function pruneRememberedKeys(
  rawDict: Record<string, RememberedAssignmentEntry>,
  now: number,
): Record<string, RememberedAssignmentEntry> {
  const freshEntries: Array<[string, RememberedAssignmentEntry]> = [];
  for (const key of Object.keys(rawDict)) {
    const entry = rawDict[key];
    if (entry && now - entry.updatedAt <= ASSIGNMENT_MEMORY_TTL_MS) {
      freshEntries.push([key, entry]);
    }
  }

  freshEntries.sort((a, b) => b[1].updatedAt - a[1].updatedAt);
  const limited = freshEntries.slice(0, MAX_REMEMBERED_KEYS);

  const out = createSafeDict();
  for (const [key, entry] of limited) {
    out[key] = entry;
  }
  return out;
}

export function loadRememberedState(): RememberedUiState | null {
  const now = Date.now();
  if (!inMemoryState || now - inMemoryState.updatedAt > ASSIGNMENT_MEMORY_TTL_MS) {
    inMemoryState = null;
    return null;
  }
  inMemoryState.byKey = pruneRememberedKeys(inMemoryState.byKey, now);
  return inMemoryState;
}

export function saveRememberedState(
  sources: SourceTrackInfo[],
  config: DialogConfig,
  extraBindings: ExtraMemoryBinding[] = [],
): void {
  const now = Date.now();
  const prev = loadRememberedState();
  const byKey = createSafeDict();

  if (prev && prev.byKey) {
    for (const k of Object.keys(prev.byKey)) {
      const entry = prev.byKey[k];
      if (entry && now - entry.updatedAt <= ASSIGNMENT_MEMORY_TTL_MS) {
        byKey[k] = {
          role: normalizeRoleValue(entry.role),
          updatedAt: entry.updatedAt,
        };
      }
    }
  }

  for (let i = 0; i < sources.length; i++) {
    const src = sources[i]!;
    const role = config.assignments[i];
    if (!role) continue;
    const keys = getSourceKeys(src.trackName, src.baseClipName || src.clipName, src.filePath);
    for (const key of keys) {
      byKey[key] = { role, updatedAt: now };
    }
  }

  for (const extra of extraBindings) {
    const uniqueFiles = Array.from(new Set(extra.filePaths.filter(Boolean)));
    if (uniqueFiles.length === 0) {
      const keys = getSourceKeys(extra.trackName, extra.clipName, "");
      for (const key of keys) {
        byKey[key] = { role: extra.role, updatedAt: now };
      }
    } else {
      for (const fp of uniqueFiles) {
        const keys = getSourceKeys(extra.trackName, extra.clipName, fp);
        for (const key of keys) {
          byKey[key] = { role: extra.role, updatedAt: now };
        }
      }
    }
  }

  inMemoryState = {
    updatedAt: now,
    style: config.style,
    swing: config.swing,
    scToHat: config.scToHat,
    scToHatAdd: config.scToHatAdd,
    scToThird: config.scToThird,
    scFromKick: config.scFromKick,
    scFromSnare: config.scFromSnare,
    byKey: pruneRememberedKeys(byKey, now),
  };
}

export function lookupRememberedRole(
  state: RememberedUiState | null,
  trackName: string,
  clipName: string,
  filePath: string,
): TrackRoleAssignment | null {
  if (!state || !state.byKey) return null;
  const now = Date.now();
  if (now - state.updatedAt > ASSIGNMENT_MEMORY_TTL_MS) return null;

  const keys = getSourceKeys(trackName, clipName, filePath);
  for (const key of keys) {
    if (!hasOwn(state.byKey, key)) continue;
    const entry = state.byKey[key];
    if (entry && now - entry.updatedAt <= ASSIGNMENT_MEMORY_TTL_MS) {
      return normalizeRoleValue(entry.role);
    }
  }
  return null;
}

const HAT_FALSE_POSITIVES = new Set([
  "phat",
  "phatt",
  "phatter",
  "shat",
  "shatter",
  "shattered",
  "that",
  "what",
  "chat",
  "chatter",
  "flat",
  "hatched",
  "hatchet",
  "hatred",
  "manhattan",
]);

const TOM_FALSE_POSITIVES = new Set([
  "custom",
  "customs",
  "bottom",
  "atom",
  "atomic",
  "phantom",
  "stomp",
  "stomper",
  "symptom",
  "automatic",
  "auto",
  "tomorrow",
  "tomato",
  "stomach",
  "anatomy",
  "epitome",
]);

const RIDE_FALSE_POSITIVES = new Set([
  "pride",
  "stride",
  "bride",
  "override",
  "deride",
  "chloride",
  "fluoride",
  "hydride",
  "nitride",
  "oxide",
  "sulfide",
]);

const GENERATED_ROLE_ORDER: DrumRole[] = [
  "Snare Layer",
  "Rim / Clap",
  "Clap",
  "Snare Ghost",
  "Snare Shuffle",
  "Hat Closed",
  "Hat Open",
  "Hat Add",
  "Tom High",
  "Tom Main",
  "Tom Low",
  "Percussion",
  "Kick",
  "Snare",
  "Hat",
  "Ride",
  "Crash",
];

function normalizeSearchTokens(text: string): { normalized: string; tokens: string[] } {
  const normalized = text
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]+/g, " ")
    .replace(/([a-zа-яё])(\d)/g, "$1 $2")
    .replace(/(\d)([a-zа-яё])/g, "$1 $2")
    .trim();

  const tokens = normalized.length > 0 ? normalized.split(/\s+/) : [];
  return { normalized, tokens };
}

export function detectRoleFromText(
  trackName: string,
  clipName: string,
  fileBaseName: string,
  usedRoles: Set<DrumRole>,
  genreId: GenreId = "DNB",
): TrackRoleAssignment {
  const tryPick = (primaryRaw: DrumRole, secondaryRaw?: DrumRole): TrackRoleAssignment => {
    const primary = mapRoleToGenre(primaryRaw, genreId) as DrumRole;
    if (!usedRoles.has(primary)) {
      usedRoles.add(primary);
      return primary;
    }
    if (secondaryRaw) {
      const secondary = mapRoleToGenre(secondaryRaw, genreId) as DrumRole;
      if (!usedRoles.has(secondary)) {
        usedRoles.add(secondary);
        return secondary;
      }
    }
    return ROLE_DONT_USE;
  };

  // Instant match for tracks previously named by this extension (e.g., "Snare Layer-STANDARD")
  const trimmedTrackLower = trackName.trim().toLowerCase();
  if (trimmedTrackLower === "tom add" || trimmedTrackLower.startsWith("tom add-")) {
    return tryPick("Tom High");
  }
  if (trimmedTrackLower === "tom" || trimmedTrackLower.startsWith("tom-")) {
    return tryPick("Tom Low");
  }
  for (const role of GENERATED_ROLE_ORDER) {
    const roleLower = role.toLowerCase();
    if (trimmedTrackLower === roleLower || trimmedTrackLower.startsWith(`${roleLower}-`)) {
      return tryPick(role);
    }
  }

  const cleanClip = stripBackupPrefix(clipName);
  const combinedRaw = `${trackName} ${cleanClip} ${fileBaseName}`;
  const { normalized, tokens } = normalizeSearchTokens(combinedRaw);
  const tokenSet = new Set(tokens);

  const hasToken = (...candidates: string[]): boolean =>
    candidates.some((c) => tokenSet.has(c));
  const hasPhrase = (...phrases: string[]): boolean =>
    phrases.some((p) => ` ${normalized} `.includes(` ${p} `));

  const hasKickWord =
    hasToken("kick", "kicks", "kik", "bd", "kickdrum", "bassdrum") ||
    hasPhrase("bass drum") ||
    tokens.some((t) => t.includes("kick") || t.endsWith("kik"));

  const hasClapOrRimWord =
    hasToken("clap", "claps", "clp", "rim", "rimshot") ||
    tokens.some((t) => t.includes("clap") || t.includes("rimshot"));

  const hasSnareWord =
    hasToken("snare", "snares", "snr", "sd") ||
    tokens.some((t) => t.includes("snare"));

  const hasGhostWord =
    hasToken("ghost", "ghosts", "shuffle", "snareghost", "ghostsnare", "ghostsnr", "snareshuffle") ||
    hasPhrase("snare ghost", "ghost snare", "ghost hit", "snare shuffle") ||
    tokens.some((t) => t.includes("ghost") || t.includes("shuffle"));

  const hasSnareLayerModifier =
    hasPhrase(
      "snare layer",
      "snr layer",
      "clap layer",
      "top snare",
      "snare top",
      "snare body",
      "snare 2",
      "snr 2",
    ) ||
    hasToken("snarelayer", "snrlayer", "topsnare", "snaretop", "claplayer") ||
    (hasSnareWord && hasToken("layer", "top", "body", "2", "add"));

  const hasHatWord =
    hasToken("hat", "hats", "hihat", "hihats", "hh", "ch", "oh", "shaker", "shakers") ||
    hasPhrase("hi hat", "closed hat", "open hat", "hat closed", "hat open") ||
    tokens.some((t) => t.includes("hat") && !HAT_FALSE_POSITIVES.has(t));

  const hasHatAddModifier =
    hasPhrase(
      "hat add",
      "hihat add",
      "hi hat add",
      "open hat",
      "hat open",
      "open hihat",
      "open hi hat",
      "hat 2",
      "hihat 2",
    ) ||
    hasToken("openhat", "openhihat", "oh", "hatadd", "hihatadd", "hatopen") ||
    (hasHatWord && hasToken("add", "open", "oh", "2", "alt"));

  const hasTomWord =
    hasToken("tom", "toms", "floortom", "lowtom", "hightom", "midtom", "racktom") ||
    tokens.some(
      (t) =>
        !TOM_FALSE_POSITIVES.has(t) &&
        (t === "tom" || t === "toms" || t.endsWith("tom") || t.endsWith("toms")),
    );

  const hasTomMainModifier =
    hasPhrase("tom main", "mid tom", "medium tom", "floor tom") ||
    hasToken("tommain", "midtom");

  const hasTomAddModifier =
    hasPhrase("tom add", "tom 2", "high tom", "hi tom", "rack tom") ||
    hasToken("tomadd", "hightom", "hitom", "racktom") ||
    (hasTomWord && hasToken("add", "2", "high", "hi", "rack", "small"));

  const hasRideWord =
    hasToken("ride", "rides", "ridecym", "ridecymbal") ||
    hasPhrase("ride cymbal") ||
    tokens.some((t) => t.includes("ride") && !RIDE_FALSE_POSITIVES.has(t));

  const hasCrashWord =
    hasToken("crash", "crashes", "cymbal", "cymbals", "cym", "crashcym", "crashcymbal") ||
    tokens.some((t) => t.includes("crash") || t.includes("cymbal"));

  const hasPercWord = hasToken(
    "perc",
    "percs",
    "percussion",
    "fill",
    "fills",
    "bongo",
    "bongos",
    "conga",
    "congas",
    "woodblock",
    "clave",
    "tamb",
    "tambourine",
  );

  if (hasGhostWord) {
    return tryPick("Snare Ghost");
  }
  if (hasSnareLayerModifier || hasClapOrRimWord) {
    return tryPick("Snare Layer", "Snare");
  }
  if (hasHatAddModifier) {
    return tryPick("Hat Add", "Hat");
  }
  if (hasTomMainModifier && genreId !== "DNB") {
    return tryPick("Tom Main", "Tom Low");
  }
  if (hasTomAddModifier) {
    return tryPick("Tom High", "Tom Low");
  }

  if (hasKickWord) {
    return tryPick("Kick");
  }
  if (hasSnareWord) {
    return tryPick("Snare", "Snare Layer");
  }
  if (hasHatWord) {
    return tryPick("Hat", "Hat Add");
  }
  if (hasRideWord) {
    return tryPick("Ride");
  }
  if (hasCrashWord) {
    return tryPick("Crash");
  }
  if (hasTomWord) {
    return tryPick("Tom Low", "Tom High");
  }
  if (hasPercWord) {
    return tryPick(genreId === "DNB" ? "Tom High" : "Percussion", "Tom High");
  }

  return ROLE_DONT_USE;
}
