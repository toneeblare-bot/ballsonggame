import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Mic, 
  MicOff, 
  Pause, 
  Play, 
  Sliders, 
  Music,
  Maximize2
} from 'lucide-react';
import { 
  GameMode, 
  KeyName, 
  ScaleType, 
  ThemeSkin, 
  BallAvatar, 
  PitchTolerance, 
  VocalRange, 
  GameStats, 
  NoteInfo, 
  DetectedPitch,
  NotationSystem 
} from './types';
import { getScaleNotes, LEVELS_DATA } from './utils/musicData';
import { 
  startMicrophone, 
  stopMicrophone, 
  subscribeToPitch, 
  playReferenceNote, 
  setAudioMuted,
  playSoundFX 
} from './utils/audioEngine';
import { HeaderNav } from './components/HeaderNav';
import { PitchCanvasGame } from './components/PitchCanvasGame';
import { PitchTunerWidget } from './components/PitchTunerWidget';
import { KeyboardPiano } from './components/KeyboardPiano';
import { GameOverlay } from './components/GameOverlay';
import { SettingsModal } from './components/SettingsModal';

export const App: React.FC = () => {
  // Game & Audio Core States
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'paused' | 'gameover' | 'levelcomplete'>('idle');
  const [gameMode, setGameMode] = useState<GameMode>('levels');
  const [currentLevel, setCurrentLevel] = useState<number>(1);
  const [notationSystem, setNotationSystem] = useState<NotationSystem>('solfege');
  const [isMicOn, setIsMicOn] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [currentPitch, setCurrentPitch] = useState<DetectedPitch | null>(null);
  const [manualPitchMidi, setManualPitchMidi] = useState<number | null>(null);

  // Musical Configurations
  const [rootKey, setRootKey] = useState<KeyName>('C');
  const [rootOctave, setRootOctave] = useState<number>(4);
  const [scaleType, setScaleType] = useState<ScaleType>('solfege_3note');
  const [selectedSongId, setSelectedSongId] = useState<string>('twinkle_twinkle');

  // Customization & Difficulty
  const [tolerance, setTolerance] = useState<PitchTolerance>('forgiving');
  const [theme, setTheme] = useState<ThemeSkin>('toddler_park');
  const [avatar, setAvatar] = useState<BallAvatar>('star');

  // Vocal Range Setup (Default C4 - C5 standard for kids / beginner singers)
  const [vocalRange, setVocalRange] = useState<VocalRange>({
    minMidi: 60, // C4
    maxMidi: 72, // C5
    userComfortRootOctave: 4,
  });

  // UI Modals & Widgets
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isLiveTunerHudOpen, setIsLiveTunerHudOpen] = useState<boolean>(false);
  const [showPiano, setShowPiano] = useState<boolean>(false);
  const [activeTargetNote, setActiveTargetNote] = useState<NoteInfo | null>(null);

  // Gameplay Run Statistics
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    starsCollected: 0,
    totalGates: 0,
    gatesHit: 0,
    combo: 0,
    maxCombo: 0,
    accuracyPercent: 100,
    pitchPuritySamples: [],
  });

  // Level advance handler
  const handleLevelAdvance = useCallback(() => {
    setCurrentLevel((prev) => Math.min(LEVELS_DATA.length, prev + 1));
  }, []);

  // Auto-apply mode-appropriate defaults when user intentionally switches game mode
  const prevGameModeRef = React.useRef<GameMode | null>(null);
  useEffect(() => {
    if (prevGameModeRef.current !== gameMode) {
      const isInitial = prevGameModeRef.current === null;
      prevGameModeRef.current = gameMode;

      if (!isInitial) {
        if (gameMode === 'levels') {
          setTheme('musical_castle');
          setAvatar('star');
          setTolerance('standard');
        } else if (gameMode === 'toddler') {
          setScaleType('solfege_3note');
          setTolerance('forgiving');
          setTheme('toddler_park');
          setAvatar('star');
        } else if (gameMode === 'rhythm_precision') {
          setScaleType('solfege_3note');
          setTolerance('standard');
          setTheme('rainbow_kingdom');
          setAvatar('star');
        } else if (gameMode === 'scale_runner') {
          setScaleType('major');
          setTolerance('standard');
          setTheme('musical_castle');
          setAvatar('note');
        } else if (gameMode === 'song_runner') {
          setScaleType('solfege_full');
          setTolerance('forgiving');
          setTheme('rainbow_kingdom');
          setAvatar('birdie');
        } else if (gameMode === 'free_run') {
          setScaleType('pentatonic_major');
          setTolerance('standard');
          setTheme('cosmic_nebula');
          setAvatar('comet');
        }
      }
    }
  }, [gameMode]);

  // Audio Engine Volume Sync
  useEffect(() => {
    setAudioMuted(isMuted);
  }, [isMuted]);

  // Subscribe to Live Microphone Pitch Stream
  useEffect(() => {
    const unsubscribe = subscribeToPitch((pitch) => {
      setCurrentPitch(pitch);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // Manual Note Trigger helper
  const handleTriggerManualPitch = useCallback((midi: number | null, durationMs = 600) => {
    setManualPitchMidi(midi);
    if (midi && durationMs > 0) {
      setTimeout(() => {
        setManualPitchMidi((prev) => (prev === midi ? null : prev));
      }, durationMs);
    }
  }, []);

  // Toggle Microphone
  const handleToggleMic = async () => {
    if (isMicOn) {
      stopMicrophone();
      setIsMicOn(false);
    } else {
      const ok = await startMicrophone();
      setIsMicOn(ok);
      if (!ok) {
        alert('Microphone access was denied or unavailable. You can also test and play using the touch pitch keys!');
      }
    }
  };

  const activeLevelDef = useMemo(
    () => LEVELS_DATA.find((l) => l.level === currentLevel) || LEVELS_DATA[0],
    [currentLevel]
  );

  const effectiveScaleType = gameMode === 'levels' ? activeLevelDef.scaleType : scaleType;

  const scaleNotes = useMemo(
    () => getScaleNotes(rootKey, rootOctave, effectiveScaleType),
    [rootKey, rootOctave, effectiveScaleType]
  );

  const handleSetActiveTargetNote = useCallback((note: NoteInfo | null) => {
    setActiveTargetNote((prev) => {
      if (!prev && !note) return null;
      if (prev && note && prev.midi === note.midi) return prev;
      return note;
    });
  }, []);

  return (
    <div className="h-screen max-h-screen w-screen bg-slate-950 text-slate-100 flex flex-col font-sans overflow-hidden select-none relative">
      
      {/* Top Header Navigation (Always visible in lobby / menus, hides during active run for maximum canvas focus) */}
      {gameState !== 'playing' && (
        <HeaderNav
          gameMode={gameMode}
          setGameMode={setGameMode}
          rootKey={rootKey}
          scaleType={scaleType}
          notationSystem={notationSystem}
          setNotationSystem={setNotationSystem}
          isMicOn={isMicOn}
          onToggleMic={handleToggleMic}
          onOpenSettings={() => setIsSettingsOpen(true)}
          isMuted={isMuted}
          setIsMuted={setIsMuted}
        />
      )}

      {/* Main Game Stage */}
      <main className="flex-1 w-full h-full min-h-0 relative overflow-hidden">
        
        {/* Pitch Game Canvas */}
        <PitchCanvasGame
          currentPitch={currentPitch}
          manualPitchMidi={manualPitchMidi}
          gameMode={gameMode}
          gameState={gameState}
          setGameState={setGameState}
          currentLevel={currentLevel}
          onLevelAdvance={handleLevelAdvance}
          notationSystem={notationSystem}
          rootKey={rootKey}
          rootOctave={rootOctave}
          scaleType={scaleType}
          scaleNotes={scaleNotes}
          vocalRange={vocalRange}
          tolerance={tolerance}
          theme={theme}
          avatar={avatar}
          isMuted={isMuted}
          selectedSongId={selectedSongId}
          onUpdateStats={setStats}
          setActiveTargetNote={handleSetActiveTargetNote}
        />

        {/* Live Tuner Floating HUD during active gameplay */}
        {gameState === 'playing' && isLiveTunerHudOpen && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 w-full max-w-md px-3 animate-fadeIn">
            <PitchTunerWidget
              currentPitch={currentPitch}
              targetScaleNotes={scaleNotes}
              activeTargetNote={activeTargetNote}
              isMicOn={isMicOn}
              manualPitchMidi={manualPitchMidi}
              setManualPitchMidi={handleTriggerManualPitch}
              onPlayReferenceNote={(midi) => {
                if (!isMuted) playReferenceNote(midi);
              }}
            />
          </div>
        )}

        {/* Onscreen Piano Helper (if enabled) */}
        {gameState === 'playing' && showPiano && (
          <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 w-full max-w-xl px-3 animate-fadeIn">
            <KeyboardPiano
              scaleNotes={scaleNotes}
              activeMidi={currentPitch ? currentPitch.midi : manualPitchMidi}
              onPlayNote={(midi) => {
                handleTriggerManualPitch(midi, 800);
                if (!isMuted) playReferenceNote(midi);
              }}
              onStopNote={() => handleTriggerManualPitch(null, 0)}
            />
          </div>
        )}

        {/* Minimal Floating In-Game Controls during Active Play */}
        {gameState === 'playing' && (
          <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2 bg-slate-950/80 backdrop-blur-md p-1.5 rounded-2xl border border-slate-800 shadow-2xl">
            <button
              id="ingame-mic-btn"
              onClick={handleToggleMic}
              className={`p-2.5 rounded-xl text-xs font-bold transition min-h-[44px] min-w-[44px] flex items-center justify-center ${
                isMicOn ? 'bg-emerald-500 text-slate-950 shadow' : 'bg-rose-600 text-white'
              }`}
              title={isMicOn ? 'Mic Active' : 'Enable Mic'}
            >
              {isMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>

            <button
              id="ingame-tuner-btn"
              onClick={() => setIsLiveTunerHudOpen(!isLiveTunerHudOpen)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 min-h-[44px] ${
                isLiveTunerHudOpen ? 'bg-purple-600 text-white' : 'bg-slate-900 hover:bg-slate-800 text-slate-300'
              }`}
              title="Toggle Live Pitch Tuner HUD"
            >
              <Music className="w-4 h-4" />
              <span className="hidden sm:inline">Tuner</span>
            </button>

            <button
              id="ingame-sound-btn"
              onClick={() => setIsMuted(!isMuted)}
              className="p-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-300 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>

            <button
              id="ingame-settings-btn"
              onClick={() => {
                setGameState('paused');
                setIsSettingsOpen(true);
              }}
              className="p-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-300 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Settings"
            >
              <Sliders className="w-4 h-4 text-purple-400" />
            </button>

            <button
              id="ingame-pause-btn"
              onClick={() => setGameState('paused')}
              className="px-3.5 py-2 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg transition flex items-center gap-1.5 min-h-[44px]"
            >
              <Pause className="w-4 h-4 fill-current" />
              <span>Pause</span>
            </button>
          </div>
        )}

        {/* Clean Full Screen Game Overlay (Lobby / Countdown / Paused / Results) */}
        <GameOverlay
          gameState={gameState}
          setGameState={setGameState}
          gameMode={gameMode}
          setGameMode={setGameMode}
          currentLevel={currentLevel}
          setCurrentLevel={setCurrentLevel}
          notationSystem={notationSystem}
          setNotationSystem={setNotationSystem}
          rootKey={rootKey}
          rootOctave={rootOctave}
          scaleType={scaleType}
          scaleNotes={scaleNotes}
          theme={theme}
          avatar={avatar}
          tolerance={tolerance}
          selectedSongId={selectedSongId}
          setSelectedSongId={setSelectedSongId}
          stats={stats}
          isMicOn={isMicOn}
          onToggleMic={handleToggleMic}
          currentPitch={currentPitch}
          onStartGame={() => setGameState('playing')}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onPlayTestNote={(midi) => {
            handleTriggerManualPitch(midi, 700);
            if (!isMuted) playReferenceNote(midi);
          }}
        />

      </main>

      {/* Comprehensive Game Settings & Customization Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        rootKey={rootKey}
        setRootKey={setRootKey}
        scaleType={scaleType}
        setScaleType={setScaleType}
        rootOctave={rootOctave}
        setRootOctave={setRootOctave}
        notationSystem={notationSystem}
        setNotationSystem={setNotationSystem}
        tolerance={tolerance}
        setTolerance={setTolerance}
        theme={theme}
        setTheme={setTheme}
        avatar={avatar}
        setAvatar={setAvatar}
        vocalRange={vocalRange}
        setVocalRange={setVocalRange}
        currentPitch={currentPitch}
        isMicOn={isMicOn}
        onToggleMic={handleToggleMic}
        showPiano={showPiano}
        setShowPiano={setShowPiano}
      />

    </div>
  );
};

export default App;

