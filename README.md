# DrumzGenerator

Ableton Live Extension (c) that turns selected drum's one-shot tracks into 16-bar arrangement patterns across D&B, HOUSE, and OTHER genres (overall 30 patterns) with fills, swing and audio-consolidated sidechain ducking.

## Key Features
- **3 Genres, 30 Styles:** `D&B` (10 styles), `HOUSE` (10 styles), and `OTHER` (`2STEP`, `GARAGE`, `140`, `STOMPER`, `BREAKBEATS`, `RAVEBREAK`, `BROKEN`, `GLITCHY`, `ELECTRO`, `JERSEY`) with multi-role Bar 8 turnarounds and 1-bar Bar 16 fills.
- **16th-Note Swing:** `Off` (50%), `Light` (55% MPC), and `Heavy` (62% MPC) with per-style defaults and role-specific straight-grid overrides.
- **HOUSE 909 Hi-Hat Choke:** Automatic `Hat Open` cutoff on `Hat Closed` hits.
- **Audio-Consolidated Sidechain Ducking:** Configurable gain ducking (`Kick -5 dB`, `Snare -3 dB`) baked cleanly into 24-bit WAV variants.
- **Clean 24-bit DSP & Deduplication:** Single-pass decoding/encoding with original channel preservation, deterministic TPDF dither, anti-clipping protection, and project-scoped SHA-256 file reuse.
- **Safe Workflow:** Automatic `[OG]` backup at Bar 17, solo-mute protection (`mutedViaSolo`), smart role auto-detection, and 15-minute in-memory session state.

## Build & Test
```bash
npm install
npm run typecheck
npm test
npm run build
npm run package
```
