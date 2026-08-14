import { DetectedPitch, KeyName } from '../types';
import { freqToMidiExact, midiToFreq, midiToNoteInfo } from './musicData';

let audioCtx: AudioContext | null = null;
let micStream: MediaStream | null = null;
let analyserNode: AnalyserNode | null = null;
let isMicrophoneActive = false;

// Audio Context Singleton getter
export function getAudioContext(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Request Microphone Access and setup Web Audio Analyser
 */
export async function startMicrophone(): Promise<boolean> {
  try {
    const ctx = getAudioContext();
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const source = ctx.createMediaStreamSource(micStream);
    analyserNode = ctx.createAnalyser();
    analyserNode.fftSize = 2048; // Good balance for low latency and pitch frequency resolution
    source.connect(analyserNode);

    isMicrophoneActive = true;
    return true;
  } catch (err) {
    console.warn('Microphone permission denied or unavailable:', err);
    isMicrophoneActive = false;
    return false;
  }
}

/**
 * Stop Microphone stream
 */
export function stopMicrophone() {
  if (micStream) {
    micStream.getTracks().forEach((track) => track.stop());
    micStream = null;
  }
  analyserNode = null;
  isMicrophoneActive = false;
}

export function isMicActive(): boolean {
  return isMicrophoneActive;
}

/**
 * Autocorrelation algorithm with Parabolic Interpolation for Pitch Detection
 */
export function detectPitchFromMic(sensitivityThreshold = 0.02): DetectedPitch | null {
  if (!analyserNode || !isMicrophoneActive) return null;

  const buffer = new Float32Array(analyserNode.fftSize);
  analyserNode.getFloatTimeDomainData(buffer);

  // 1. Calculate RMS Volume Level
  let sumSq = 0;
  for (let i = 0; i < buffer.length; i++) {
    sumSq += buffer[i] * buffer[i];
  }
  const rms = Math.sqrt(sumSq / buffer.length);

  // Noise gate - if volume is too quiet (ambient room noise / silence), return null
  if (rms < sensitivityThreshold) {
    return null;
  }

  // 2. Autocorrelation
  const sampleRate = getAudioContext().sampleRate;
  const SIZE = buffer.length;
  const r = new Float32Array(SIZE);

  for (let i = 0; i < SIZE; i++) {
    let sum = 0;
    for (let j = 0; j < SIZE - i; j++) {
      sum += buffer[j] * buffer[j + i];
    }
    r[i] = sum;
  }

  // Find first dip
  let d = 0;
  while (d < SIZE - 1 && r[d] > r[d + 1]) d++;

  // Find maximum peak after first dip
  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < SIZE; i++) {
    if (r[i] > maxval) {
      maxval = r[i];
      maxpos = i;
    }
  }

  let T0 = maxpos;

  if (T0 <= 0 || T0 >= SIZE - 1) return null;

  // Clarity ratio check - ensure signal is periodic (musical tone or singing vowel)
  const clarity = r[0] > 0 ? Math.min(1, maxval / r[0]) : 0;
  if (clarity < 0.55) {
    return null; // Reject unvoiced background noise or speech consonants
  }

  // 3. Parabolic Interpolation for accurate fractional bin position
  const x1 = r[T0 - 1];
  const x2 = r[T0];
  const x3 = r[T0 + 1];
  const a = (x1 + x3 - 2 * x2) / 2;
  const b = (x3 - x1) / 2;
  if (a !== 0) {
    T0 = T0 - b / (2 * a);
  }

  if (T0 <= 0) return null;

  const pitchFreq = sampleRate / T0;

  // Filter out unrealistic vocal frequencies (e.g., < 60 Hz or > 1800 Hz)
  if (pitchFreq < 60 || pitchFreq > 1800 || isNaN(pitchFreq)) {
    return null;
  }

  const exactMidi = freqToMidiExact(pitchFreq);
  const roundedMidi = Math.round(exactMidi);
  const noteInfo = midiToNoteInfo(roundedMidi);
  const centsOff = (exactMidi - roundedMidi) * 100;

  return {
    freq: Math.round(pitchFreq * 10) / 10,
    midi: roundedMidi,
    exactMidi,
    noteName: noteInfo.name as KeyName,
    octave: noteInfo.octave,
    fullName: noteInfo.fullName,
    centsOff: Math.round(centsOff),
    clarity,
    volume: Math.min(1, rms * 15),
  };
}

let isMutedGlobal = false;
const pitchSubscribers: Set<(pitch: DetectedPitch | null) => void> = new Set();
let pitchLoopRunning = false;

function runPitchLoop() {
  if (pitchLoopRunning) return;
  pitchLoopRunning = true;

  const loop = () => {
    if (isMicrophoneActive) {
      const pitch = detectPitchFromMic(0.015);
      pitchSubscribers.forEach((cb) => cb(pitch));
    } else {
      pitchSubscribers.forEach((cb) => cb(null));
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

export function subscribeToPitch(callback: (pitch: DetectedPitch | null) => void): () => void {
  pitchSubscribers.add(callback);
  if (!pitchLoopRunning) {
    runPitchLoop();
  }
  return () => {
    pitchSubscribers.delete(callback);
  };
}

export function setAudioMuted(muted: boolean) {
  isMutedGlobal = muted;
}

/**
 * Play a synthesized musical reference note (Piano / Bell sound)
 */
export function playReferenceNote(midi: number, durationSec = 0.8) {
  if (isMutedGlobal) return;
  try {
    const ctx = getAudioContext();
    const freq = midiToFreq(midi);

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    // Warm filter envelope
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 3, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + durationSec);

    // ADSR Envelope
    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.3, now + 0.05); // Attack
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + durationSec); // Release

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec);
  } catch (e) {
    console.warn('Audio play note error:', e);
  }
}

/**
 * Sound FX generators for game actions
 */
export function playSoundFX(type: 'star' | 'gate' | 'miss' | 'complete' | 'beep' | 'pop') {
  if (isMutedGlobal) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    if (type === 'pop') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(400, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'star') {
      // Arpeggio chime
      [1046.5, 1318.5, 1567.98].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.15, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.25);
      });
    } else if (type === 'gate') {
      // Warm chord hit
      [523.25, 659.25, 783.99].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      });
    } else if (type === 'miss') {
      // Soft gentle blip (not harsh for kids)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.2);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'beep') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'complete') {
      // Fanfare
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.25, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.4);
      });
    }
  } catch (e) {
    console.warn('Sound FX error:', e);
  }
}
