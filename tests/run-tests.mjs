import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { createRequire } from "node:module";
import * as esbuild from "esbuild";

const require = createRequire(import.meta.url);

function makeStereo16Wav(sampleRate, frames, fillFn) {
  const blockAlign = 4;
  const dataSize = frames * blockAlign;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0, 4, "ascii");
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8, 4, "ascii");
  buf.write("fmt ", 12, 4, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * blockAlign, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, 4, "ascii");
  buf.writeUInt32LE(dataSize, 40);
  for (let f = 0; f < frames; f++) {
    const val = fillFn(f);
    buf.writeInt16LE(val, 44 + f * 4);
    buf.writeInt16LE(val, 44 + f * 4 + 2);
  }
  return buf;
}

function makeStereoFloat32Wav(sampleRate, frames, value) {
  const blockAlign = 8;
  const dataSize = frames * blockAlign;
  const buf = Buffer.alloc(58 + dataSize);
  buf.write("RIFF", 0, 4, "ascii");
  buf.writeUInt32LE(50 + dataSize, 4);
  buf.write("WAVE", 8, 4, "ascii");
  buf.write("fmt ", 12, 4, "ascii");
  buf.writeUInt32LE(18, 16);
  buf.writeUInt16LE(3, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * blockAlign, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(32, 34);
  buf.writeUInt16LE(0, 36);
  buf.write("fact", 38, 4, "ascii");
  buf.writeUInt32LE(4, 42);
  buf.writeUInt32LE(frames, 46);
  buf.write("data", 50, 4, "ascii");
  buf.writeUInt32LE(dataSize, 54);
  for (let f = 0; f < frames; f++) {
    buf.writeFloatLE(value, 58 + f * 8);
    buf.writeFloatLE(value, 58 + f * 8 + 4);
  }
  return buf;
}

async function run() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "drumz-tests-"));
  try {
    const entries = ["types", "audio", "patterns", "state", "ui"];
    for (const name of entries) {
      await esbuild.build({
        entryPoints: [`src/${name}.ts`],
        outfile: path.join(tmpDir, `${name}.cjs`),
        bundle: true,
        platform: "node",
        format: "cjs",
        logLevel: "silent",
      });
    }

    const {
      ALL_STYLES,
      ASSIGNMENT_MEMORY_TTL_MS,
      DEFAULT_STYLE_SWING,
      DNB_STYLES,
      GENRE_DEFINITIONS,
      HOUSE_ROLES,
      HOUSE_STYLES,
      OTHER_ROLES,
      OTHER_STYLES,
      ROLE_DONT_USE,
    } = require(path.join(tmpDir, "types.cjs"));
    const { decodeWavBuffer, encodeDecodedVariantToWavWithHash } = require(path.join(tmpDir, "audio.cjs"));
    const { buildRolePattern } = require(path.join(tmpDir, "patterns.cjs"));
    const { detectRoleFromText, mapRoleToGenre, normalizeRoleValue, normalizeStyleValue, stripBackupPrefix } = require(path.join(tmpDir, "state.cjs"));
    const { parseDialogConfig } = require(path.join(tmpDir, "ui.cjs"));

    // 0. Core constants, roles, and 15-min RAM TTL
    assert.equal(ASSIGNMENT_MEMORY_TTL_MS, 15 * 60 * 1000, "RAM TTL must be 15 minutes");
    assert.equal(ROLE_DONT_USE, "*NOT USING*");
    assert.equal(normalizeRoleValue("DON'T USE"), "*NOT USING*");
    assert.equal(normalizeStyleValue("UK140"), "140");
    assert.equal(normalizeStyleValue("SUBSTEP"), "STOMPER");
    assert.ok(HOUSE_ROLES.indexOf("Tom Main") < HOUSE_ROLES.indexOf("Tom High"), "HOUSE: Tom Main before Tom High");
    assert.ok(OTHER_ROLES.indexOf("Tom Main") < OTHER_ROLES.indexOf("Tom High"), "OTHER: Tom Main before Tom High");

    // 1. Patterns across all 30 styles x genre roles
    assert.equal(ALL_STYLES.length, 30, "Expected 30 styles across 3 genres");
    assert.equal(GENRE_DEFINITIONS.length, 3, "Expected 3 genre definitions");

    for (const genre of GENRE_DEFINITIONS) {
      for (const style of genre.styles) {
        const kickTimes = buildRolePattern(style, "Kick", [], [], false, false, false, false, false).map((e) => e.startTime);
        const snareEvents = buildRolePattern(style, "Snare", kickTimes, [], false, false, false, false, false);
        if (genre.id === "DNB") {
          const snareLayerEvents = buildRolePattern(style, "Snare Layer", kickTimes, [], false, false, false, false, false);
          assert.deepEqual(snareLayerEvents, snareEvents, `${style}: Snare Layer must mirror Snare`);
        }

        const snareTimes = snareEvents.map((e) => e.startTime);
        for (const role of genre.roles) {
          const events = buildRolePattern(style, role, kickTimes, snareTimes, true, true, true, true, true, DEFAULT_STYLE_SWING[style]);
          for (let i = 0; i < events.length; i++) {
            const ev = events[i];
            assert.ok(ev.startTime >= 0 && ev.startTime < 64, `${style}/${role}: startTime out of 16-bar range`);
            if (i > 0) {
              assert.ok(ev.startTime > events[i - 1].startTime + 1e-6, `${style}/${role}: unsorted or duplicate event`);
            }
          }
        }
      }
    }

    // 2. D&B Bar 16 1-bar fills for STANDARD, NEURO, HALFTIME
    for (const style of ["STANDARD", "NEURO", "HALFTIME"]) {
      const tomHighBar16 = buildRolePattern(style, "Tom High", [], [], false, false, false, false, false).filter((e) => e.startTime >= 60);
      const tomLowBar16 = buildRolePattern(style, "Tom Low", [], [], false, false, false, false, false).filter((e) => e.startTime >= 60);
      assert.ok(tomHighBar16.length >= 3 && tomLowBar16.length >= 3, `${style}: Bar 16 must have multi-tom 1-bar fill`);
    }

    // 3. HOUSE Bar 16 fills: Snare Shuffle + 3 toms in every HOUSE style
    for (const style of HOUSE_STYLES) {
      const shuffleBar16 = buildRolePattern(style, "Snare Shuffle", [], [], false, false, false, false, false).filter((e) => e.startTime >= 60);
      const tomHigh = buildRolePattern(style, "Tom High", [], [], false, false, false, false, false).filter((e) => e.startTime >= 60);
      const tomMain = buildRolePattern(style, "Tom Main", [], [], false, false, false, false, false).filter((e) => e.startTime >= 60);
      const tomLow = buildRolePattern(style, "Tom Low", [], [], false, false, false, false, false).filter((e) => e.startTime >= 60);
      assert.ok(shuffleBar16.length > 0, `HOUSE/${style}: Snare Shuffle must be active in Bar 16 fill`);
      assert.ok(tomHigh.length > 0 && tomMain.length > 0 && tomLow.length > 0, `HOUSE/${style}: all 3 toms active in Bar 16 fill`);
    }

    // 4. OTHER Bar 16 fills: Snare Ghost + 3 toms in every OTHER style
    for (const style of OTHER_STYLES) {
      const ghostBar16 = buildRolePattern(style, "Snare Ghost", [], [], false, false, false, false, false).filter((e) => e.startTime >= 60);
      const tomHigh = buildRolePattern(style, "Tom High", [], [], false, false, false, false, false).filter((e) => e.startTime >= 60);
      const tomMain = buildRolePattern(style, "Tom Main", [], [], false, false, false, false, false).filter((e) => e.startTime >= 60);
      const tomLow = buildRolePattern(style, "Tom Low", [], [], false, false, false, false, false).filter((e) => e.startTime >= 60);
      assert.ok(ghostBar16.length > 0, `OTHER/${style}: Snare Ghost must be active in Bar 16 fill`);
      assert.ok(tomHigh.length > 0 && tomMain.length > 0 && tomLow.length > 0, `OTHER/${style}: all 3 toms active in Bar 16 fill`);
    }

    // 5. HOUSE 909 Hi-Hat Choke (Hat Closed cuts Hat Open)
    const techHatClosed = buildRolePattern("TECH", "Hat Closed", [], [], false, false, false, false, false, "off").map((e) => e.startTime);
    const techHatOpenChoked = buildRolePattern("TECH", "Hat Open", [], [], false, false, false, false, false, "off", techHatClosed);
    assert.ok(Math.abs(techHatOpenChoked[0].startTime - 0.5) < 1e-6);
    assert.ok(Math.abs(techHatOpenChoked[0].forceCutAt - 0.75) < 1e-6, "HOUSE Hat Open at 0.5 must be choked by Hat Closed at 0.75");

    // 6. Swing offsets, defaults, noSwingRoles, and UK Bar 1 Percussion
    assert.equal(DEFAULT_STYLE_SWING["TECH"], "light");
    assert.equal(DEFAULT_STYLE_SWING["WONKY"], "heavy");
    assert.equal(DEFAULT_STYLE_SWING["2STEP"], "heavy");
    assert.equal(DEFAULT_STYLE_SWING["STANDARD"], "off");
    const techClosedOff = buildRolePattern("TECH", "Hat Closed", [], [], false, false, false, false, false, "off");
    const techClosedLight = buildRolePattern("TECH", "Hat Closed", [], [], false, false, false, false, false, "light");
    const techClosedHeavy = buildRolePattern("TECH", "Hat Closed", [], [], false, false, false, false, false, "heavy");
    assert.ok(Math.abs(techClosedOff[0].startTime - 0.25) < 1e-6);
    assert.ok(Math.abs(techClosedLight[0].startTime - 0.275) < 1e-6, "Light swing shifts weak 16th by +0.025 (55% MPC)");
    assert.ok(Math.abs(techClosedHeavy[0].startTime - 0.31) < 1e-6, "Heavy swing shifts weak 16th by +0.06 (62% MPC)");

    const garageOpenHeavy = buildRolePattern("GARAGE", "Hat Open", [], [], false, false, false, false, false, "heavy");
    const garageGhostHeavy = buildRolePattern("GARAGE", "Snare Ghost", [], [], false, false, false, false, false, "heavy");
    assert.ok(Math.abs(garageOpenHeavy[0].startTime - 0.75) < 1e-6, "GARAGE Hat Open must NOT swing under heavy");
    assert.ok(Math.abs(garageGhostHeavy[0].startTime - 1.81) < 1e-6, "GARAGE Snare Ghost MUST swing under heavy");

    const ukPerc = buildRolePattern("UK", "Percussion", [], [], false, false, false, false, false, "off");
    assert.ok(ukPerc.length > 0 && ukPerc[0].startTime < 4, "HOUSE UK Percussion must start in Bar 1");

    // 7. Sidechain Ride/Percussion (scToThird) + HOUSE ignores scFromSnare
    const stdKick = buildRolePattern("STANDARD", "Kick", [], [], false, false, false, false, false).map((e) => e.startTime);
    const stdRideDucked = buildRolePattern("STANDARD", "Ride", stdKick, [], false, false, true, true, false);
    assert.equal(stdRideDucked[0].gainDb, -5, "Ride at 32.0 ducks -5dB on Kick when scToThird=true");

    const techSnare = buildRolePattern("TECH", "Snare", [], [], false, false, false, false, false).map((e) => e.startTime);
    const techOpenNoSnareSc = buildRolePattern("TECH", "Hat Open", [], techSnare, false, true, false, false, true);
    assert.equal(techOpenNoSnareSc[0].gainDb, 0, "HOUSE ignores scFromSnare even if passed true");

    // 8. TRANCY Bar 16 Crash vacuum cut at 63.75
    const trancyCrash = buildRolePattern("TRANCY", "Crash", [], [], false, false, false, false, false);
    const bar16Crash = trancyCrash.find((e) => Math.abs(e.startTime - 63.5) < 1e-6);
    assert.ok(bar16Crash && Math.abs(bar16Crash.forceCutAt - 63.75) < 1e-6, "TRANCY Bar 16 Crash vacuum cut at 63.75");

    // 9. Audio DSP checks
    const dualMono = makeStereo16Wav(48000, 4800, () => 10000);
    const decoded = decodeWavBuffer(dualMono);
    assert.equal(decoded.numChannels, 2, "Must preserve 2 channels (no dual-mono collapse)");

    const r1 = encodeDecodedVariantToWavWithHash(decoded, { gainDb: -5, applyFadeOut3ms: true });
    const r2 = encodeDecodedVariantToWavWithHash(decoded, { gainDb: -5, applyFadeOut3ms: true });
    assert.equal(r1.contentHash, r2.contentHash, "Deterministic TPDF dither hash must match");

    const hotFloat = makeStereoFloat32Wav(48000, 2400, 2.5);
    const hotOut = encodeDecodedVariantToWavWithHash(decodeWavBuffer(hotFloat), { gainDb: 0, applyFadeOut3ms: false });
    const hotReDecoded = decodeWavBuffer(hotOut.wavBuffer);
    assert.ok(hotReDecoded.peakAmplitude > 0.98 && hotReDecoded.peakAmplitude <= 0.995, "Hot float >0dBFS normalized safely");

    const trimmedOut = encodeDecodedVariantToWavWithHash(decoded, { targetDurationSec: 0.05, gainDb: 0, applyFadeOut3ms: false });
    assert.equal(decodeWavBuffer(trimmedOut.wavBuffer).frames, 2400);

    const declickOut = encodeDecodedVariantToWavWithHash(decoded, { gainDb: 0, applyFadeOut3ms: false });
    const declickDecoded = decodeWavBuffer(declickOut.wavBuffer);
    assert.ok(Math.abs(declickDecoded.samples[declickDecoded.samples.length - 1]) < 1e-4);

    // 10. State role detection, mapping & UI config parser
    assert.equal(normalizeRoleValue("Tom"), "Tom Low");
    assert.equal(normalizeRoleValue("Tom Add"), "Tom High");
    assert.equal(mapRoleToGenre("Hat Add", "HOUSE"), "Hat Open");
    assert.equal(mapRoleToGenre("Snare Layer", "HOUSE"), "Clap");
    assert.equal(mapRoleToGenre("Snare Layer", "OTHER"), "Rim / Clap");
    assert.equal(mapRoleToGenre("Ride", "HOUSE"), "Percussion");
    assert.equal(stripBackupPrefix("[OG] Kick 01"), "Kick 01");
    assert.equal(stripBackupPrefix("[BAK] Kick 01"), "Kick 01");

    const used = new Set();
    assert.equal(detectRoleFromText("Track 1", "BD_01", "BD_01", used), "Kick");
    assert.equal(detectRoleFromText("Shatter FX", "Shatter", "shatter", used), "*NOT USING*");
    assert.equal(detectRoleFromText("Bottom", "Bottom", "bottom", used), "*NOT USING*");
    assert.equal(detectRoleFromText("Pride", "Pride", "pride", used), "*NOT USING*");

    const parsedHouse = parseDialogConfig(
      JSON.stringify({
        style: "TECH",
        swing: "light",
        scToHat: true,
        scToHatAdd: true,
        scToThird: true,
        scFromKick: true,
        scFromSnare: true,
        assignments: ["Kick", "Hat Closed"],
      }),
      2,
    );
    assert.deepEqual(parsedHouse, {
      style: "TECH",
      swing: "light",
      scToHat: true,
      scToHatAdd: true,
      scToThird: true,
      scFromKick: true,
      scFromSnare: false,
      assignments: ["Kick", "Hat Closed"],
    });

    assert.equal(DNB_STYLES.length + HOUSE_STYLES.length + OTHER_STYLES.length, 30);
    console.log("ALL DRUMZGENERATOR UNIT TESTS PASSED");
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
