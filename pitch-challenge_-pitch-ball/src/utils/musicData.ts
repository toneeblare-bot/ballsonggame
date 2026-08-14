import { KeyName, ScaleDefinition, ScaleType, SongPreset, NoteInfo, LevelDefinition, NotationSystem } from '../types';

export const KEYS: KeyName[] = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const SOLFEGE_NAMES = ['Do', 'Di', 'Re', 'Ri', 'Mi', 'Fa', 'Fi', 'Sol', 'Si', 'La', 'Li', 'Ti'];

export const NOTE_COLORS: Record<string, string> = {
  'C': '#FF4B4B',   // Bright Red
  'C#': '#FF6B35',  // Red-Orange
  'D': '#FF8800',   // Orange
  'D#': '#FFAA00',  // Gold-Orange
  'E': '#FFCC00',   // Yellow
  'F': '#2EC4B6',   // Bright Teal
  'F#': '#00A896',  // Deep Teal
  'G': '#3A86FF',   // Vivid Blue
  'G#': '#6066FF',  // Indigo
  'A': '#8338EC',   // Vibrant Purple
  'A#': '#B5179E',  // Magenta
  'B': '#FF007F',   // Pink
};

/**
 * 6 Logical Progression Levels from beginner 3-note to rapid succession
 */
export const LEVELS_DATA: LevelDefinition[] = [
  {
    level: 1,
    title: 'Beginner 3-Note',
    badge: '🌟 Level 1',
    scaleType: 'solfege_3note',
    description: 'Master the 3 root notes (Do-Re-Mi / C-D-E) at a gentle, relaxing pace.',
    speed: 2.2,
    gateSpacing: 380,
    gatesRequired: 6,
    hasQuickSuccession: false,
    tolerance: 'forgiving',
    theme: 'toddler_park',
  },
  {
    level: 2,
    title: 'Pentatonic 5-Note',
    badge: '🎵 Level 2',
    scaleType: 'solfege_5note',
    description: 'Expand your voice with 5 harmonious notes (Do-Re-Mi-Fa-Sol).',
    speed: 2.6,
    gateSpacing: 340,
    gatesRequired: 8,
    hasQuickSuccession: false,
    tolerance: 'forgiving',
    theme: 'rainbow_kingdom',
  },
  {
    level: 3,
    title: 'Full Octave Major',
    badge: '🏰 Level 3',
    scaleType: 'major',
    description: 'Ascend and descend the complete 8-note musical octave.',
    speed: 2.9,
    gateSpacing: 300,
    gatesRequired: 10,
    hasQuickSuccession: false,
    tolerance: 'standard',
    theme: 'musical_castle',
  },
  {
    level: 4,
    title: 'Double-Tap Quick Succession',
    badge: '⚡ Level 4',
    scaleType: 'pentatonic_major',
    description: 'Hit two consecutive notes in rapid succession! Test agility.',
    speed: 3.2,
    gateSpacing: 260,
    gatesRequired: 12,
    hasQuickSuccession: true,
    tolerance: 'standard',
    theme: 'cyber_neon',
  },
  {
    level: 5,
    title: 'Blues & Minor Express',
    badge: '🌌 Level 5',
    scaleType: 'blues',
    description: 'Expressive soul tones with fast pairs and interval skips.',
    speed: 3.5,
    gateSpacing: 240,
    gatesRequired: 14,
    hasQuickSuccession: true,
    tolerance: 'standard',
    theme: 'cosmic_nebula',
  },
  {
    level: 6,
    title: 'Maestro Virtuoso',
    badge: '👑 Level 6',
    scaleType: 'solfege_full',
    description: 'Full-scale mastery with tight gates and lightning-fast note transitions.',
    speed: 3.8,
    gateSpacing: 210,
    gatesRequired: 16,
    hasQuickSuccession: true,
    tolerance: 'precise',
    theme: 'cyber_neon',
  },
];

/**
 * Returns formatted label based on chosen notation system (Do-Re-Mi vs A-B-C)
 */
