import React from 'react';
import { Volume2, Music2 } from 'lucide-react';
import { NoteInfo } from '../types';

interface KeyboardPianoProps {
  scaleNotes: NoteInfo[];
  activeMidi: number | null;
  onPlayNote: (midi: number) => void;
  onStopNote?: () => void;
}

export const KeyboardPiano: React.FC<KeyboardPianoProps> = ({
  scaleNotes,
  activeMidi,
  onPlayNote,
  onStopNote,
}) => {
  return (
    <div className="bg-slate-900/95 border border-purple-500/30 rounded-2xl p-3 shadow-2xl backdrop-blur max-w-4xl mx-auto my-2">
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="flex items-center gap-2">
          <Music2 className="w-4 h-4 text-purple-400" />
          <span className="text-xs font-bold text-slate-200">
            Interactive Vocal Guide Piano
          </span>
          <span className="text-[10px] text-slate-400 hidden sm:inline">
            Tap or hold keys to hear the reference pitch!
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 gap-1.5 sm:gap-2">
        {scaleNotes.map((note) => {
          const isActive = activeMidi === note.midi;
          return (
            <button
              key={note.fullName}
              onMouseDown={() => onPlayNote(note.midi)}
              onMouseUp={() => onStopNote && onStopNote()}
              onMouseLeave={() => onStopNote && onStopNote()}
              onTouchStart={(e) => {
                e.preventDefault();
                onPlayNote(note.midi);
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                if (onStopNote) onStopNote();
              }}
              onClick={() => onPlayNote(note.midi)}
              className={`group relative h-20 sm:h-24 rounded-2xl p-2 flex flex-col justify-between items-center transition-all duration-150 border-2 shadow-md ${
                isActive
                  ? 'scale-95 shadow-inner ring-4 ring-white'
                  : 'hover:-translate-y-1 hover:shadow-xl'
              }`}
              style={{
                backgroundColor: note.color,
                borderColor: '#FFFFFF33',
              }}
            >
              {/* Solfege Badge */}
              <span className="text-xs font-extrabold text-white bg-black/20 px-2 py-0.5 rounded-full backdrop-blur-sm">
                {note.solfege || note.name}
              </span>

              {/* Note Name & Octave */}
              <div className="text-center">
                <span className="block text-sm font-black text-white drop-shadow-md">
                  {note.fullName}
                </span>
                <span className="text-[10px] text-white/80 font-medium">
                  {Math.round(note.freq)} Hz
                </span>
              </div>

              {/* Active Ripple Glow */}
              {isActive && (
                <div className="absolute inset-0 bg-white/30 rounded-2xl animate-ping pointer-events-none" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
