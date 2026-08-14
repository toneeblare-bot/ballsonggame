import React from 'react';
import { Mic, Volume2, Music, Sparkles } from 'lucide-react';
import { DetectedPitch, NoteInfo } from '../types';

interface PitchTunerWidgetProps {
  currentPitch: DetectedPitch | null;
  targetScaleNotes: NoteInfo[];
  activeTargetNote: NoteInfo | null;
  isMicOn: boolean;
  manualPitchMidi: number | null;
  setManualPitchMidi: (midi: number | null, durationMs?: number) => void;
  onPlayReferenceNote: (midi: number) => void;
}

export const PitchTunerWidget: React.FC<PitchTunerWidgetProps> = ({
  currentPitch,
  targetScaleNotes,
  activeTargetNote,
  isMicOn,
  manualPitchMidi,
  setManualPitchMidi,
  onPlayReferenceNote,
}) => {
  const displayNote = currentPitch ? currentPitch.fullName : (manualPitchMidi ? `Midi ${manualPitchMidi}` : '---');
  const cents = currentPitch ? currentPitch.centsOff : 0;
  const volume = currentPitch ? currentPitch.volume : 0;

  // Find nearest scale note matching current pitch
  const matchedScaleNote = targetScaleNotes.find(
    (n) => currentPitch && n.midi === currentPitch.midi
  );

  return (
    <div className="bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl p-3 shadow-xl text-white flex flex-col md:flex-row items-center justify-between gap-4">
      
      {/* Live Pitch Gauge */}
      <div className="flex items-center gap-3 min-w-[200px]">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-xl shadow-lg border-2 transition-all duration-200"
          style={{
            backgroundColor: matchedScaleNote ? `${matchedScaleNote.color}33` : '#1E293B',
            borderColor: matchedScaleNote ? matchedScaleNote.color : '#334155',
            color: matchedScaleNote ? matchedScaleNote.color : '#94A3B8',
          }}
        >
          {currentPitch ? currentPitch.noteName : '--'}
        </div>

        <div>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-lg text-slate-100 tracking-tight">
              {displayNote}
            </span>
            {matchedScaleNote?.solfege && (
              <span
                className="px-2 py-0.5 rounded-full text-xs font-bold text-white shadow-sm"
                style={{ backgroundColor: matchedScaleNote.color }}
              >
                {matchedScaleNote.solfege}
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
            <span>{currentPitch ? `${currentPitch.freq} Hz` : 'Sing or tap notes'}</span>
            {currentPitch && (
              <span className={`font-semibold ${Math.abs(cents) < 20 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {cents > 0 ? `+${cents}c` : `${cents}c`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Cents Tuner Dial Bar */}
      <div className="flex-1 max-w-xs w-full">
        <div className="flex justify-between text-[10px] text-slate-400 font-medium mb-1">
          <span>Flat -50c</span>
          <span className="text-emerald-400 font-bold">In Pitch 🎯</span>
          <span>Sharp +50c</span>
        </div>
        <div className="relative w-full h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
          {/* Target Center Zone */}
          <div className="absolute left-1/2 top-0 bottom-0 w-8 -translate-x-1/2 bg-emerald-500/20 border-x border-emerald-500/40" />
          {/* Needle Marker */}
          {currentPitch && (
            <div
              className="absolute top-0 bottom-0 w-2 bg-gradient-to-b from-amber-300 to-amber-500 rounded-full shadow-lg shadow-amber-500/50 transition-all duration-75 -translate-x-1/2"
              style={{
                left: `${Math.max(5, Math.min(95, 50 + (cents / 50) * 45))}%`,
              }}
            />
          )}
        </div>
      </div>

      {/* Volume Level Meter */}
      <div className="flex items-center gap-2 min-w-[120px]">
        <Volume2 className={`w-4 h-4 ${volume > 0.1 ? 'text-emerald-400' : 'text-slate-500'}`} />
        <div className="w-20 h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-75"
            style={{ width: `${Math.min(100, volume * 100)}%` }}
          />
        </div>
      </div>

      {/* Quick Manual Pitch Buttons / Scale Touch Pad: Dropdown on Mobile (< sm), Button Pad on Desktop (>= sm) */}
      <div className="w-full md:w-auto">
        <div className="sm:hidden flex items-center bg-slate-800/90 rounded-xl px-2 py-1 text-xs border border-slate-700 w-full min-h-[44px]">
          <span className="text-slate-400 font-bold mr-1 shrink-0">Tap Note:</span>
          <select
            onChange={(e) => {
              const midi = Number(e.target.value);
              if (midi) {
                setManualPitchMidi(midi, 800);
                onPlayReferenceNote(midi);
              }
            }}
            className="bg-transparent font-extrabold text-amber-300 focus:outline-none cursor-pointer w-full py-1"
          >
            <option value="" className="bg-slate-900 text-slate-400">-- Quick Tap Note --</option>
            {targetScaleNotes.map((note) => (
              <option key={note.fullName} value={note.midi} className="bg-slate-900 text-white">
                🎵 {note.solfege || note.name} ({note.fullName})
              </option>
            ))}
          </select>
        </div>

        <div className="hidden sm:flex items-center gap-2 overflow-x-auto max-w-full py-1 no-scrollbar touch-manipulation">
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mr-1 whitespace-nowrap">
            Quick Tap:
          </span>
          {targetScaleNotes.map((note) => {
            const isTarget = activeTargetNote?.midi === note.midi;
            return (
              <button
                key={note.fullName}
                onMouseDown={() => {
                  setManualPitchMidi(note.midi, 800);
                  onPlayReferenceNote(note.midi);
                }}
                onMouseUp={() => setManualPitchMidi(null, 0)}
                onMouseLeave={() => setManualPitchMidi(null, 0)}
                onTouchStart={(e) => {
                  e.preventDefault();
                  setManualPitchMidi(note.midi, 800);
                  onPlayReferenceNote(note.midi);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  setManualPitchMidi(null, 0);
                }}
                onClick={() => {
                  setManualPitchMidi(note.midi, 800);
                  onPlayReferenceNote(note.midi);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-extrabold transition-all border shadow-sm flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] touch-manipulation active:scale-95 ${
                  isTarget
                    ? 'ring-2 ring-amber-400 scale-105'
                    : 'hover:scale-105'
                }`}
                style={{
                  backgroundColor: note.color,
                  borderColor: `${note.color}EE`,
                  color: '#FFFFFF',
                }}
              >
                <span className="whitespace-nowrap">{note.solfege || note.name}</span>
              </button>
            );
          })}
        </div>
      </div>

    </div>
  );
};