export function getNoteDisplayLabel(note: NoteInfo, notation: NotationSystem): string {
  if (notation === 'letters') {
    return note.fullName; // e.g. "C4", "D4"
  }
  return note.solfege || note.name; // e.g. "Do", "Re"
}

export function getShortNoteLabel(note: NoteInfo, notation: NotationSystem): string {
  if (notation === 'letters') {
    return note.name; // e.g. "C", "D"
  }
  return note.solfege || note.name; // e.g. "Do", "Re"
}

/**
 * Evaluates vocal range to highlight which Octaves & Vocal Types are available in-game
 */
export interface OctaveAvailability {
  octave: number;
  label: string;
  desc: string;
  rangeNoteNames: string;
  isAvailable: boolean;
  isRecommended: boolean;
  overlapPercent: number;
}

export function getAvailableOctavesForRange(minMidi: number, maxMidi: number): OctaveAvailability[] {
  const octaves = [
    { oct: 2, label: 'Octave 2', desc: 'Bass / Deep Low (C2 - B2)', min: 36, max: 47 },
    { oct: 3, label: 'Octave 3', desc: 'Tenor / Baritone (C3 - B3)', min: 48, max: 59 },
    { oct: 4, label: 'Octave 4', desc: 'Kids & Alto (C4 - B4)', min: 60, max: 71 },
    { oct: 5, label: 'Octave 5', desc: 'Soprano / High (C5 - B5)', min: 72, max: 83 },
  ];

  const userCenterMidi = (minMidi + maxMidi) / 2;

  return octaves.map((item) => {
    // Check overlap between user sung range and this octave's range
    const overlapMin = Math.max(minMidi, item.min);
    const overlapMax = Math.min(maxMidi, item.max);
    const overlapCount = Math.max(0, overlapMax - overlapMin + 1);
    const overlapPercent = Math.min(100, Math.round((overlapCount / 12) * 100));

    // Octave is available if user can hit at least 4 notes in that octave or spans across it
    const isAvailable = overlapCount >= 3 || (minMidi <= item.min + 3 && maxMidi >= item.max - 3);

    // Recommended if user's comfortable center note falls in this octave
    const isRecommended = userCenterMidi >= item.min && userCenterMidi <= item.max + 2;

    return {
      octave: item.oct,
      label: item.label,
      desc: item.desc,
      rangeNoteNames: `${midiToNoteInfo(item.min).fullName} - ${midiToNoteInfo(item.max).fullName}`,
      isAvailable,
      isRecommended,
      overlapPercent,
    };
  });
}

export function getVocalTypeClassification(minMidi: number, maxMidi: number): { title: string; desc: string; icon: string; color: string } {
  const avg = (minMidi + maxMidi) / 2;
  if (avg < 50) {
    return { title: 'Bass / Deep Range', desc: 'Warm, resonant low vocal register', icon: '🎸', color: 'text-sky-400' };
  } else if (avg < 60) {
    return { title: 'Tenor / Baritone', desc: 'Comfortable versatile mid-low range', icon: '🎷', color: 'text-indigo-400' };
  } else if (avg < 72) {
    return { title: 'Kids / Alto Range', desc: 'Bright, crisp standard singing voice', icon: '🌟', color: 'text-amber-400' };
  } else {
    return { title: 'Soprano / High Range', desc: 'High, clear melodic register', icon: '✨', color: 'text-pink-400' };
  }
}

