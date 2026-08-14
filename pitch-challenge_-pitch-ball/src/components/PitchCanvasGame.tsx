import React, { useRef, useEffect, useState } from 'react';
import { 
  DetectedPitch, 
  GateObstacle, 
  GameMode, 
  GameStats, 
  KeyName, 
  NoteInfo, 
  Particle, 
  PitchTolerance, 
  ScaleType, 
  SongPreset, 
  ThemeSkin, 
  BallAvatar, 
  VocalRange, 
  NotationSystem 
} from '../types';
import { playSoundFX, playReferenceNote } from '../utils/audioEngine';
import { SONG_PRESETS, LEVELS_DATA, getNoteDisplayLabel, noteToMidi } from '../utils/musicData';

interface PitchCanvasGameProps {
  currentPitch: DetectedPitch | null;
  manualPitchMidi: number | null;
  gameMode: GameMode;
  currentLevel: number;
  notationSystem: NotationSystem;
  gameState: 'idle' | 'playing' | 'paused' | 'gameover' | 'levelcomplete';
  setGameState: (st: 'idle' | 'playing' | 'paused' | 'gameover' | 'levelcomplete') => void;
  rootKey: KeyName;
  rootOctave: number;
  scaleType: ScaleType;
  scaleNotes: NoteInfo[];
  vocalRange: VocalRange;
  tolerance: PitchTolerance;
  theme: ThemeSkin;
  avatar: BallAvatar;
  isMuted: boolean;
  selectedSongId: string;
  onUpdateStats: (stats: GameStats) => void;
  setActiveTargetNote: (note: NoteInfo | null) => void;
  onLevelComplete?: (level: number) => void;
}

