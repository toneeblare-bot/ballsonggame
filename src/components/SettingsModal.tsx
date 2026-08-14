import React, { useState } from 'react';
import { 
  X, 
  Music2, 
  Mic, 
  Palette, 
  Sparkles, 
  Check, 
  Sliders, 
  Volume2, 
  Award,
  ChevronRight,
  RefreshCw,
  Zap
} from 'lucide-react';
import { 
  KeyName, 
  ScaleType, 
  ThemeSkin, 
  BallAvatar, 
  PitchTolerance, 
  VocalRange, 
  DetectedPitch,
  NotationSystem 
} from '../types';
import { 
  KEYS, 
  SCALES, 
  midiToNoteInfo, 
  getAvailableOctavesForRange, 
  getVocalTypeClassification 
} from '../utils/musicData';
import { playSoundFX, playReferenceNote } from '../utils/audioEngine';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  rootKey: KeyName;
  setRootKey: (k: KeyName) => void;
  scaleType: ScaleType;
  setScaleType: (s: ScaleType) => void;
  rootOctave: number;
  setRootOctave: (o: number) => void;
  notationSystem: NotationSystem;
  setNotationSystem: (n: NotationSystem) => void;
  tolerance: PitchTolerance;
  setTolerance: (t: PitchTolerance) => void;
  theme: ThemeSkin;
  setTheme: (th: ThemeSkin) => void;
  avatar: BallAvatar;
  setAvatar: (av: BallAvatar) => void;
  vocalRange: VocalRange;
  setVocalRange: React.Dispatch<React.SetStateAction<VocalRange>>;
  currentPitch: DetectedPitch | null;
  isMicOn: boolean;
  onToggleMic: () => void;
  showPiano: boolean;
  setShowPiano: (show: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  rootKey,
  setRootKey,
  scaleType,
  setScaleType,
  rootOctave,
  setRootOctave,
  notationSystem,
  setNotationSystem,
  tolerance,
  setTolerance,
  theme,
  setTheme,
  avatar,
  setAvatar,
  vocalRange,
  setVocalRange,
  currentPitch,
  isMicOn,
  onToggleMic,
  showPiano,
  setShowPiano,
}) => {
  const [activeTab, setActiveTab] = useState<'music' | 'voice' | 'theme' | 'helpers'>('music');
  
  // Voice Range local calibration states
  const [calibStep, setCalibStep] = useState<'idle' | 'low' | 'high' | 'saved'>('idle');
  const [detectedLow, setDetectedLow] = useState<number | null>(null);
  const [detectedHigh, setDetectedHigh] = useState<number | null>(null);

  // Monitor pitch when calibrating
  React.useEffect(() => {
    if (!isOpen || !currentPitch || currentPitch.clarity < 0.5) return;

    if (calibStep === 'low') {
      if (!detectedLow || currentPitch.midi < detectedLow) {
        setDetectedLow(currentPitch.midi);
      }
    } else if (calibStep === 'high') {
      if (!detectedHigh || currentPitch.midi > detectedHigh) {
        setDetectedHigh(currentPitch.midi);
      }
    } else if (calibStep === 'idle') {
      // Live dynamic range expansion as user sings
      if (currentPitch.midi < vocalRange.minMidi) {
        setVocalRange(prev => ({ ...prev, minMidi: Math.max(36, currentPitch.midi) }));
      }
      if (currentPitch.midi > vocalRange.maxMidi) {
        setVocalRange(prev => ({ ...prev, maxMidi: Math.min(88, currentPitch.midi) }));
      }
    }
  }, [currentPitch, calibStep, isOpen, detectedLow, detectedHigh, vocalRange, setVocalRange]);

  if (!isOpen) return null;

  const availableOctaves = getAvailableOctavesForRange(vocalRange.minMidi, vocalRange.maxMidi);
  const voiceClassification = getVocalTypeClassification(vocalRange.minMidi, vocalRange.maxMidi);

  const handleSaveRange = () => {
    const low = detectedLow || vocalRange.minMidi;
    const high = Math.max(low + 12, detectedHigh || vocalRange.maxMidi);
    const avgMidi = (low + high) / 2;
    const recOctave = Math.max(2, Math.min(5, Math.floor(avgMidi / 12) - 1));

    setVocalRange({
      minMidi: low,
      maxMidi: high,
      userComfortRootOctave: recOctave,
    });
    setRootOctave(recOctave);
    playSoundFX('complete');
    setCalibStep('saved');
  };

  const THEMES: { id: ThemeSkin; name: string; desc: string; icon: string }[] = [
    { id: 'toddler_park', name: 'Sunny Park', desc: 'Bright hills & floating bubbles', icon: '🌳' },
    { id: 'rainbow_kingdom', name: 'Rainbow Kingdom', desc: 'Candy clouds & rainbow beams', icon: '🌈' },
    { id: 'musical_castle', name: 'Musical Castle', desc: 'Regal starry palace & gold towers', icon: '🏰' },
    { id: 'cosmic_nebula', name: 'Cosmic Nebula', desc: 'Glowing stars & interstellar space', icon: '🌌' },
    { id: 'cyber_neon', name: 'Cyber Neon', desc: 'Futuristic synthwave grid & lasers', icon: '⚡' },
  ];

  const AVATARS: { id: BallAvatar; name: string; desc: string; icon: string }[] = [
    { id: 'star', name: 'Happy Star', desc: 'Sparks starlight as you sing', icon: '⭐' },
    { id: 'birdie', name: 'Singing Birdie', desc: 'Cute chirping songbird', icon: '🐥' },
    { id: 'kitty', name: 'Melody Kitty', desc: 'Playful singing kitten', icon: '🐱' },
    { id: 'blob', name: 'Jelly Blob', desc: 'Cute bouncy jelly buddy', icon: '💖' },
    { id: 'comet', name: 'Cosmic Comet', desc: 'Blazing fireball trail', icon: '☄️' },
    { id: 'note', name: 'Eighth Note', desc: 'Classic musical symbol', icon: '🎵' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div 
        id="settings-modal"
        className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl text-white flex flex-col max-h-[90vh] overflow-hidden"
      >
        
        {/* Modal Header */}
        <div className="px-5 py-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight">Game Settings & Tuning</h2>
              <p className="text-xs text-slate-400">Customize keys, scales, voice sensitivity, and visual themes</p>
            </div>
          </div>

          <button
            id="close-settings-btn"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Close Settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 p-1.5 gap-1 shrink-0 overflow-x-auto">
          <button
            id="tab-music-btn"
            onClick={() => setActiveTab('music')}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition min-h-[44px] whitespace-nowrap ${
              activeTab === 'music'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Music2 className="w-4 h-4" />
            <span>Key & Notation</span>
          </button>

          <button
            id="tab-voice-btn"
            onClick={() => setActiveTab('voice')}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition min-h-[44px] whitespace-nowrap ${
              activeTab === 'voice'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>Voice & Range</span>
          </button>

          <button
            id="tab-theme-btn"
            onClick={() => setActiveTab('theme')}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition min-h-[44px] whitespace-nowrap ${
              activeTab === 'theme'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Theme & Ball</span>
          </button>

          <button
            id="tab-helpers-btn"
            onClick={() => setActiveTab('helpers')}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition min-h-[44px] whitespace-nowrap ${
              activeTab === 'helpers'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Helpers</span>
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-5">
          
          {/* TAB 1: MUSIC, NOTATION & KEY SELECTION */}
          {activeTab === 'music' && (
            <div className="space-y-5">
              
              {/* Note Display System: Do-Re-Mi vs A-B-C */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4">
                <label className="text-xs font-extrabold uppercase tracking-wider text-slate-300 block mb-2 flex items-center gap-1.5">
                  <span>Note Label Style:</span>
                  <span className="text-purple-400 font-normal">(Choose Solfege or Letter Names)</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    id="notation-solfege-btn"
                    onClick={() => {
                      setNotationSystem('solfege');
                      playSoundFX('beep');
                    }}
                    className={`p-3 rounded-2xl text-left border transition min-h-[60px] flex items-center justify-between ${
                      notationSystem === 'solfege'
                        ? 'bg-purple-950/70 border-purple-500 text-white ring-2 ring-purple-500/40 shadow-lg'
                        : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <div className="font-extrabold text-sm text-purple-300 flex items-center gap-1.5">
                        <span>🎵 Do-Re-Mi</span>
                        <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded-full font-bold">Solfege</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">Do, Re, Mi, Fa, Sol, La, Ti</p>
                    </div>
                    {notationSystem === 'solfege' && (
                      <div className="w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center text-white shrink-0">
                        <Check className="w-4 h-4" />
                      </div>
                    )}
                  </button>

                  <button
                    id="notation-letters-btn"
                    onClick={() => {
                      setNotationSystem('letters');
                      playSoundFX('beep');
                    }}
                    className={`p-3 rounded-2xl text-left border transition min-h-[60px] flex items-center justify-between ${
                      notationSystem === 'letters'
                        ? 'bg-purple-950/70 border-purple-500 text-white ring-2 ring-purple-500/40 shadow-lg'
                        : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <div className="font-extrabold text-sm text-purple-300 flex items-center gap-1.5">
                        <span>🔤 A-B-C / C-D-E</span>
                        <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded-full font-bold">Letters</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">C4, D4, E4, F4, G4, A4, B4</p>
                    </div>
                    {notationSystem === 'letters' && (
                      <div className="w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center text-white shrink-0">
                        <Check className="w-4 h-4" />
                      </div>
                    )}
                  </button>
                </div>
              </div>

              {/* Root Key Selection */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Musical Root Key:
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {KEYS.map((k) => {
                    const isSelected = rootKey === k;
                    return (
                      <button
                        key={k}
                        id={`key-btn-${k}`}
                        onClick={() => {
                          setRootKey(k);
                          playSoundFX('pop');
                        }}
                        className={`p-2.5 rounded-xl font-black text-sm border transition min-h-[44px] flex items-center justify-center ${
                          isSelected
                            ? 'bg-gradient-to-tr from-pink-500 to-purple-600 border-pink-400 text-white shadow-lg'
                            : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {k}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scale Type Selection */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Scale Type:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.values(SCALES).map((sc) => {
                    const isSelected = scaleType === sc.id;
                    return (
                      <button
                        key={sc.id}
                        id={`scale-btn-${sc.id}`}
                        onClick={() => {
                          setScaleType(sc.id);
                          playSoundFX('beep');
                        }}
                        className={`p-3 rounded-2xl text-left border transition min-h-[50px] flex items-center justify-between ${
                          isSelected
                            ? 'bg-purple-950/60 border-purple-500 text-white ring-1 ring-purple-500/50'
                            : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div>
                          <div className="font-extrabold text-xs sm:text-sm text-slate-100 flex items-center gap-1.5">
                            <span>{sc.name}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{sc.description}</p>
                        </div>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center text-white shrink-0 ml-2">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: VOICE & RANGE CALIBRATION */}
          {activeTab === 'voice' && (
            <div className="space-y-5">
              
              {/* Highlighted Available Octaves once you sing */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <span>Vocal Range & Available Game Octaves:</span>
                  </label>
                  <span className={`text-[11px] font-bold ${voiceClassification.color} bg-purple-950/60 px-2.5 py-0.5 rounded-full border border-purple-800/60 flex items-center gap-1.5`}>
                    <span>{voiceClassification.icon}</span>
                    <span>Voice: {voiceClassification.title}</span>
                  </span>
                </div>
                
                <p className="text-xs text-slate-400 mb-3">
                  Singing activates and highlights the octaves in your voice range. Click any available octave to set it for the game.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {availableOctaves.map((item) => {
                    const isSelected = rootOctave === item.octave;
                    return (
                      <button
                        key={item.octave}
                        id={`octave-card-${item.octave}`}
                        onClick={() => {
                          setRootOctave(item.octave);
                          playSoundFX('beep');
                        }}
                        className={`p-3.5 rounded-2xl text-left border transition relative overflow-hidden ${
                          isSelected
                            ? 'bg-purple-950/70 border-purple-400 ring-2 ring-purple-500/50 shadow-lg'
                            : item.isAvailable
                              ? 'bg-emerald-950/40 border-emerald-500/60 text-slate-200 hover:bg-emerald-950/60 shadow-md'
                              : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:bg-slate-800/60'
                        }`}
                      >
                        {/* Status Badge */}
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className={`text-xs font-black ${isSelected ? 'text-amber-300' : (item.isAvailable ? 'text-emerald-400' : 'text-slate-400')}`}>
                            {item.label}
                          </span>

                          {item.isAvailable ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                              <Sparkles className="w-3 h-3" />
                              <span>IN YOUR RANGE</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-500">
                              Requires Wider Pitch
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] font-semibold text-slate-300">
                          {item.desc} • <span className="text-slate-400">{item.rangeNoteNames}</span>
                        </div>

                        <div className="mt-2 flex items-center justify-between text-[11px] pt-2 border-t border-slate-800/80">
                          <span className="text-slate-400">Match Overlap: <strong className="text-slate-200">{item.overlapPercent}%</strong></span>
                          <span className={`font-bold ${isSelected ? 'text-purple-300' : 'text-slate-400'}`}>
                            {isSelected ? '✓ ACTIVE OCTAVE' : 'Click to Select'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pitch Tolerance */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Pitch Tolerance & Accuracy Level:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'forgiving' as PitchTolerance, name: 'Forgiving 🌟', desc: 'Best for Toddlers & Beginners (Wide gates)' },
                    { id: 'standard' as PitchTolerance, name: 'Standard 🎯', desc: 'Balanced pitch accuracy (±25 cents)' },
                    { id: 'precise' as PitchTolerance, name: 'Master 💎', desc: 'Exact pitch discipline (±12 cents)' },
                  ].map((tol) => {
                    const isSelected = tolerance === tol.id;
                    return (
                      <button
                        key={tol.id}
                        id={`tol-btn-${tol.id}`}
                        onClick={() => {
                          setTolerance(tol.id);
                          playSoundFX('beep');
                        }}
                        className={`p-3 rounded-2xl text-left border transition min-h-[50px] ${
                          isSelected
                            ? 'bg-indigo-950/60 border-indigo-500 text-white ring-1 ring-indigo-500/50'
                            : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="font-extrabold text-xs text-slate-100">{tol.name}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{tol.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Vocal Range Calibrator */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-200">Interactive Range Calibration Tool</h4>
                    <p className="text-[11px] text-slate-400">Sing low & high notes to measure your exact range</p>
                  </div>
                  {!isMicOn && (
                    <button
                      onClick={onToggleMic}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1 min-h-[36px]"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>Enable Mic</span>
                    </button>
                  )}
                </div>

                {calibStep === 'idle' && (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <div className="text-xs text-slate-400">
                      Current Range: <strong className="text-amber-400">{midiToNoteInfo(vocalRange.minMidi).fullName}</strong> to <strong className="text-purple-400">{midiToNoteInfo(vocalRange.maxMidi).fullName}</strong>
                    </div>
                    <button
                      onClick={() => {
                        setCalibStep('low');
                        setDetectedLow(null);
                        setDetectedHigh(null);
                        playSoundFX('beep');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs min-h-[40px] flex items-center gap-1.5 shadow"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Calibrate Now</span>
                    </button>
                  </div>
                )}

                {calibStep === 'low' && (
                  <div className="p-3 bg-slate-900 rounded-xl border border-amber-500/40 text-center space-y-2">
                    <span className="text-[10px] font-bold text-amber-400 uppercase">Step 1: Sing Lowest Note</span>
                    <div className="text-2xl font-black text-amber-300">
                      {currentPitch ? currentPitch.fullName : (detectedLow ? midiToNoteInfo(detectedLow).fullName : 'Listening...')}
                    </div>
                    <button
                      onClick={() => {
                        setCalibStep('high');
                        playSoundFX('star');
                      }}
                      className="px-4 py-2 rounded-xl bg-amber-500 font-bold text-xs text-slate-950 hover:bg-amber-400 min-h-[40px]"
                    >
                      Confirm Lowest Note →
                    </button>
                  </div>
                )}

                {calibStep === 'high' && (
                  <div className="p-3 bg-slate-900 rounded-xl border border-purple-500/40 text-center space-y-2">
                    <span className="text-[10px] font-bold text-purple-400 uppercase">Step 2: Sing Highest Note</span>
                    <div className="text-2xl font-black text-purple-300">
                      {currentPitch ? currentPitch.fullName : (detectedHigh ? midiToNoteInfo(detectedHigh).fullName : 'Listening...')}
                    </div>
                    <button
                      onClick={handleSaveRange}
                      className="px-4 py-2 rounded-xl bg-purple-600 font-bold text-xs text-white hover:bg-purple-500 min-h-[40px]"
                    >
                      Save Voice Calibration ✨
                    </button>
                  </div>
                )}

                {calibStep === 'saved' && (
                  <div className="p-2.5 bg-emerald-950/40 rounded-xl border border-emerald-500/40 text-center text-xs text-emerald-300 font-bold flex items-center justify-between">
                    <span>✨ Voice Range Calibrated & Applied!</span>
                    <button
                      onClick={() => setCalibStep('idle')}
                      className="text-xs text-slate-400 underline hover:text-white"
                    >
                      Done
                    </button>
                  </div>
                )}

              </div>

            </div>
          )}

          {/* TAB 3: THEME & AVATAR */}
          {activeTab === 'theme' && (
            <div className="space-y-5">
              
              {/* Themes */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Visual World Theme:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {THEMES.map((t) => {
                    const isSelected = theme === t.id;
                    return (
                      <button
                        key={t.id}
                        id={`theme-btn-${t.id}`}
                        onClick={() => {
                          setTheme(t.id);
                          playSoundFX('pop');
                        }}
                        className={`p-3 rounded-2xl text-left border transition min-h-[50px] flex items-center gap-3 ${
                          isSelected
                            ? 'bg-indigo-950/60 border-indigo-500 text-white ring-1 ring-indigo-500/50'
                            : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <span className="text-2xl">{t.icon}</span>
                        <div className="flex-1">
                          <div className="font-extrabold text-xs text-slate-100">{t.name}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{t.desc}</div>
                        </div>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center text-white shrink-0">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ball Avatars */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Character Ball Avatar:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {AVATARS.map((av) => {
                    const isSelected = avatar === av.id;
                    return (
                      <button
                        key={av.id}
                        id={`avatar-btn-${av.id}`}
                        onClick={() => {
                          setAvatar(av.id);
                          playSoundFX('star');
                        }}
                        className={`p-3 rounded-2xl text-center border transition min-h-[50px] ${
                          isSelected
                            ? 'bg-pink-950/60 border-pink-500 text-white ring-1 ring-pink-500/50'
                            : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="text-2xl mb-1">{av.icon}</div>
                        <div className="font-extrabold text-xs">{av.name}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{av.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* TAB 4: HELPERS */}
          {activeTab === 'helpers' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-2xl flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-100">Interactive Piano Keyboard</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Show a touch piano on screen to hear and trigger pitch notes
                  </p>
                </div>
                <button
                  id="toggle-piano-setting-btn"
                  onClick={() => setShowPiano(!showPiano)}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold transition min-h-[44px] ${
                    showPiano
                      ? 'bg-purple-600 text-white shadow-md'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {showPiano ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-400">
            Selected: <strong className="text-purple-300">{rootKey} {scaleType}</strong> (Octave {rootOctave}) • <strong className="text-amber-300">{notationSystem === 'solfege' ? 'Do-Re-Mi' : 'A-B-C'}</strong>
          </div>

          <button
            id="done-settings-btn"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl font-extrabold text-xs bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-white shadow-lg shadow-purple-600/30 transition min-h-[44px]"
          >
            Apply & Close
          </button>
        </div>

      </div>
    </div>
  );
};