export const SCALES: Record<ScaleType, ScaleDefinition> = {
  solfege_3note: {
    id: 'solfege_3note',
    name: 'Toddler 3-Note (Do-Re-Mi)',
    description: 'Perfect for youngest toddlers! Just 3 easy notes.',
    intervals: [0, 2, 4],
    solfegeLabels: ['Do', 'Re', 'Mi'],
  },
  solfege_5note: {
    id: 'solfege_5note',
    name: 'Kids 5-Note Pentatonic',
    description: 'Fun & harmonious 5 notes (Do-Re-Mi-Fa-Sol)',
    intervals: [0, 2, 4, 5, 7],
    solfegeLabels: ['Do', 'Re', 'Mi', 'Fa', 'Sol'],
  },
  solfege_full: {
    id: 'solfege_full',
    name: 'Full Solfege Scale',
    description: 'Complete 8-note Do-Re-Mi-Fa-Sol-La-Ti-Do octave',
    intervals: [0, 2, 4, 5, 7, 9, 11, 12],
    solfegeLabels: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Ti', 'Do'],
  },
  major: {
    id: 'major',
    name: 'Major Scale',
    description: 'Bright, happy foundational scale for singing practice',
    intervals: [0, 2, 4, 5, 7, 9, 11, 12],
    solfegeLabels: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Ti', 'Do'],
  },
  minor: {
    id: 'minor',
    name: 'Natural Minor Scale',
    description: 'Emotional, mysterious scale tone practice',
    intervals: [0, 2, 3, 5, 7, 8, 10, 12],
    solfegeLabels: ['Do', 'Re', 'Me', 'Fa', 'Sol', 'Le', 'Te', 'Do'],
  },
  pentatonic_major: {
    id: 'pentatonic_major',
    name: 'Major Pentatonic',
    description: 'Very easy to sound great! 5 harmonious notes',
    intervals: [0, 2, 4, 7, 9, 12],
    solfegeLabels: ['Do', 'Re', 'Mi', 'Sol', 'La', 'Do'],
  },
  pentatonic_minor: {
    id: 'pentatonic_minor',
    name: 'Minor Pentatonic',
    description: 'Soulful & bluesy 5-note pattern',
    intervals: [0, 3, 5, 7, 10, 12],
    solfegeLabels: ['Do', 'Me', 'Fa', 'Sol', 'Te', 'Do'],
  },
  blues: {
    id: 'blues',
    name: 'Blues Scale',
    description: 'Fun expressive 6-note vocal challenge',
    intervals: [0, 3, 5, 6, 7, 10, 12],
    solfegeLabels: ['Do', 'Me', 'Fa', 'Fi', 'Sol', 'Te', 'Do'],
  },
};

/**
 * Converts MIDI note number to Frequency in Hz
 */
export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Converts Frequency in Hz to exact MIDI number (fractional)
 */
export function freqToMidiExact(freq: number): number {
  if (freq <= 0) return 0;
  return 69 + 12 * Math.log2(freq / 440);
}

/**
 * Get MIDI note number from Key name and Octave
 */
export function noteToMidi(key: KeyName, octave: number): number {
  const keyIndex = KEYS.indexOf(key);
  return (octave + 1) * 12 + keyIndex;
}

/**
 * Get Note Details from MIDI number
 */
export function midiToNoteInfo(midi: number): NoteInfo {
  const roundedMidi = Math.round(midi);
  const keyIndex = (roundedMidi % 12 + 12) % 12;
  const keyName = KEYS[keyIndex];
  const octave = Math.floor(roundedMidi / 12) - 1;
  const fullName = `${keyName}${octave}`;
  const freq = midiToFreq(roundedMidi);
  const color = NOTE_COLORS[keyName] || '#3B82F6';

  return {
    name: keyName,
    octave,
    fullName,
    midi: roundedMidi,
    freq,
    color,
  };
}

/**
 * Returns list of NoteInfo objects for a scale given Root Key and Octave
 */
export function getScaleNotes(rootKey: KeyName, rootOctave: number, scaleType: ScaleType): NoteInfo[] {
  const rootMidi = noteToMidi(rootKey, rootOctave);
  const scaleDef = SCALES[scaleType] || SCALES.major;

  return scaleDef.intervals.map((interval, index) => {
    const midi = rootMidi + interval;
    const noteInfo = midiToNoteInfo(midi);
    const solfege = scaleDef.solfegeLabels[index] || `N${index + 1}`;
    return {
      ...noteInfo,
      solfege,
    };
  });
}

/**
 * Nursery Rhymes & Vocal Songs for Song Runner Mode
 */
