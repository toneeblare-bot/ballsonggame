import React, { useState } from 'react';
import { 
  Play, 
  RotateCcw, 
  Award, 
  Sparkles, 
  Music2, 
  Volume2, 
  Mic, 
  MicOff, 
  CheckCircle2, 
  Pause, 
  Sliders, 
  ChevronRight, 
  Heart,
  Trophy,
  ArrowRight,
  Zap,
  User,
  Star,
  Lock
} from 'lucide-react';
import { 
  GameMode, 
  GameStats, 
  KeyName, 
  ScaleType, 
  ThemeSkin, 
  BallAvatar, 
  PitchTolerance, 
  VocalRange, 
  DetectedPitch, 
  NoteInfo,
  NotationSystem,
  UserProfile
} from '../types';
import { SONG_PRESETS, LEVELS_DATA } from '../utils/musicData';
import { playSoundFX } from '../utils/audioEngine';

interface GameOverlayProps {
  gameState: 'idle' | 'playing' | 'paused' | 'gameover' | 'levelcomplete';
  setGameState: (st: 'idle' | 'playing' | 'paused' | 'gameover' | 'levelcomplete') => void;
  gameMode: GameMode;
  setGameMode: (mode: GameMode) => void;
  currentLevel: number;
  setCurrentLevel: (lvl: number) => void;
  notationSystem: NotationSystem;
  setNotationSystem: (n: NotationSystem) => void;
  rootKey: KeyName;
  rootOctave: number;
  scaleType: ScaleType;
  scaleNotes: NoteInfo[];
  theme: ThemeSkin;
  avatar: BallAvatar;
  tolerance: PitchTolerance;
  selectedSongId: string;
  setSelectedSongId: (id: string) => void;
  stats: GameStats;
  isMicOn: boolean;
  onToggleMic: () => void;
  currentPitch: DetectedPitch | null;
  onStartGame: () => void;
  onOpenSettings: () => void;
  onPlayTestNote?: (midi: number) => void;
  activeProfile: UserProfile;
  onOpenProfiles: () => void;
}

