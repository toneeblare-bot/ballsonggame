import React from 'react';
import { 
  Mic, 
  MicOff, 
  Sliders, 
  Music2, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Award,
  Play,
  Trophy,
  User,
  Star
} from 'lucide-react';
import { GameMode, KeyName, ScaleType, NotationSystem, UserProfile } from '../types';
import { playSoundFX } from '../utils/audioEngine';

interface HeaderNavProps {
  gameMode: GameMode;
  setGameMode: (mode: GameMode) => void;
  rootKey: KeyName;
  scaleType: ScaleType;
  notationSystem: NotationSystem;
  setNotationSystem: (n: NotationSystem) => void;
  isMicOn: boolean;
  onToggleMic: () => void;
  onOpenSettings: () => void;
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
  activeProfile: UserProfile;
  onOpenProfiles: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  gameMode,
  setGameMode,
  rootKey,
  scaleType,
  notationSystem,
  setNotationSystem,
  isMicOn,
  onToggleMic,
  onOpenSettings,
  isMuted,
  setIsMuted,
  activeProfile,
  onOpenProfiles,
}) => {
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

  return (
    <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 text-white p-2.5 sm:p-3 px-4 shadow-xl z-30 shrink-0">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        
        {/* Logo & Title */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-pink-500 via-purple-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/30 shrink-0">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-black text-base sm:text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-pink-400 via-purple-300 to-indigo-300">
              Pitch Challenge
            </h1>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Sing or hum notes to guide your ball through obstacles!
            </p>
          </div>
        </div>

        {/* Game Mode Selector */}
        <div className="hidden lg:flex items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs">
          <button
            id="mode-btn-levels"
            onClick={() => setGameMode('levels')}
            className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 min-h-[40px] whitespace-nowrap ${
              gameMode === 'levels'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Levels Progression</span>
          </button>

          <button
            id="mode-btn-toddler"
            onClick={() => setGameMode('toddler')}
            className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 min-h-[40px] whitespace-nowrap ${
              gameMode === 'toddler'
                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <span>👶 Toddler Fun</span>
          </button>

          <button
            id="mode-btn-precision"
            onClick={() => setGameMode('rhythm_precision')}
            className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 min-h-[40px] whitespace-nowrap ${
              gameMode === 'rhythm_precision'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <span>🎯 Precision Wait</span>
          </button>
          
          <button
            id="mode-btn-scale"
            onClick={() => setGameMode('scale_runner')}
            className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 min-h-[40px] whitespace-nowrap ${
              gameMode === 'scale_runner'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <span>🎹 Scale Runner</span>
          </button>

          <button
            id="mode-btn-song"
            onClick={() => setGameMode('song_runner')}
            className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 min-h-[40px] whitespace-nowrap ${
              gameMode === 'song_runner'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <span>🎵 Song Runner</span>
          </button>

          <button
            id="mode-btn-free"
            onClick={() => setGameMode('free_run')}
            className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 min-h-[40px] whitespace-nowrap ${
              gameMode === 'free_run'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <span>🚀 Free Run</span>
          </button>
        </div>

        {/* Action Controls on Right */}
        <div className="flex items-center gap-2">
          
          {/* Active Local Player Profile Switcher Button */}
          <button
            id="header-profile-btn"
            onClick={() => {
              playSoundFX('pop');
              onOpenProfiles();
            }}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700/90 text-slate-100 border border-slate-700/80 text-xs font-black flex items-center gap-2 transition min-h-[44px] shadow-sm group"
            title={`Active Player: ${activeProfile.name}. Click to switch user or view high scores.`}
          >
            <span 
              className="w-7 h-7 rounded-lg flex items-center justify-center text-base shrink-0 border"
              style={{ 
                backgroundColor: `${activeProfile.color || '#8B5CF6'}33`,
                borderColor: activeProfile.color || '#8B5CF6'
              }}
            >
              {getAvatarEmoji(activeProfile.avatar)}
            </span>
            <div className="text-left hidden sm:block leading-tight min-w-0">
              <div className="text-xs font-extrabold text-white truncate max-w-[90px] md:max-w-[120px]">
                {activeProfile.name}
              </div>
              <div className="text-[10px] text-amber-400 font-bold flex items-center gap-0.5">
                <Star className="w-2.5 h-2.5 fill-current" />
                <span>{activeProfile.totalStars || 0}</span>
                <span className="text-slate-500 mx-0.5">•</span>
                <span className="text-purple-300">Lvl {activeProfile.currentLevel || 1}</span>
              </div>
            </div>
          </button>

          {/* Quick Do-Re-Mi / A-B-C Toggle Button */}
          <button
            id="header-notation-toggle-btn"
            onClick={() => {
              const next = notationSystem === 'solfege' ? 'letters' : 'solfege';
              setNotationSystem(next);
              playSoundFX('pop');
            }}
            className="px-2.5 sm:px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-black flex items-center gap-1.5 transition min-h-[44px]"
            title={`Current: ${notationSystem === 'solfege' ? 'Do-Re-Mi' : 'A-B-C'}. Click to toggle notation system.`}
          >
            <span className="text-purple-400">🏷️</span>
            <span className="font-extrabold">{notationSystem === 'solfege' ? 'Do-Re-Mi' : 'A-B-C'}</span>
          </button>

          {/* Microphone Toggle Button */}
          <button
            id="header-mic-btn"
            onClick={onToggleMic}
            className={`px-3 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1.5 transition shadow-md min-h-[44px] ${
              isMicOn
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30 animate-pulse'
            }`}
            title={isMicOn ? 'Microphone is listening' : 'Click to enable microphone'}
          >
            {isMicOn ? (
              <>
                <Mic className="w-4 h-4" />
                <span className="hidden sm:inline">Mic On</span>
              </>
            ) : (
              <>
                <MicOff className="w-4 h-4" />
                <span>Enable Mic</span>
              </>
            )}
          </button>

          {/* Settings & Tuning Button */}
          <button
            id="header-settings-btn"
            onClick={onOpenSettings}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-extrabold flex items-center gap-2 transition min-h-[44px]"
            title="Open Game Settings & Music Tuning"
          >
            <Sliders className="w-4 h-4 text-purple-400" />
            <span className="hidden md:inline">Settings</span>
            <span className="hidden xl:inline text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-purple-300 border border-slate-700 font-mono">
              {rootKey} {scaleType.replace('_', ' ')}
            </span>
          </button>

          {/* Sound Toggle */}
          <button
            id="header-mute-btn"
            onClick={() => setIsMuted(!isMuted)}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

        </div>

      </div>
    </header>
  );
};