export const SONG_PRESETS: SongPreset[] = [
  {
    id: 'twinkle_twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    category: 'Kids Nursery',
    recommendedKey: 'C',
    recommendedOctave: 4,
    bpm: 85,
    notes: [
      { noteOffset: 0, durationMs: 700, lyric: 'Twin-', solfege: 'Do' },
      { noteOffset: 0, durationMs: 700, lyric: 'kle', solfege: 'Do' },
      { noteOffset: 7, durationMs: 700, lyric: 'Twin-', solfege: 'Sol' },
      { noteOffset: 7, durationMs: 700, lyric: 'kle', solfege: 'Sol' },
      { noteOffset: 9, durationMs: 700, lyric: 'Lit-', solfege: 'La' },
      { noteOffset: 9, durationMs: 700, lyric: 'tle', solfege: 'La' },
      { noteOffset: 7, durationMs: 1400, lyric: 'Star', solfege: 'Sol' },
      
      { noteOffset: 5, durationMs: 700, lyric: 'How', solfege: 'Fa' },
      { noteOffset: 5, durationMs: 700, lyric: 'I', solfege: 'Fa' },
      { noteOffset: 4, durationMs: 700, lyric: 'Won-', solfege: 'Mi' },
      { noteOffset: 4, durationMs: 700, lyric: 'der', solfege: 'Mi' },
      { noteOffset: 2, durationMs: 700, lyric: 'What', solfege: 'Re' },
      { noteOffset: 2, durationMs: 700, lyric: 'You', solfege: 'Re' },
      { noteOffset: 0, durationMs: 1400, lyric: 'Are!', solfege: 'Do' },
    ],
  },
  {
    id: 'mary_lamb',
    title: 'Mary Had a Little Lamb',
    category: 'Kids Nursery',
    recommendedKey: 'C',
    recommendedOctave: 4,
    bpm: 90,
    notes: [
      { noteOffset: 4, durationMs: 600, lyric: 'Ma-', solfege: 'Mi' },
      { noteOffset: 2, durationMs: 600, lyric: 'ry', solfege: 'Re' },
      { noteOffset: 0, durationMs: 600, lyric: 'had', solfege: 'Do' },
      { noteOffset: 2, durationMs: 600, lyric: 'a', solfege: 'Re' },
      { noteOffset: 4, durationMs: 600, lyric: 'lit-', solfege: 'Mi' },
      { noteOffset: 4, durationMs: 600, lyric: 'tle', solfege: 'Mi' },
      { noteOffset: 4, durationMs: 1200, lyric: 'lamb,', solfege: 'Mi' },

      { noteOffset: 2, durationMs: 600, lyric: 'lit-', solfege: 'Re' },
      { noteOffset: 2, durationMs: 600, lyric: 'tle', solfege: 'Re' },
      { noteOffset: 2, durationMs: 1200, lyric: 'lamb,', solfege: 'Re' },

      { noteOffset: 4, durationMs: 600, lyric: 'lit-', solfege: 'Mi' },
      { noteOffset: 7, durationMs: 600, lyric: 'tle', solfege: 'Sol' },
      { noteOffset: 7, durationMs: 1200, lyric: 'lamb,', solfege: 'Sol' },
    ],
  },
  {
    id: 'abc_song',
    title: 'The ABC Song',
    category: 'Kids Nursery',
    recommendedKey: 'C',
    recommendedOctave: 4,
    bpm: 88,
    notes: [
      { noteOffset: 0, durationMs: 600, lyric: 'A', solfege: 'Do' },
      { noteOffset: 0, durationMs: 600, lyric: 'B', solfege: 'Do' },
      { noteOffset: 7, durationMs: 600, lyric: 'C', solfege: 'Sol' },
      { noteOffset: 7, durationMs: 600, lyric: 'D', solfege: 'Sol' },
      { noteOffset: 9, durationMs: 600, lyric: 'E', solfege: 'La' },
      { noteOffset: 9, durationMs: 600, lyric: 'F', solfege: 'La' },
      { noteOffset: 7, durationMs: 1200, lyric: 'G', solfege: 'Sol' },

      { noteOffset: 5, durationMs: 500, lyric: 'H', solfege: 'Fa' },
      { noteOffset: 5, durationMs: 500, lyric: 'I', solfege: 'Fa' },
      { noteOffset: 4, durationMs: 500, lyric: 'J', solfege: 'Mi' },
      { noteOffset: 4, durationMs: 500, lyric: 'K', solfege: 'Mi' },
      { noteOffset: 2, durationMs: 500, lyric: 'L M N O P', solfege: 'Re' },
      { noteOffset: 0, durationMs: 1200, lyric: 'Q', solfege: 'Do' },
    ],
  },
  {
    id: 'do_re_mi',
    title: 'Do-Re-Mi Fun',
    category: 'Vocal Exercises',
    recommendedKey: 'C',
    recommendedOctave: 4,
    bpm: 90,
    notes: [
      { noteOffset: 0, durationMs: 800, lyric: 'Do', solfege: 'Do' },
      { noteOffset: 2, durationMs: 800, lyric: 'Re', solfege: 'Re' },
      { noteOffset: 4, durationMs: 800, lyric: 'Mi', solfege: 'Mi' },
      { noteOffset: 0, durationMs: 800, lyric: 'Do', solfege: 'Do' },
      { noteOffset: 4, durationMs: 800, lyric: 'Mi', solfege: 'Mi' },
      { noteOffset: 0, durationMs: 800, lyric: 'Do', solfege: 'Do' },
      { noteOffset: 4, durationMs: 1400, lyric: 'Mi', solfege: 'Mi' },

      { noteOffset: 2, durationMs: 800, lyric: 'Re', solfege: 'Re' },
      { noteOffset: 4, durationMs: 800, lyric: 'Mi', solfege: 'Mi' },
      { noteOffset: 5, durationMs: 800, lyric: 'Fa', solfege: 'Fa' },
      { noteOffset: 5, durationMs: 800, lyric: 'Fa', solfege: 'Fa' },
      { noteOffset: 4, durationMs: 800, lyric: 'Mi', solfege: 'Mi' },
      { noteOffset: 2, durationMs: 800, lyric: 'Re', solfege: 'Re' },
      { noteOffset: 5, durationMs: 1400, lyric: 'Fa', solfege: 'Fa' },
    ],
  },
  {
    id: 'ode_to_joy',
    title: 'Ode to Joy',
    category: 'Classic Melodies',
    recommendedKey: 'G',
    recommendedOctave: 3,
    bpm: 95,
    notes: [
      { noteOffset: 4, durationMs: 600, lyric: 'Joy', solfege: 'Mi' },
      { noteOffset: 4, durationMs: 600, lyric: 'ful', solfege: 'Mi' },
      { noteOffset: 5, durationMs: 600, lyric: 'Joy', solfege: 'Fa' },
      { noteOffset: 7, durationMs: 600, lyric: 'ful', solfege: 'Sol' },
      { noteOffset: 7, durationMs: 600, lyric: 'We', solfege: 'Sol' },
      { noteOffset: 5, durationMs: 600, lyric: 'a-', solfege: 'Fa' },
      { noteOffset: 4, durationMs: 600, lyric: 'dore', solfege: 'Mi' },
      { noteOffset: 2, durationMs: 600, lyric: 'Thee', solfege: 'Re' },
      { noteOffset: 0, durationMs: 600, lyric: 'God', solfege: 'Do' },
      { noteOffset: 0, durationMs: 600, lyric: 'of', solfege: 'Do' },
      { noteOffset: 2, durationMs: 600, lyric: 'Glo-', solfege: 'Re' },
      { noteOffset: 4, durationMs: 600, lyric: 'ry', solfege: 'Mi' },
      { noteOffset: 4, durationMs: 900, lyric: 'Lord', solfege: 'Mi' },
      { noteOffset: 2, durationMs: 300, lyric: 'of', solfege: 'Re' },
      { noteOffset: 2, durationMs: 1200, lyric: 'Love', solfege: 'Re' },
    ],
  },
];
