import * as crypto from "node:crypto";
import { DECLICK_FADE_OUT_MS, FADE_OUT_MS, type DecodedAudio } from "./types";

export interface ProcessWavOptions {
  targetDurationSec?: number;
  gainDb: number;
  applyFadeOut3ms: boolean;
}

export interface EncodedWavResult {
  wavBuffer: Buffer;
  contentHash: string;
}

function sanitizeSample(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function createDeterministicRng(seed = 0x12345678): () => number {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

export function decodeWavBuffer(buffer: Buffer): DecodedAudio {
  if (
    buffer.length < 44 ||
    buffer.toString("ascii", 0, 4) !== "RIFF" ||
    buffer.toString("ascii", 8, 12) !== "WAVE"
  ) {
    throw new Error("Invalid WAV buffer.");
  }

  let audioFormat = 0;
  let numChannels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;

  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString("ascii", offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const chunkDataStart = offset + 8;
    const remaining = buffer.length - chunkDataStart;

    if (remaining < 0) break;
    const safeChunkSize = Math.min(chunkSize, remaining);

    if (chunkId === "fmt ") {
      if (safeChunkSize < 16) {
        throw new Error("Corrupted WAV fmt chunk.");
      }
      audioFormat = buffer.readUInt16LE(chunkDataStart);
      numChannels = buffer.readUInt16LE(chunkDataStart + 2);
      sampleRate = buffer.readUInt32LE(chunkDataStart + 4);
      bitsPerSample = buffer.readUInt16LE(chunkDataStart + 14);

      if (audioFormat === 0xfffe && safeChunkSize >= 26) {
        audioFormat = buffer.readUInt16LE(chunkDataStart + 24);
      }
    } else if (chunkId === "data") {
      dataOffset = chunkDataStart;
      dataSize = safeChunkSize;
    }

    if (chunkSize > remaining) break;
    const nextOffset = chunkDataStart + chunkSize + (chunkSize % 2);
    if (nextOffset <= offset) break;
    offset = nextOffset;
  }

  if (dataOffset < 0 || numChannels <= 0 || sampleRate <= 0 || bitsPerSample <= 0) {
    throw new Error("Unsupported or incomplete WAV file.");
  }

  const bytesPerSample = bitsPerSample / 8;
  const blockAlign = numChannels * bytesPerSample;
  if (!Number.isInteger(bytesPerSample) || blockAlign <= 0) {
    throw new Error("Invalid WAV block alignment.");
  }

  const frames = Math.floor(dataSize / blockAlign);
  const totalSamples = frames * numChannels;
  const samples = new Float32Array(totalSamples);
  const absOffset = buffer.byteOffset + dataOffset;
  let peakAmplitude = 0;

  if (audioFormat === 3 && bitsPerSample === 32) {
    if (absOffset % 4 === 0) {
      const view = new Float32Array(buffer.buffer, absOffset, totalSamples);
      for (let i = 0; i < totalSamples; i++) {
        const s = sanitizeSample(view[i]!);
        samples[i] = s;
        const absVal = Math.abs(s);
        if (absVal > peakAmplitude) peakAmplitude = absVal;
      }
    } else {
      for (let i = 0; i < totalSamples; i++) {
        const s = sanitizeSample(buffer.readFloatLE(dataOffset + i * 4));
        samples[i] = s;
        const absVal = Math.abs(s);
        if (absVal > peakAmplitude) peakAmplitude = absVal;
      }
    }
  } else if (audioFormat === 3 && bitsPerSample === 64) {
    for (let i = 0; i < totalSamples; i++) {
      const s = sanitizeSample(buffer.readDoubleLE(dataOffset + i * 8));
      samples[i] = s;
      const absVal = Math.abs(s);
      if (absVal > peakAmplitude) peakAmplitude = absVal;
    }
  } else if (audioFormat === 1 && bitsPerSample === 16) {
    if (absOffset % 2 === 0) {
      const view = new Int16Array(buffer.buffer, absOffset, totalSamples);
      for (let i = 0; i < totalSamples; i++) {
        const s = view[i]! / 32768;
        samples[i] = s;
        const absVal = Math.abs(s);
        if (absVal > peakAmplitude) peakAmplitude = absVal;
      }
    } else {
      for (let i = 0; i < totalSamples; i++) {
        const s = buffer.readInt16LE(dataOffset + i * 2) / 32768;
        samples[i] = s;
        const absVal = Math.abs(s);
        if (absVal > peakAmplitude) peakAmplitude = absVal;
      }
    }
  } else if (audioFormat === 1 && bitsPerSample === 24) {
    for (let i = 0; i < totalSamples; i++) {
      const pos = dataOffset + i * 3;
      const b0 = buffer[pos]!;
      const b1 = buffer[pos + 1]!;
      const b2 = buffer[pos + 2]!;
      let val = b0 | (b1 << 8) | (b2 << 16);
      if (val & 0x800000) val |= 0xff000000;
      const s = val / 8388608;
      samples[i] = s;
      const absVal = Math.abs(s);
      if (absVal > peakAmplitude) peakAmplitude = absVal;
    }
  } else if (audioFormat === 1 && bitsPerSample === 32) {
    if (absOffset % 4 === 0) {
      const view = new Int32Array(buffer.buffer, absOffset, totalSamples);
      for (let i = 0; i < totalSamples; i++) {
        const s = view[i]! / 2147483648;
        samples[i] = s;
        const absVal = Math.abs(s);
        if (absVal > peakAmplitude) peakAmplitude = absVal;
      }
    } else {
      for (let i = 0; i < totalSamples; i++) {
        const s = buffer.readInt32LE(dataOffset + i * 4) / 2147483648;
        samples[i] = s;
        const absVal = Math.abs(s);
        if (absVal > peakAmplitude) peakAmplitude = absVal;
      }
    }
  } else if (audioFormat === 1 && bitsPerSample === 8) {
    for (let i = 0; i < totalSamples; i++) {
      const s = (buffer[dataOffset + i]! - 128) / 128;
      samples[i] = s;
      const absVal = Math.abs(s);
      if (absVal > peakAmplitude) peakAmplitude = absVal;
    }
  } else {
    throw new Error(`Unsupported WAV format (code ${audioFormat}, ${bitsPerSample}-bit).`);
  }

  return {
    sampleRate,
    numChannels,
    frames,
    durationSec: sampleRate > 0 ? frames / sampleRate : 0,
    peakAmplitude,
    samples,
  };
}

function writePcm24Header(
  out: Buffer,
  sampleRate: number,
  numChannels: number,
  frames: number,
): void {
  const bytesPerSample = 3;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = frames * blockAlign;

  out.write("RIFF", 0, "ascii");
  out.writeUInt32LE(36 + dataSize, 4);
  out.write("WAVE", 8, "ascii");

  out.write("fmt ", 12, "ascii");
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20); // WAVE_FORMAT_PCM
  out.writeUInt16LE(numChannels, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(byteRate, 28);
  out.writeUInt16LE(blockAlign, 32);
  out.writeUInt16LE(24, 34);

  out.write("data", 36, "ascii");
  out.writeUInt32LE(dataSize, 40);
}

export function encodeDecodedVariantToWavWithHash(
  audio: DecodedAudio,
  options: ProcessWavOptions,
): EncodedWavResult {
  const { sampleRate, numChannels, samples } = audio;

  let outFrames = audio.frames;
  if (options.targetDurationSec !== undefined && options.targetDurationSec > 0) {
    const requestedFrames = Math.max(1, Math.round(options.targetDurationSec * sampleRate));
    outFrames = Math.min(outFrames, requestedFrames);
  }

  let gainLinear = Math.abs(options.gainDb) > 1e-6 ? Math.pow(10, options.gainDb / 20) : 1;
  const effectivePeak = audio.peakAmplitude * gainLinear;
  if (effectivePeak > 1.0) {
    gainLinear *= 0.99 / effectivePeak;
  }
  const needsGain = Math.abs(gainLinear - 1) > 1e-7;

  let fadeMs = 0;
  if (options.applyFadeOut3ms && outFrames > 1) {
    fadeMs = FADE_OUT_MS;
  } else if (outFrames > 1) {
    const lastFrameStart = (outFrames - 1) * numChannels;
    let tailPeak = 0;
    for (let ch = 0; ch < numChannels; ch++) {
      const absVal = Math.abs((samples[lastFrameStart + ch] ?? 0) * gainLinear);
      if (absVal > tailPeak) tailPeak = absVal;
    }
    if (tailPeak > 1e-3) {
      fadeMs = DECLICK_FADE_OUT_MS;
    }
  }

  const fadeFrames =
    fadeMs > 0
      ? Math.min(outFrames, Math.max(1, Math.round((fadeMs / 1000) * sampleRate)))
      : 0;
  const fadeStart = outFrames - fadeFrames;
  const applyDither = needsGain || fadeFrames > 0;
  const nextRand = applyDither ? createDeterministicRng() : null;

  const headerSize = 44;
  const dataSize = outFrames * numChannels * 3;
  const wavBuffer = Buffer.allocUnsafe(headerSize + dataSize);
  writePcm24Header(wavBuffer, sampleRate, numChannels, outFrames);

  let sampleIdx = 0;
  let pos = headerSize;
  for (let frame = 0; frame < outFrames; frame++) {
    let frameScale = gainLinear;
    if (fadeFrames > 0 && frame >= fadeStart) {
      const t = (frame - fadeStart + 1) / fadeFrames;
      frameScale *= 0.5 * (1 + Math.cos(Math.PI * t));
    }

    for (let ch = 0; ch < numChannels; ch++) {
      const s = samples[sampleIdx++]! * frameScale;
      const clamped = s < -1 ? -1 : s > 1 ? 1 : s;
      const scaled = clamped < 0 ? clamped * 8388608 : clamped * 8388607;
      const dither = nextRand ? nextRand() - nextRand() : 0;
      let val = Math.round(scaled + dither);
      if (val < -8388608) val = -8388608;
      else if (val > 8388607) val = 8388607;
      wavBuffer[pos++] = val & 0xff;
      wavBuffer[pos++] = (val >> 8) & 0xff;
      wavBuffer[pos++] = (val >> 16) & 0xff;
    }
  }

  const contentHash = crypto.createHash("sha256").update(wavBuffer).digest("hex");
  return { wavBuffer, contentHash };
}