export const GameOverlay: React.FC<GameOverlayProps> = ({
  gameState,
  setGameState,
  gameMode,
  setGameMode,
  currentLevel,
  setCurrentLevel,
  notationSystem,
  setNotationSystem,
  rootKey,
  rootOctave,
  scaleType,
  scaleNotes,
  theme,
  avatar,
  tolerance,
  selectedSongId,
  setSelectedSongId,
  stats,
  isMicOn,
  onToggleMic,
  currentPitch,
  onStartGame,
  onOpenSettings,
  onPlayTestNote,
  activeProfile,
  onOpenProfiles,
}) => {
  const [countdown, setCountdown] = useState<number | null>(null);

  const getAvatarEmoji = (av: string) => {
    switch (av) {
      case 'star': return '⭐';
      case 'birdie': return '🐥';
      case 'kitty': return '🐱';
      case 'blob': return '🫧';
      case 'comet': return '☄️';
      case 'note': return '🎵';
      default: return '⭐';
    }
  };

  const handlePressPlay = () => {
    playSoundFX('beep');
    setCountdown(3);

    let count = 3;
    const timer = setInterval(() => {
      count -= 1;
      if (count > 0) {
        playSoundFX('beep');
        setCountdown(count);
      } else {
        clearInterval(timer);
        setCountdown(null);
        onStartGame();
      }
    }, 750);
  };

  const handleNextLevel = () => {
    const nextLvl = Math.min(LEVELS_DATA.length, currentLevel + 1);
    setCurrentLevel(nextLvl);
    playSoundFX('complete');
    handlePressPlay();
  };

  // Countdown State
  if (countdown !== null) {
    return (
      <div 
        id="countdown-overlay"
        className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center animate-fadeIn"
      >
        <div className="text-center">
          <div className="text-9xl font-black text-transparent bg-clip-text bg-gradient-to-tr from-pink-400 via-amber-300 to-indigo-300 animate-bounce drop-shadow-2xl">
            {countdown}
          </div>
          <p className="text-xl font-extrabold text-white mt-4 tracking-wider uppercase">
            Get Ready to Sing! 🎤
          </p>
        </div>
      </div>
    );
  }

  // IDLE State: Clean, focused Home / Lobby screen
  if (gameState === 'idle') {
    const currentLvlDef = LEVELS_DATA.find((l) => l.level === currentLevel) || LEVELS_DATA[0];
    const unlockedList = activeProfile.unlockedLevels || [1];
    const userBestForMode = activeProfile.highScores?.[gameMode] || 0;

    const MODE_INFO: Record<GameMode, { title: string; desc: string; badge: string; color: string }> = {
      levels: {
        title: `Level ${currentLevel}: ${currentLvlDef.title}`,
        desc: currentLvlDef.description,
        badge: '🏆 Progressive Levels (3 to 5+ notes, quick note succession)',
        color: 'from-purple-600 to-pink-600',
      },
      toddler: {
        title: 'Toddler Fun Mode',
        desc: 'Sing or hum any continuous note (Do-Re-Mi) to steer your star smoothly through friendly obstacles!',
        badge: '👶 For Toddlers & Little Kids',
        color: 'from-pink-500 to-rose-500',
      },
      rhythm_precision: {
        title: 'Precision Wait Mode',
        desc: 'Sing the exact note to match the gate pitch! The pathway bounces back and forth until you hold the note.',
        badge: '🎯 Pitch Rhythm Training',
        color: 'from-emerald-500 to-teal-600',
      },
      scale_runner: {
        title: 'Scale Runner Mode',
        desc: 'Master ascending and descending musical scales. Sing each note accurately in pitch sequence!',
        badge: '🎹 Scale Ear Training',
        color: 'from-indigo-500 to-blue-600',
      },
      song_runner: {
        title: 'Song Melody Runner',
        desc: 'Sing along with classic children melodies and nursery rhymes note by note!',
        badge: '🎵 Melody Karaoke Runner',
        color: 'from-purple-500 to-pink-600',
      },
      free_run: {
        title: 'Free Run Playground',
        desc: 'Endless freestyle singing mode with dynamic obstacle clusters and starry bonus paths.',
        badge: '🚀 Freestyle Practice',
        color: 'from-cyan-500 to-blue-600',
      },
    };

    const currentModeInfo = MODE_INFO[gameMode] || MODE_INFO.levels;

    return (
      <div 
        id="lobby-overlay"
        className="absolute inset-0 z-40 bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 flex items-center justify-center overflow-y-auto"
      >
        <div className="w-full max-w-xl bg-slate-900/95 border border-slate-800 rounded-3xl shadow-2xl p-5 sm:p-6 text-white text-center flex flex-col gap-3.5 animate-fadeIn my-auto">
          
          {/* Active Player Status Bar */}
          <div 
            onClick={onOpenProfiles}
            className="flex items-center justify-between p-2.5 px-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-purple-500/60 transition cursor-pointer group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div 
                className="w-8 h-8 rounded-xl flex items-center justify-center text-lg shrink-0 border"
                style={{ 
                  backgroundColor: `${activeProfile.color || '#8B5CF6'}33`,
                  borderColor: activeProfile.color || '#8B5CF6'
                }}
              >
                {getAvatarEmoji(activeProfile.avatar)}
              </div>
              <div className="text-left min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-white truncate">{activeProfile.name}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 font-bold">Local</span>
                </div>
                <div className="text-[10px] text-slate-400 flex items-center gap-2">
                  <span className="text-amber-400 font-bold">⭐ {activeProfile.totalStars || 0} Stars</span>
                  <span>•</span>
                  <span>Best {gameMode.replace('_', ' ')}: <strong className="text-slate-200">{userBestForMode}</strong></span>
                </div>
              </div>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                playSoundFX('pop');
                onOpenProfiles();
              }}
              className="px-2.5 py-1 rounded-xl bg-slate-800 group-hover:bg-purple-600 text-slate-300 group-hover:text-white text-[11px] font-bold transition flex items-center gap-1 shrink-0"
            >
              <User className="w-3 h-3" />
              <span>Switch</span>
            </button>
          </div>

          {/* Mode Switcher Buttons */}
          <div className="flex bg-slate-950/80 p-1 rounded-2xl border border-slate-800 gap-1 overflow-x-auto">
            {(['levels', 'toddler', 'rhythm_precision', 'scale_runner', 'song_runner', 'free_run'] as GameMode[]).map((mode) => {
              const isSelected = gameMode === mode;
              const labels: Record<GameMode, string> = {
                levels: '🏆 Levels',
                toddler: '👶 Toddler',
                rhythm_precision: '🎯 Precision',
                scale_runner: '🎹 Scales',
                song_runner: '🎵 Songs',
                free_run: '🚀 Free Run',
              };
              return (
                <button
                  key={mode}
                  id={`lobby-mode-${mode}`}
                  onClick={() => {
                    setGameMode(mode);
                    playSoundFX('beep');
                  }}
                  className={`flex-1 py-2 px-2 rounded-xl font-bold text-xs transition min-h-[40px] whitespace-nowrap ${
                    isSelected
                      ? 'bg-purple-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {labels[mode]}
                </button>
              );
            })}
          </div>

          {/* Mode Header */}
          <div className="space-y-1">
            <span className={`inline-block px-3 py-0.5 rounded-full text-xs font-black bg-gradient-to-r ${currentModeInfo.color} text-white shadow`}>
              {currentModeInfo.badge}
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-100">
              {currentModeInfo.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
              {currentModeInfo.desc}
            </p>
          </div>

          {/* Levels Selector (When in levels mode) */}
          {gameMode === 'levels' && (
            <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl text-left space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Select Level:</span>
                <span className="text-[11px] font-extrabold text-amber-400">Target Gates: {currentLvlDef.gatesRequired}</span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {LEVELS_DATA.map((lvl) => {
                  const isSelected = lvl.level === currentLevel;
                  const isUnlocked = unlockedList.includes(lvl.level);
                  const levelScore = activeProfile.levelScores?.[lvl.level];

                  return (
                    <button
                      key={lvl.level}
                      id={`level-select-btn-${lvl.level}`}
                      onClick={() => {
                        setCurrentLevel(lvl.level);
                        playSoundFX('pop');
                      }}
                      className={`p-2 rounded-xl text-center border transition min-h-[48px] relative ${
                        isSelected
                          ? 'bg-purple-600 border-purple-400 text-white shadow-md ring-2 ring-purple-500/50'
                          : isUnlocked
                          ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                          : 'bg-slate-950/50 border-slate-900 text-slate-600 hover:text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-0.5 font-black text-sm">
                        <span>L{lvl.level}</span>
                        {!isUnlocked && <Lock className="w-2.5 h-2.5 text-slate-500" />}
                      </div>
                      <div className="text-[9px] text-slate-300 truncate">
                        {levelScore ? `⭐ ${levelScore.stars}` : lvl.title.split(' ')[0]}
                      </div>
                    </button>
                  );
                })}
              </div>

              {currentLvlDef.hasQuickSuccession && (
                <div className="text-[11px] text-pink-300 bg-pink-950/40 border border-pink-500/30 rounded-xl px-2.5 py-1 flex items-center gap-1.5 font-semibold">
                  <Zap className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                  <span>Includes Quick Succession Note Pairs (Hit two notes in rapid succession!)</span>
                </div>
              )}
            </div>
          )}

          {/* Song Runner Selection (If in song mode) */}
          {gameMode === 'song_runner' && (
            <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl flex items-center justify-between gap-3 text-left">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Selected Song</span>
                <select
                  value={selectedSongId}
                  onChange={(e) => setSelectedSongId(e.target.value)}
                  className="bg-transparent font-extrabold text-amber-300 text-sm focus:outline-none cursor-pointer py-1"
                >
                  {SONG_PRESETS.map((song) => (
                    <option key={song.id} value={song.id} className="bg-slate-900 text-white">
                      🎵 {song.title} ({song.category})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Notation & Live Mic Check Row */}
          <div className="bg-slate-950/60 border border-slate-800/90 rounded-2xl p-3 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-start">
              <div className="flex items-center gap-2">
                {isMicOn ? (
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center text-emerald-400 animate-pulse">
                    <Mic className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-rose-500/20 border border-rose-500 flex items-center justify-center text-rose-400">
                    <MicOff className="w-4 h-4" />
                  </div>
                )}
                <div className="text-left">
                  <div className="text-xs font-extrabold text-slate-200">
                    {isMicOn ? (currentPitch ? `Singing: ${currentPitch.fullName}` : 'Listening for your voice...') : 'Microphone is Off'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {isMicOn ? (currentPitch ? `${Math.round(currentPitch.freq)} Hz • In Pitch` : 'Sing "Aah" or "Do"') : 'Click Enable Mic to sing'}
                  </div>
                </div>
              </div>

              {!isMicOn && (
                <button
                  onClick={onToggleMic}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow min-h-[38px] transition"
                >
                  Enable Mic
                </button>
              )}
            </div>

            {/* Notation system quick toggle */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const next = notationSystem === 'solfege' ? 'letters' : 'solfege';
                  setNotationSystem(next);
                  playSoundFX('pop');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-purple-300 border border-purple-500/30 text-xs font-bold flex items-center gap-1.5 transition min-h-[36px]"
              >
                <span>🏷️ Style:</span>
                <strong className="text-white">{notationSystem === 'solfege' ? 'Do-Re-Mi' : 'A-B-C'}</strong>
              </button>
            </div>
          </div>

          {/* Primary Call to Action */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              id="start-game-btn"
              onClick={handlePressPlay}
              className="flex-1 py-3.5 px-6 rounded-2xl font-black text-sm sm:text-base bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 hover:brightness-110 text-white shadow-xl shadow-purple-500/25 flex items-center justify-center gap-2 transition transform active:scale-95 min-h-[50px] animate-pulse"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{gameMode === 'levels' ? `START LEVEL ${currentLevel}` : 'START PLAYING'}</span>
            </button>

            <button
              id="open-settings-from-lobby-btn"
              onClick={onOpenSettings}
              className="py-3 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition min-h-[50px]"
              title="Open Key, Scale, Voice Range and Theme Customizer"
            >
              <Sliders className="w-4 h-4 text-purple-400" />
              <span>Settings & Voice</span>
            </button>
          </div>

          {/* Quick Settings Tag */}
          <div className="text-[11px] text-slate-400 flex items-center justify-center gap-3">
            <span>Key: <strong className="text-amber-300">{rootKey} (Octave {rootOctave})</strong></span>
            <span>•</span>
            <span>Labels: <strong className="text-purple-300">{notationSystem === 'solfege' ? 'Do-Re-Mi' : 'A-B-C'}</strong></span>
            <span>•</span>
            <span>Tolerance: <strong className="text-emerald-300 capitalize">{tolerance}</strong></span>
          </div>

        </div>
      </div>
    );
  }

  // PAUSED State
  if (gameState === 'paused') {
    return (
      <div 
        id="paused-overlay"
        className="absolute inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4"
      >
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 max-w-sm w-full text-center text-white shadow-2xl space-y-4 animate-fadeIn">
          <div className="w-14 h-14 bg-indigo-500/20 text-indigo-400 rounded-2xl flex items-center justify-center mx-auto shadow">
            <Pause className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-2xl font-black">Game Paused</h3>
            <p className="text-xs text-slate-400 mt-1">Take a breath and sing whenever you're ready!</p>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              id="resume-btn"
              onClick={() => setGameState('playing')}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:brightness-110 font-bold text-white shadow-lg text-sm transition min-h-[46px]"
            >
              Resume Singing
            </button>
            <button
              id="pause-settings-btn"
              onClick={onOpenSettings}
              className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold text-slate-200 border border-slate-700 text-xs flex items-center justify-center gap-1.5 transition min-h-[44px]"
            >
              <Sliders className="w-4 h-4 text-purple-400" />
              <span>Change Settings</span>
            </button>
            <button
              id="exit-to-menu-btn"
              onClick={() => setGameState('idle')}
              className="w-full py-3 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white font-semibold text-xs transition min-h-[44px]"
            >
              Exit to Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // VICTORY / LEVEL COMPLETE / GAME OVER State
  if (gameState === 'levelcomplete' || gameState === 'gameover') {
    const accuracy = stats.totalGates > 0 ? Math.round((stats.gatesHit / stats.totalGates) * 100) : 100;
    const isLevelsMode = gameMode === 'levels';
    const hasNextLvl = currentLevel < LEVELS_DATA.length;
    const prevHighScore = activeProfile.highScores?.[gameMode] || 0;
    const isNewHighScore = stats.score > prevHighScore;

    return (
      <div 
        id="results-overlay"
        className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
      >
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 max-w-md w-full text-center text-white shadow-2xl animate-fadeIn space-y-4">
          
          <div className="w-16 h-16 bg-amber-500/20 border-2 border-amber-500 text-amber-400 rounded-full flex items-center justify-center mx-auto shadow-lg animate-bounce">
            <Award className="w-10 h-10" />
          </div>

          <div>
            {isNewHighScore && (
              <div className="inline-block px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-pink-500 text-slate-950 font-black text-xs uppercase tracking-wider mb-2 shadow-lg animate-pulse">
                🏆 New Personal Best!
              </div>
            )}
            <h3 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-pink-300 to-purple-300">
              {gameState === 'levelcomplete' ? `Level ${currentLevel} Complete! 🎉` : 'Vocal Run Finished! 🎵'}
            </h3>
            <p className="text-xs text-slate-400 mt-1 flex items-center justify-center gap-1.5">
              <span>Player:</span>
              <strong className="text-white font-bold">{activeProfile.name}</strong>
              <span>({getAvatarEmoji(activeProfile.avatar)})</span>
            </p>
          </div>

          {/* Stats Summary Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-slate-950 rounded-2xl p-3 border border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Final Score</span>
              <span className="text-2xl font-black text-amber-400">{stats.score}</span>
            </div>

            <div className="bg-slate-950 rounded-2xl p-3 border border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Stars Collected</span>
              <span className="text-2xl font-black text-amber-300">⭐ {stats.starsCollected}</span>
            </div>

            <div className="bg-slate-950 rounded-2xl p-3 border border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Pitch Accuracy</span>
              <span className="text-2xl font-black text-emerald-400">{accuracy}%</span>
            </div>

            <div className="bg-slate-950 rounded-2xl p-3 border border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Max Combo</span>
              <span className="text-2xl font-black text-purple-400">{stats.maxCombo}x</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            {isLevelsMode && hasNextLvl && (
              <button
                id="results-next-level-btn"
                onClick={handleNextLevel}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 font-black text-white text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition min-h-[46px]"
              >
                <span>NEXT LEVEL {currentLevel + 1}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <div className="flex gap-2 w-full">
              <button
                id="results-menu-btn"
                onClick={() => setGameState('idle')}
                className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold text-slate-300 text-xs transition min-h-[44px]"
              >
                Main Menu
              </button>
              <button
                id="results-replay-btn"
                onClick={handlePressPlay}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:brightness-110 font-bold text-white text-xs shadow-md flex items-center justify-center gap-1.5 transition min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    );
  }

  return null;
};

