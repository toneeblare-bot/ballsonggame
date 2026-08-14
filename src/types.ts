export type GameMode = 'levels' | 'toddler' | 'rhythm_precision' | 'scale_runner' | 'song_runner' | 'free_run';

export type NotationSystem = 'solfege' | 'letters';

export type KeyName = 'C' | 'C#' | 'D' | 'D#' | 'E' | 'F' | 'F#' | 'G' | 'G#' | 'A' | 'A#' | 'B';

export type ScaleType = 
  | 'major' 
  | 'minor' 
  | 'pentatonic_major' 
  | 'pentatonic_minor' 
  | 'solfege_3note' 
  | 'solfege_5note' 
  | 'solfege_full' 
  | 'blues';

export interface LevelDefinition {
  level: number;
  title: string;
  badge: string;
  scaleType: ScaleType;
  description: string;
  speed: number;
  gateSpacing: number;
  gatesRequired: number;
  hasQuickSuccession: boolean; // whether two notes appear in quick succession
  tolerance: PitchTolerance;
  theme: ThemeSkin;
}

export type PitchTolerance = 'forgiving' | 'standard' | 'precise';

export type ThemeSkin = 'toddler_park' | 'cosmic_nebula' | 'rainbow_kingdom' | 'musical_castle' | 'cyber_neon';

export type BallAvatar = 'star' | 'birdie' | 'kitty' | 'blob' | 'comet' | 'note';

export interface NoteInfo {
  name: KeyName;
  octave: number;
  fullName: string; // e.g. "C4"
  midi: number;
  freq: number;
  solfege?: string; // e.g. "Do"
  color: string; // Hex or Tailwind color for lane/gate
}

export interface ScaleDefinition {
  id: ScaleType;
  name: string;
  description: string;
  intervals: number[]; // relative semitones from root
  solfegeLabels: string[];
}

export interface SongNote {
  noteOffset: number; // semitones from key root
  durationMs: number;
  lyric?: string;
  solfege?: string;
}

export interface SongPreset {
  id: string;
  title: string;
  category: 'Kids Nursery' | 'Classic Melodies' | 'Vocal Exercises';
  recommendedKey: KeyName;
  recommendedOctave: number;
  notes: SongNote[];
  bpm: number;
}

export interface VocalRange {
  minMidi: number; // e.g. 57 (A3) or 60 (C4)
  maxMidi: number; // e.g. 77 (F5) or 84 (C6)
  userComfortRootOctave: number;
}

export interface DetectedPitch {
  freq: number;
  midi: number;
  exactMidi: number;
  noteName: KeyName;
  octave: number;
  fullName: string;
  centsOff: number;
  clarity: number; // 0 to 1 confidence
  volume: number; // 0 to 1 RMS volume level
}

export interface GateObstacle {
  id: string;
  x: number; // canvas X position
  targetMidi: number;
  targetNoteName: string;
  solfegeLabel?: string;
  width: number;
  height: number;
  type: 'ring' | 'tunnel' | 'wall_gap' | 'star_cluster';
  passed: boolean;
  hit: boolean;
  starsCount: number;
  starsCollected: number[];
  color: string;
  holdTimeMs?: number;
  requiredHoldTimeMs?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  shape?: 'circle' | 'star' | 'note';
}

export interface GameStats {
  score: number;
  starsCollected: number;
  totalGates: number;
  gatesHit: number;
  combo: number;
  maxCombo: number;
  accuracyPercent: number;
  pitchPuritySamples: number[];
  highestNoteHit?: string;
  lowestNoteHit?: string;
}

export interface LevelScoreRecord {
  score: number;
  stars: number;
  accuracy: number;
  completedAt: number;
}

export interface UserProfileSettings {
  notationSystem: NotationSystem;
  rootKey: KeyName;
  rootOctave: number;
  scaleType: ScaleType;
  selectedSongId: string;
  tolerance: PitchTolerance;
  theme: ThemeSkin;
  avatar: BallAvatar;
  vocalRange: VocalRange;
  isMuted: boolean;
  showPiano: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  avatar: BallAvatar;
  color: string;
  createdAt: number;
  lastActive: number;
  currentLevel: number;
  unlockedLevels: number[];
  highScores: Record<GameMode, number>;
  levelScores: Record<number, LevelScoreRecord>;
  totalStars: number;
  totalGamesPlayed: number;
  settings: UserProfileSettings;
}