// Safe Canvas Rounded Rectangle Helper (prevents native ctx.roundRect crashes)
function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (!isFinite(x) || !isFinite(y) || !isFinite(w) || !isFinite(h) || w <= 0 || h <= 0) return;
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export const PitchCanvasGame: React.FC<PitchCanvasGameProps> = ({
  currentPitch,
  manualPitchMidi,
  gameMode,
  currentLevel,
  notationSystem,
  gameState,
  setGameState,
  rootKey,
  rootOctave,
  scaleType,
  scaleNotes,
  vocalRange,
  tolerance,
  theme,
  avatar,
  isMuted,
  selectedSongId,
  onUpdateStats,
  setActiveTargetNote,
  onLevelComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Smooth lerped Y position for Pitch Ball
  const ballYRef = useRef<number>(300);
  const targetYRef = useRef<number>(300);
  const activeMidiRef = useRef<number | null>(null);

  const lastTargetNoteMidiRef = useRef<number | null>(null);
  const isLevelCompletedRef = useRef<boolean>(false);

  // Obstacles, particles, and stats ref
  const gatesRef = useRef<GateObstacle[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<{ x: number; y: number; text: string; alpha: number; color: string }[]>([]);

  // Song runner & Level runner state refs
  const songNoteIndexRef = useRef<number>(0);
  const nextObstacleSpawnXRef = useRef<number>(600);

  // Live Stats State
  const statsRef = useRef<GameStats>({
    score: 0,
    starsCollected: 0,
    totalGates: 0,
    gatesHit: 0,
    combo: 0,
    maxCombo: 0,
    accuracyPercent: 100,
    pitchPuritySamples: [],
  });

  const [liveScore, setLiveScore] = useState(0);
  const [liveCombo, setLiveCombo] = useState(0);
  const [liveStars, setLiveStars] = useState(0);
  const [liveGatesHit, setLiveGatesHit] = useState(0);

  // Level Warmup Preview Demonstration State
  const introRef = useRef<{
    active: boolean;
    notes: NoteInfo[];
    currentIndex: number;
    startTime: number;
    lastPlayedIndex: number;
    completed: boolean;
  }>({
    active: false,
    notes: [],
    currentIndex: 0,
    startTime: 0,
    lastPlayedIndex: -1,
    completed: false,
  });
  const [isIntroRunning, setIsIntroRunning] = useState<boolean>(false);

  // Active Level Config
  const activeLevelDef = LEVELS_DATA.find((l) => l.level === currentLevel) || LEVELS_DATA[0];

  // Active song reference
  const currentSong = SONG_PRESETS.find((s) => s.id === selectedSongId) || SONG_PRESETS[0];

  const handleSkipWarmup = () => {
    introRef.current.active = false;
    introRef.current.completed = true;
    setIsIntroRunning(false);
    nextObstacleSpawnXRef.current = canvasRef.current?.width ? canvasRef.current.width + 80 : 500;
    if (!isMuted) playSoundFX('pop');
  };

  // Reset Game Objects on Start/Restart
  useEffect(() => {
    if (gameState === 'playing') {
      isLevelCompletedRef.current = false;
      lastTargetNoteMidiRef.current = null;
      gatesRef.current = [];
      particlesRef.current = [];
      floatingTextsRef.current = [];
      songNoteIndexRef.current = 0;

      statsRef.current = {
        score: 0,
        starsCollected: 0,
        totalGates: 0,
        gatesHit: 0,
        combo: 0,
        maxCombo: 0,
        accuracyPercent: 100,
        pitchPuritySamples: [],
      };

      setLiveScore(0);
      setLiveCombo(0);
      setLiveStars(0);
      setLiveGatesHit(0);

      // In Levels mode: start start-of-level expectation warmup demo!
      if (gameMode === 'levels') {
        introRef.current = {
          active: true,
          notes: scaleNotes,
          currentIndex: 0,
          startTime: Date.now(),
          lastPlayedIndex: -1,
          completed: false,
        };
        setIsIntroRunning(true);
        nextObstacleSpawnXRef.current = 750; // Delay first gate until warmup finishes
      } else {
        introRef.current = {
          active: false,
          notes: [],
          currentIndex: 0,
          startTime: 0,
          lastPlayedIndex: -1,
          completed: true,
        };
        setIsIntroRunning(false);
        nextObstacleSpawnXRef.current = 500;
      }
    } else {
      introRef.current.active = false;
      setIsIntroRunning(false);
    }
  }, [gameState, gameMode, currentLevel, selectedSongId, rootKey, scaleType, scaleNotes]);

  // Calculate Target Pitch Height based on active scale notes and vocal range
  useEffect(() => {
    // If intro preview demo is currently active, ball position is controlled by the demo loop
    if (introRef.current.active) return;

    let pitchMidi: number | null = null;

    if (currentPitch && currentPitch.clarity > 0.5) {
      pitchMidi = currentPitch.exactMidi;
    } else if (manualPitchMidi !== null) {
      pitchMidi = manualPitchMidi;
    }

    activeMidiRef.current = pitchMidi;

    const canvasHeight = canvasRef.current?.height || 400;
    const padding = 60;

    if (pitchMidi !== null) {
      const scaleMinMidi = scaleNotes.length > 0 ? scaleNotes[0].midi : 60;
      const scaleMaxMidi = scaleNotes.length > 0 ? scaleNotes[scaleNotes.length - 1].midi : 72;
      const minMidi = scaleMinMidi - 2;
      const maxMidi = Math.max(scaleMinMidi + 12, scaleMaxMidi + 2);

      const normalizedPitch = (pitchMidi - minMidi) / (maxMidi - minMidi);
      const clamped = Math.max(0, Math.min(1, normalizedPitch));
      const usableHeight = Math.max(100, canvasHeight - padding * 2);

      // Higher pitch = smaller Y (top of screen)
      targetYRef.current = canvasHeight - padding - clamped * usableHeight;
    } else {
      // Silent / No Pitch: Ball smoothly rests at bottom resting baseline
      targetYRef.current = canvasHeight - 50;
    }
  }, [currentPitch, manualPitchMidi, scaleNotes, vocalRange]);

  // Main Canvas Render Loop
  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI resize safely
    const updateSize = () => {
      if (containerRef.current && canvas) {
        const rect = containerRef.current.getBoundingClientRect();
        canvas.width = Math.max(300, rect.width);
        canvas.height = Math.max(350, rect.height);
      }
    };

    updateSize();
    const resizeObserver = new ResizeObserver(() => updateSize());
    if (containerRef.current) resizeObserver.observe(containerRef.current);

    // Speed settings based on game mode & level
    let baseSpeed = 3.0;
    if (gameMode === 'levels') {
      baseSpeed = activeLevelDef.speed;
    } else if (gameMode === 'toddler') {
      baseSpeed = 2.2;
    } else if (gameMode === 'rhythm_precision') {
      baseSpeed = 2.6;
    }

    const render = () => {
      try {
        const width = canvas.width;
        const height = canvas.height;

        // 1. Draw Background Theme
        drawBackground(ctx, width, height, theme);

        // 2. Draw Pitch Scale Lanes & Vocal Range Shading
        drawScaleLanes(ctx, width, height, scaleNotes, vocalRange, notationSystem);

        // Smooth ball Y position
        ballYRef.current += (targetYRef.current - ballYRef.current) * 0.18;
        const ballX = width * 0.25; // Pitch Ball fixed X position
        const ballY = ballYRef.current;

        // Update Active Target Note for piano/HUD
        if (gatesRef.current.length > 0) {
          const nearestGate = gatesRef.current.find((g) => g.x > ballX - 50 && !g.passed);
          const newTargetMidi = nearestGate ? nearestGate.targetMidi : null;
          if (lastTargetNoteMidiRef.current !== newTargetMidi) {
            lastTargetNoteMidiRef.current = newTargetMidi;
            if (nearestGate) {
              const match = scaleNotes.find((n) => n.midi === nearestGate.targetMidi);
              setActiveTargetNote(match || null);
            } else {
              setActiveTargetNote(null);
            }
          }
        } else if (lastTargetNoteMidiRef.current !== null) {
          lastTargetNoteMidiRef.current = null;
          setActiveTargetNote(null);
        }

        // Calculate renderBallX for physical ball bumping recoil in rhythm_precision mode or levels mode
        let renderBallX = ballX;
        if (gameMode === 'rhythm_precision' || gameMode === 'levels') {
          const blockingGate = gatesRef.current.find((g) => !g.hit && g.x <= ballX + 35);
          if (blockingGate) {
            const now = Date.now();
            renderBallX = ballX - 12 + (Math.sin(now / 80) * 14 - 6);
          }
        }

        if (gameState === 'playing') {
          // Warmup Demonstration Loop during Level Intro
          if (introRef.current.active && gameMode === 'levels' && introRef.current.notes.length > 0) {
            const intro = introRef.current;
            const elapsed = Date.now() - intro.startTime;
            const noteDuration = 950; // ms per note
            const totalNotes = intro.notes.length;
            const noteIdx = Math.floor(elapsed / noteDuration);

            const padding = 60;
            const usableHeight = Math.max(100, height - padding * 2);
            const scaleMinMidi = intro.notes[0].midi;
            const scaleMaxMidi = intro.notes[intro.notes.length - 1].midi;
            const minMidi = scaleMinMidi - 2;
            const maxMidi = Math.max(scaleMinMidi + 12, scaleMaxMidi + 2);

            if (noteIdx < totalNotes) {
              intro.currentIndex = noteIdx;
              const currentIntroNote = intro.notes[noteIdx];

              // Trigger audio tone once per note change
              if (intro.lastPlayedIndex !== noteIdx) {
                intro.lastPlayedIndex = noteIdx;
                if (!isMuted) {
                  playReferenceNote(currentIntroNote.midi, 0.75);
                }

                // Sparkles burst at demo position
                for (let p = 0; p < 14; p++) {
                  particlesRef.current.push({
                    x: ballX + (Math.random() - 0.5) * 30,
                    y: ballY + (Math.random() - 0.5) * 30,
                    vx: (Math.random() - 0.5) * 5,
                    vy: (Math.random() - 0.5) * 5,
                    color: currentIntroNote.color,
                    size: Math.random() * 6 + 3,
                    alpha: 1,
                    life: 0,
                    maxLife: 25,
                    shape: 'star',
                  });
                }
              }

              // Smoothly glide ball to this note's exact lane height
              const normPitch = (currentIntroNote.midi - minMidi) / (maxMidi - minMidi);
              targetYRef.current = height - padding - Math.max(0, Math.min(1, normPitch)) * usableHeight;

              // Glowing aura ring around ball demonstrating the pitch
              ctx.save();
              ctx.strokeStyle = currentIntroNote.color;
              ctx.lineWidth = 4;
              ctx.shadowColor = currentIntroNote.color;
              ctx.shadowBlur = 24;
              ctx.beginPath();
              ctx.arc(ballX, ballY, 34 + Math.sin(Date.now() / 100) * 5, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();

              // Draw Top Warmup Demo Banner
              drawWarmupBanner(ctx, width, height, currentIntroNote, noteIdx + 1, totalNotes, notationSystem);

            } else if (elapsed < totalNotes * noteDuration + 900) {
              if (intro.lastPlayedIndex !== 9999) {
                intro.lastPlayedIndex = 9999;
                if (!isMuted) playSoundFX('pop');
              }
              drawWarmupReadyBanner(ctx, width, height);
            } else {
              // Demo finished!
              intro.active = false;
              intro.completed = true;
              setIsIntroRunning(false);
              nextObstacleSpawnXRef.current = width + 80;
            }
          }

          // Spawning Gates
          spawnObstacles(width, height, gameMode, scaleNotes, currentSong, notationSystem);

          // Update & Render Obstacle Gates
          updateAndDrawGates(ctx, width, height, ballX, ballY, baseSpeed, renderBallX);

          // Trail Particles from Ball when actively pitch/singing
          if (activeMidiRef.current !== null && Math.random() < 0.6) {
            particlesRef.current.push({
              x: renderBallX - 10,
              y: ballY + (Math.random() * 8 - 4),
              vx: -Math.random() * 2 - 1,
              vy: Math.random() * 2 - 1,
              color: '#F59E0B',
              size: Math.random() * 5 + 3,
              alpha: 0.8,
              life: 0,
              maxLife: 25,
              shape: avatar === 'star' ? 'star' : 'circle',
            });
          }

          // Draw Particles
          drawParticles(ctx);

          // Draw Floating Point Texts
          drawFloatingTexts(ctx);

          // Draw Pitch Ball Avatar
          drawBallAvatar(ctx, renderBallX, ballY, avatar, (activeMidiRef.current !== null || introRef.current.active), theme);
        } else if (gameState === 'paused') {
          // Render existing gates and avatar statically when paused
          updateAndDrawGates(ctx, width, height, ballX, ballY, 0, renderBallX);
          drawParticles(ctx);
          drawFloatingTexts(ctx);
          drawBallAvatar(ctx, renderBallX, ballY, avatar, false, theme);
        } else {
          // Clear active game objects on idle menu/setup page
          gatesRef.current = [];
          particlesRef.current = [];
          floatingTextsRef.current = [];
        }

      } catch (err) {
        console.error('Canvas render frame caught error:', err);
      }

      // Request next frame
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, [gameState, gameMode, currentLevel, notationSystem, theme, avatar, scaleNotes, vocalRange, currentSong, tolerance]);

  // Background Drawer
  const drawBackground = (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    themeSkin: ThemeSkin
  ) => {
    if (themeSkin === 'toddler_park') {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#7DD3FC');
      bgGrad.addColorStop(1, '#E0F2FE');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#86EFAC';
      ctx.beginPath();
      ctx.ellipse(w * 0.3, h + 80, w * 0.6, 180, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(w * 0.8, h + 90, w * 0.5, 160, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (themeSkin === 'cosmic_nebula') {
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#FFFFFF88';
      for (let i = 0; i < 30; i++) {
        const sx = (i * 97) % w;
        const sy = (i * 53) % h;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3) + 1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (themeSkin === 'rainbow_kingdom') {
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, '#3B0764');
      bgGrad.addColorStop(0.5, '#1E1B4B');
      bgGrad.addColorStop(1, '#312E81');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
    } else if (themeSkin === 'cyber_neon') {
      ctx.fillStyle = '#0B0F19';
      ctx.fillRect(0, 0, w, h);
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#0F172A');
      bgGrad.addColorStop(1, '#1E1B4B');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
    }
  };

  // Draw Horizontal Note Lanes for Scale & Highlight User's Vocal Range
  const drawScaleLanes = (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    notes: NoteInfo[],
    vocal: VocalRange,
    notation: NotationSystem
  ) => {
    if (notes.length === 0) return;
    const scaleMinMidi = notes[0].midi;
    const scaleMaxMidi = notes[notes.length - 1].midi;
    const minMidi = scaleMinMidi - 2;
    const maxMidi = Math.max(scaleMinMidi + 12, scaleMaxMidi + 2);
    const padding = 60;
    const usableHeight = Math.max(100, h - padding * 2);

    // Draw user's comfortable vocal range zone as a subtle vertical bracket/highlight on left
    if (vocal.minMidi && vocal.maxMidi) {
      const normLow = (vocal.minMidi - minMidi) / (maxMidi - minMidi);
      const normHigh = (vocal.maxMidi - minMidi) / (maxMidi - minMidi);
      const vocalYLow = h - padding - Math.max(0, Math.min(1, normLow)) * usableHeight;
      const vocalYHigh = h - padding - Math.max(0, Math.min(1, normHigh)) * usableHeight;
      const rangeHeight = Math.max(20, vocalYLow - vocalYHigh);

      ctx.save();
      ctx.fillStyle = '#A855F715';
      ctx.fillRect(2, vocalYHigh, 85, rangeHeight);
      ctx.strokeStyle = '#A855F766';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(2, vocalYHigh, 85, rangeHeight);

      // Vocal Range Label
      ctx.fillStyle = '#C084FC';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🎤 YOUR RANGE', 6, vocalYHigh + 10);
      ctx.restore();
    }

    notes.forEach((note) => {
      const normalizedPitch = (note.midi - minMidi) / (maxMidi - minMidi);
      if (normalizedPitch < -0.1 || normalizedPitch > 1.1) return;

      const laneY = h - padding - normalizedPitch * usableHeight;

      // Highlight lane when player is singing this note
      const isPitchActive = activeMidiRef.current !== null && Math.abs(activeMidiRef.current - note.midi) < 0.6;

      // Glow Lane Line
      ctx.save();
      ctx.strokeStyle = isPitchActive ? '#F59E0B' : `${note.color}44`;
      ctx.lineWidth = isPitchActive ? 3.5 : 1.5;
      ctx.setLineDash(isPitchActive ? [] : [8, 8]);
      ctx.beginPath();
      ctx.moveTo(90, laneY);
      ctx.lineTo(w, laneY);
      ctx.stroke();
      ctx.restore();

      // Note Pill Badge on Left Edge
      ctx.save();
      ctx.fillStyle = isPitchActive ? '#F59E0B' : note.color;
      if (isPitchActive) {
        ctx.shadowColor = '#F59E0B';
        ctx.shadowBlur = 12;
      }
      drawRoundRect(ctx, 10, laneY - 14, 72, 28, 12);
      ctx.fill();

      // Display Label (Do-Re-Mi vs C4-D4 / A-B-C)
      const displayLabel = getNoteDisplayLabel(note, notation);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(displayLabel, 46, laneY);
      ctx.restore();
    });
  };

  // Spawn Obstacles & Gates
  const spawnObstacles = (
    w: number,
    h: number,
    mode: GameMode,
    notes: NoteInfo[],
    song: SongPreset,
    notation: NotationSystem
  ) => {
    if (notes.length === 0 || introRef.current.active) return;

    if (mode === 'song_runner') {
      // Spawn notes matching current song sequence
      if (songNoteIndexRef.current >= song.notes.length) {
        if (gatesRef.current.length === 0 && !isLevelCompletedRef.current) {
          isLevelCompletedRef.current = true;
          if (!isMuted) playSoundFX('complete');
          setGameState('levelcomplete');
          onUpdateStats(statsRef.current);
        }
        return;
      }

      if (nextObstacleSpawnXRef.current < w + 200) {
        const songNote = song.notes[songNoteIndexRef.current];
        const targetMidi = noteToMidi(song.recommendedKey, song.recommendedOctave) + songNote.noteOffset;
        const matchingNote = notes.find((n) => n.midi === targetMidi) || notes[0];

        const solfegeText = notation === 'letters' ? matchingNote.fullName : (songNote.solfege || matchingNote.solfege);
        const label = songNote.lyric ? `${songNote.lyric} (${solfegeText})` : solfegeText;

        gatesRef.current.push({
          id: `gate_${Date.now()}_${Math.random()}`,
          x: w + 100,
          targetMidi,
          targetNoteName: matchingNote.fullName,
          solfegeLabel: label,
          width: 75,
          height: 95,
          type: 'ring',
          passed: false,
          hit: false,
          starsCount: 3,
          starsCollected: [],
          color: matchingNote.color,
          holdTimeMs: 0,
          requiredHoldTimeMs: 120,
        });

        statsRef.current.totalGates += 1;
        songNoteIndexRef.current += 1;
        nextObstacleSpawnXRef.current = w + 320;
      }
    } else if (mode === 'levels') {
      // Progressive Levels Logic
      const levelDef = activeLevelDef;

      // Check if level requirement is met
      if (statsRef.current.gatesHit >= levelDef.gatesRequired) {
        if (gatesRef.current.length === 0 && !isLevelCompletedRef.current) {
          isLevelCompletedRef.current = true;
          if (!isMuted) playSoundFX('complete');
          setGameState('levelcomplete');
          onUpdateStats(statsRef.current);
          if (onLevelComplete) onLevelComplete(currentLevel);
        }
        return;
      }

      if (nextObstacleSpawnXRef.current < w + 150) {
        // Quick Succession Pairs on higher levels!
        const shouldSpawnPair = levelDef.hasQuickSuccession && Math.random() < 0.65;

        if (shouldSpawnPair) {
          // Gate 1: Note A
          const noteA = notes[Math.floor(Math.random() * notes.length)];
          // Gate 2: Note B (different from Note A for rapid pitch change)
          const otherNotes = notes.filter((n) => n.midi !== noteA.midi);
          const noteB = otherNotes.length > 0 ? otherNotes[Math.floor(Math.random() * otherNotes.length)] : noteA;

          // Push Gate 1
          gatesRef.current.push({
            id: `gate_pair1_${Date.now()}`,
            x: w + 100,
            targetMidi: noteA.midi,
            targetNoteName: noteA.fullName,
            solfegeLabel: getNoteDisplayLabel(noteA, notation),
            width: 72,
            height: 95,
            type: 'ring',
            passed: false,
            hit: false,
            starsCount: 3,
            starsCollected: [],
            color: noteA.color,
            holdTimeMs: 0,
            requiredHoldTimeMs: 100,
          });

          // Push Gate 2 in QUICK SUCCESSION (140px apart!)
          gatesRef.current.push({
            id: `gate_pair2_${Date.now()}`,
            x: w + 240,
            targetMidi: noteB.midi,
            targetNoteName: noteB.fullName,
            solfegeLabel: `⚡ ${getNoteDisplayLabel(noteB, notation)}`,
            width: 72,
            height: 95,
            type: 'ring',
            passed: false,
            hit: false,
            starsCount: 3,
            starsCollected: [],
            color: noteB.color,
            holdTimeMs: 0,
            requiredHoldTimeMs: 100,
          });

          statsRef.current.totalGates += 2;
          nextObstacleSpawnXRef.current = w + 480;
        } else {
          // Single Gate
          const randomNote = notes[Math.floor(Math.random() * notes.length)];
          gatesRef.current.push({
            id: `gate_${Date.now()}_${Math.random()}`,
            x: w + 100,
            targetMidi: randomNote.midi,
            targetNoteName: randomNote.fullName,
            solfegeLabel: getNoteDisplayLabel(randomNote, notation),
            width: 75,
            height: 100,
            type: 'ring',
            passed: false,
            hit: false,
            starsCount: 3,
            starsCollected: [],
            color: randomNote.color,
            holdTimeMs: 0,
            requiredHoldTimeMs: 110,
          });

          statsRef.current.totalGates += 1;
          nextObstacleSpawnXRef.current = w + levelDef.gateSpacing;
        }
      }
    } else {
      // Toddler Free Run / Precision Wait / Scale Runner
      if (nextObstacleSpawnXRef.current < w + 150) {
        const randomNote = notes[Math.floor(Math.random() * notes.length)];
        const gateType = mode === 'toddler' ? 'ring' : (Math.random() > 0.3 ? 'ring' : 'wall_gap');

        gatesRef.current.push({
          id: `gate_${Date.now()}_${Math.random()}`,
          x: w + 100,
          targetMidi: randomNote.midi,
          targetNoteName: randomNote.fullName,
          solfegeLabel: getNoteDisplayLabel(randomNote, notation),
          width: 75,
          height: 100,
          type: gateType,
          passed: false,
          hit: false,
          starsCount: 3,
          starsCollected: [],
          color: randomNote.color,
          holdTimeMs: 0,
          requiredHoldTimeMs: 120,
        });

        statsRef.current.totalGates += 1;
        nextObstacleSpawnXRef.current = w + (mode === 'toddler' ? 360 : 300);
      }
    }
  };

  // Update and Draw Obstacle Gates & Ring Tunnels
  const updateAndDrawGates = (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    ballX: number,
    ballY: number,
    speed: number,
    renderBallX: number = ballX
  ) => {
    const padding = 60;
    const usableHeight = Math.max(100, h - padding * 2);
    const scaleMinMidi = scaleNotes.length > 0 ? scaleNotes[0].midi : 60;
    const scaleMaxMidi = scaleNotes.length > 0 ? scaleNotes[scaleNotes.length - 1].midi : 72;
    const minMidi = scaleMinMidi - 2;
    const maxMidi = Math.max(scaleMinMidi + 12, scaleMaxMidi + 2);

    let effectiveSpeed = speed;
    if (gameMode === 'rhythm_precision' || gameMode === 'levels') {
      const blockingGate = gatesRef.current.find((g) => !g.hit && g.x <= ballX + 30);
      if (blockingGate) {
        effectiveSpeed = 0;
      }
    }

    nextObstacleSpawnXRef.current -= effectiveSpeed;
    const now = Date.now();

    for (let i = gatesRef.current.length - 1; i >= 0; i--) {
      const gate = gatesRef.current[i];

      if ((gameMode === 'rhythm_precision' || gameMode === 'levels') && !gate.hit && gate.x <= ballX + 30) {
        gate.x = ballX + 25;
      } else {
        gate.x -= effectiveSpeed;
      }

      const renderGateX = gate.x;
      let isBumping = false;
      if ((gameMode === 'rhythm_precision' || gameMode === 'levels') && !gate.hit && gate.x <= ballX + 30) {
        isBumping = true;
      }

      const normalizedPitch = (gate.targetMidi - minMidi) / (maxMidi - minMidi);
      const gateY = h - padding - Math.max(0, Math.min(1, normalizedPitch)) * usableHeight;

      // Pitch matching tolerance check
      let isPitchMatching = false;
      if (activeMidiRef.current !== null) {
        const semitoneDiff = Math.abs(activeMidiRef.current - gate.targetMidi);
        const allowedSemitones = tolerance === 'forgiving' ? 2.5 : (tolerance === 'standard' ? 1.5 : 0.8);
        if (semitoneDiff <= allowedSemitones) {
          isPitchMatching = true;
        }
      }

      // Draw Bumper Force Field & Elastic Spring Arcs if Ball is Bumping against Gate Goal
      if (isBumping && !gate.hit) {
        ctx.save();
        ctx.strokeStyle = isPitchMatching ? '#22C55E' : '#EF4444';
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(renderBallX + 15, ballY);
        ctx.quadraticCurveTo((renderBallX + renderGateX) / 2, (ballY + gateY) / 2 + Math.sin(now / 60) * 12, renderGateX - 15, gateY);
        ctx.stroke();
        ctx.restore();

        if (isPitchMatching && Math.random() < 0.4) {
          particlesRef.current.push({
            x: renderBallX + (Math.random() - 0.5) * 20,
            y: ballY + (Math.random() - 0.5) * 20,
            vx: (renderGateX - renderBallX) * 0.1,
            vy: (gateY - ballY) * 0.1,
            color: '#22C55E',
            size: Math.random() * 4 + 2,
            alpha: 1,
            life: 0,
            maxLife: 15,
            shape: 'circle',
          });
        }
      }

      // Draw Gate Ring / Tunnel Frame
      ctx.save();
      ctx.shadowColor = isPitchMatching ? '#22C55E' : gate.color;
      ctx.shadowBlur = isPitchMatching ? 25 : 12;

      if (gate.type === 'ring') {
        // Outer Glowing Portal Ring
        ctx.strokeStyle = isPitchMatching ? '#22C55E' : gate.color;
        ctx.lineWidth = isPitchMatching ? 8 : 6;
        ctx.beginPath();
        ctx.ellipse(renderGateX, gateY, gate.width / 2, gate.height / 2, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Target Solfege / ABC Label Pill at top of Ring
        ctx.fillStyle = isPitchMatching ? '#15803D' : gate.color;
        drawRoundRect(ctx, renderGateX - 35, gateY - gate.height / 2 - 18, 70, 22, 10);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(gate.solfegeLabel || gate.targetNoteName, renderGateX, gateY - gate.height / 2 - 7);

        if (isBumping && !gate.hit) {
          ctx.fillStyle = isPitchMatching ? '#22C55E' : '#F43F5E';
          ctx.font = 'bold 10px sans-serif';
          ctx.fillText(isPitchMatching ? 'HOLDING 🎤' : 'BUMP! 🎯', renderGateX, gateY + gate.height / 2 + 14);
        }

        // Draw Stars Inside Gate Ring
        for (let s = 0; s < gate.starsCount; s++) {
          if (!gate.starsCollected.includes(s)) {
            const starX = renderGateX + (s - 1) * 22;
            const starY = gateY;
            drawStarShape(ctx, starX, starY, 5, 10, 5, '#FBBF24');
          }
        }
      } else {
        ctx.fillStyle = '#1E293BEE';
        ctx.strokeStyle = isPitchMatching ? '#22C55E' : gate.color;
        ctx.lineWidth = 3;

        ctx.fillRect(renderGateX - 15, 0, 30, gateY - gate.height / 2);
        ctx.strokeRect(renderGateX - 15, 0, 30, gateY - gate.height / 2);

        ctx.fillRect(renderGateX - 15, gateY + gate.height / 2, 30, h - (gateY + gate.height / 2));
        ctx.strokeRect(renderGateX - 15, gateY + gate.height / 2, 30, h - (gateY + gate.height / 2));

        ctx.fillStyle = gate.color;
        ctx.font = 'extrabold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(gate.solfegeLabel || gate.targetNoteName, renderGateX, gateY - 5);
      }

      ctx.restore();

      // Check Collision with Ball:
      const dx = Math.abs(ballX - renderGateX);
      const dy = Math.abs(ballY - gateY);

      const tolMult = tolerance === 'forgiving' ? 1.4 : (tolerance === 'standard' ? 1.0 : 0.7);
      const hitXRange = (gameMode === 'rhythm_precision' || gameMode === 'levels') ? 50 : 35;
      const hitYRange = (gate.height / 2) * tolMult;
      const isSpatialAlign = dx < hitXRange && dy < hitYRange;

      if (gameMode === 'rhythm_precision' || gameMode === 'levels') {
        const requiredHold = gate.requiredHoldTimeMs || (gameMode === 'levels' ? 90 : 120);

        if (isSpatialAlign && activeMidiRef.current !== null && isPitchMatching) {
          gate.holdTimeMs = Math.min(requiredHold, (gate.holdTimeMs || 0) + 16.6);
        } else {
          gate.holdTimeMs = Math.max(0, (gate.holdTimeMs || 0) - 22);
        }

        const currentHold = gate.holdTimeMs || 0;
        const holdRatio = currentHold / requiredHold;

        if (currentHold > 0 && !gate.hit) {
          ctx.save();
          ctx.strokeStyle = '#22C55E';
          ctx.lineWidth = 8;
          ctx.shadowColor = '#22C55E';
          ctx.shadowBlur = 20;
          ctx.beginPath();
          ctx.arc(renderGateX, gateY, gate.width / 2 + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * holdRatio);
          ctx.stroke();

          ctx.fillStyle = '#22C55E';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${Math.round(holdRatio * 100)}% HOLD`, renderGateX, gateY + gate.height / 2 + 26);
          ctx.restore();
        }

        if (currentHold >= requiredHold && !gate.hit) {
          gate.hit = true;
          statsRef.current.gatesHit += 1;
          statsRef.current.combo += 1;
          statsRef.current.maxCombo = Math.max(statsRef.current.maxCombo, statsRef.current.combo);
          statsRef.current.score += 100 * statsRef.current.combo;

          setLiveScore(statsRef.current.score);
          setLiveCombo(statsRef.current.combo);
          setLiveGatesHit(statsRef.current.gatesHit);

          if (!isMuted) playSoundFX('gate');

          for (let p = 0; p < 20; p++) {
            particlesRef.current.push({
              x: gate.x,
              y: gateY,
              vx: (Math.random() - 0.5) * 10,
              vy: (Math.random() - 0.5) * 10,
              color: '#22C55E',
              size: Math.random() * 6 + 4,
              alpha: 1,
              life: 0,
              maxLife: 30,
              shape: 'star',
            });
          }

          floatingTextsRef.current.push({
            x: gate.x,
            y: gateY - 30,
            text: `HOLD MATCH! +${100 * statsRef.current.combo}`,
            alpha: 1,
            color: '#22C55E',
          });
        }

        if (gate.hit) {
          for (let s = 0; s < gate.starsCount; s++) {
            if (!gate.starsCollected.includes(s)) {
              gate.starsCollected.push(s);
              statsRef.current.starsCollected += 1;
              setLiveStars(statsRef.current.starsCollected);
              if (!isMuted) playSoundFX('star');
            }
          }
        }
      } else {
        if (isSpatialAlign && activeMidiRef.current !== null && isPitchMatching) {
          if (!gate.hit) {
            gate.hit = true;
            statsRef.current.gatesHit += 1;
            statsRef.current.combo += 1;
            statsRef.current.maxCombo = Math.max(statsRef.current.maxCombo, statsRef.current.combo);
            statsRef.current.score += 100 * statsRef.current.combo;

            setLiveScore(statsRef.current.score);
            setLiveCombo(statsRef.current.combo);
            setLiveGatesHit(statsRef.current.gatesHit);

            if (!isMuted) playSoundFX('gate');

            for (let p = 0; p < 15; p++) {
              particlesRef.current.push({
                x: gate.x,
                y: gateY,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                color: gate.color,
                size: Math.random() * 6 + 4,
                alpha: 1,
                life: 0,
                maxLife: 30,
                shape: 'star',
              });
            }

            floatingTextsRef.current.push({
              x: gate.x,
              y: gateY - 30,
              text: `+${100 * statsRef.current.combo}!`,
              alpha: 1,
              color: '#F59E0B',
            });
          }

          for (let s = 0; s < gate.starsCount; s++) {
            if (!gate.starsCollected.includes(s)) {
              gate.starsCollected.push(s);
              statsRef.current.starsCollected += 1;
              setLiveStars(statsRef.current.starsCollected);
              if (!isMuted) playSoundFX('star');
            }
          }
        }
      }

      // Mark Gate Passed & Handle Miss
      if (gate.x < ballX - 50 && !gate.passed) {
        gate.passed = true;
        if (!gate.hit) {
          statsRef.current.combo = 0;
          setLiveCombo(0);
          if (!isMuted) playSoundFX('miss');
        }
      }

      // Clean up offscreen gates
      if (gate.x < -100) {
        gatesRef.current.splice(i, 1);
      }
    }
  };

  // Draw Pitch Ball Character Avatar
  const drawBallAvatar = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    ballType: BallAvatar,
    isPitching: boolean,
    themeSkin: ThemeSkin
  ) => {
    ctx.save();
    ctx.shadowColor = isPitching ? '#F59E0B' : '#3B82F6';
    ctx.shadowBlur = isPitching ? 22 : 10;

    if (ballType === 'star') {
      drawStarShape(ctx, x, y, 5, 24, 12, isPitching ? '#FBBF24' : '#60A5FA');
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(x - 6, y - 3, 3, 0, Math.PI * 2);
      ctx.arc(x + 6, y - 3, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      if (isPitching) {
        ctx.arc(x, y + 4, 5, 0, Math.PI);
      } else {
        ctx.arc(x, y + 2, 4, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (ballType === 'birdie') {
      ctx.fillStyle = isPitching ? '#EC4899' : '#38BDF8';
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(x + 15, y - 4);
      ctx.lineTo(x + 28, y);
      ctx.lineTo(x + 15, y + 6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(x + 6, y - 6, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (ballType === 'kitty') {
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x - 18, y - 12);
      ctx.lineTo(x - 8, y - 28);
      ctx.lineTo(x - 2, y - 16);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x + 18, y - 12);
      ctx.lineTo(x + 8, y - 28);
      ctx.lineTo(x + 2, y - 16);
      ctx.fill();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(x - 7, y - 2, 3, 0, Math.PI * 2);
      ctx.arc(x + 7, y - 2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const ballGrad = ctx.createRadialGradient(x, y, 2, x, y, 22);
      ballGrad.addColorStop(0, '#FFFFFF');
      ballGrad.addColorStop(0.6, isPitching ? '#F59E0B' : '#3B82F6');
      ballGrad.addColorStop(1, isPitching ? '#D97706' : '#1D4ED8');

      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  // Helper Star Drawer
  const drawStarShape = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    spikes: number,
    outerRadius: number,
    innerRadius: number,
    color: string
  ) => {
    let rot = (Math.PI / 2) * 3;
    let step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      let x = cx + Math.cos(rot) * outerRadius;
      let y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  // Particles & Floating Text drawers
  const drawParticles = (ctx: CanvasRenderingContext2D) => {
    for (let i = particlesRef.current.length - 1; i >= 0; i--) {
      const p = particlesRef.current[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life += 1;
      p.alpha = 1 - p.life / p.maxLife;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      if (p.shape === 'star') {
        drawStarShape(ctx, p.x, p.y, 5, p.size, p.size / 2, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (p.life >= p.maxLife) {
        particlesRef.current.splice(i, 1);
      }
    }
  };

  const drawFloatingTexts = (ctx: CanvasRenderingContext2D) => {
    for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
      const ft = floatingTextsRef.current[i];
      ft.y -= 1.5;
      ft.alpha -= 0.025;

      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.fillStyle = ft.color;
      ctx.font = 'extrabold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();

      if (ft.alpha <= 0) {
        floatingTextsRef.current.splice(i, 1);
      }
    }
  };

  // Draw Warmup Pitch Demonstration Banner during Level Intro
  const drawWarmupBanner = (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    note: NoteInfo,
    noteNum: number,
    totalNotes: number,
    notation: NotationSystem
  ) => {
    ctx.save();
    const bannerW = Math.min(380, w - 40);
    const bannerH = 74;
    const bannerX = (w - bannerW) / 2;
    const bannerY = 16;

    // Banner Backdrop with glass glow
    ctx.fillStyle = '#0F172AF0';
    ctx.shadowColor = note.color;
    ctx.shadowBlur = 18;
    drawRoundRect(ctx, bannerX, bannerY, bannerW, bannerH, 16);
    ctx.fill();

    ctx.strokeStyle = note.color;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top header text
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🎵 LEVEL INTRO PREVIEW • NOTE ${noteNum} OF ${totalNotes}`, w / 2, bannerY + 18);

    // Big Current Note Name & Solfege
    const fullLabel = notation === 'letters' ? note.fullName : `${note.solfege} (${note.fullName})`;
    
    ctx.fillStyle = note.color;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(fullLabel, w / 2, bannerY + 44);

    // Subtitle hint
    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('Listen to pitch & watch the ball height!', w / 2, bannerY + 62);

    ctx.restore();
  };

  const drawWarmupReadyBanner = (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ) => {
    ctx.save();
    const bannerW = Math.min(320, w - 40);
    const bannerH = 64;
    const bannerX = (w - bannerW) / 2;
    const bannerY = 18;

    ctx.fillStyle = '#16A34AF0';
    ctx.shadowColor = '#22C55E';
    ctx.shadowBlur = 25;
    drawRoundRect(ctx, bannerX, bannerY, bannerW, bannerH, 16);
    ctx.fill();

    ctx.strokeStyle = '#86EFAC';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ READY... SING!', w / 2, bannerY + 32);

    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('Hit each note or bump & hold to pass!', w / 2, bannerY + 50);

    ctx.restore();
  };

  return (
    <div ref={containerRef} className="relative w-full h-[450px] sm:h-[500px] rounded-3xl overflow-hidden shadow-2xl border-2 border-slate-800">
      
      {/* 60FPS Game Canvas */}
      <canvas ref={canvasRef} className="w-full h-full block cursor-crosshair" />

      {/* Skip Warmup Demonstration Button (Level Mode) */}
      {isIntroRunning && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
          <button
            id="skip-warmup-button"
            onClick={handleSkipWarmup}
            className="bg-slate-900/90 hover:bg-slate-800 text-amber-300 hover:text-amber-200 border border-amber-400/60 font-black text-xs px-4 py-1.5 rounded-full shadow-xl flex items-center gap-1.5 transition-all transform active:scale-95 cursor-pointer backdrop-blur"
          >
            <span>Skip Warmup</span>
            <span>⏩</span>
          </button>
        </div>
      )}

      {/* Realtime Live Game HUD Overlay */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none gap-2">
        
        {/* Score & Combo */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="bg-slate-900/85 backdrop-blur border border-slate-700/80 rounded-2xl px-3 sm:px-4 py-2 text-white shadow-xl flex items-center gap-2">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Score</span>
            <span className="text-lg sm:text-xl font-black text-amber-400">{liveScore}</span>
          </div>

          {liveCombo > 1 && (
            <div className="bg-gradient-to-r from-pink-500 to-purple-600 text-white font-extrabold text-xs sm:text-sm px-3 py-1.5 rounded-2xl shadow-lg animate-bounce">
              🔥 {liveCombo}x Combo!
            </div>
          )}
        </div>

        {/* Center Level Progress Bar (When in Level Mode) */}
        {gameMode === 'levels' && (
          <div className="bg-slate-900/90 backdrop-blur border border-purple-500/50 rounded-2xl px-3.5 py-1.5 shadow-xl flex items-center gap-3">
            <div className="text-left">
              <div className="text-[11px] font-black text-purple-300 flex items-center gap-1.5">
                <span>{activeLevelDef.badge}</span>
                <span className="hidden md:inline text-slate-400">• {activeLevelDef.title}</span>
              </div>
              <div className="w-28 sm:w-36 h-2 bg-slate-800 rounded-full overflow-hidden mt-1 border border-slate-700">
                <div 
                  className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, (liveGatesHit / activeLevelDef.gatesRequired) * 100)}%` }}
                />
              </div>
            </div>
            <span className="text-xs font-extrabold text-amber-300">
              {liveGatesHit}/{activeLevelDef.gatesRequired}
            </span>
          </div>
        )}

        {/* Stars Collected & Notation System Badge */}
        <div className="flex items-center gap-2">
          <div className="bg-slate-900/85 backdrop-blur border border-slate-700/80 rounded-2xl px-3 sm:px-4 py-2 text-white shadow-xl flex items-center gap-2">
            <span className="text-amber-400 text-lg">⭐</span>
            <span className="text-base sm:text-lg font-extrabold text-white">{liveStars}</span>
          </div>

          <div className="hidden sm:flex bg-slate-900/85 backdrop-blur border border-slate-700/80 rounded-2xl px-2.5 py-2 text-[11px] font-bold text-slate-300 items-center gap-1">
            <span className="text-purple-400">🏷️</span>
            <span>{notationSystem === 'solfege' ? 'Do-Re-Mi' : 'A-B-C'}</span>
          </div>
        </div>

      </div>

    </div>
  );
};
