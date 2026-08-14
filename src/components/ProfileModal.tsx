import React, { useState } from 'react';
import { 
  X, 
  User, 
  Plus, 
  Trash2, 
  Edit2, 
  Check, 
  Trophy, 
  Star, 
  Sparkles, 
  Flame, 
  Music, 
  Award,
  ChevronRight,
  RotateCcw,
  CheckCircle2
} from 'lucide-react';
import { UserProfile, BallAvatar, GameMode } from '../types';
import { 
  PROFILE_COLOR_PALETTES, 
  createNewProfile, 
  updateProfileById, 
  deleteProfileById, 
  saveProfiles 
} from '../utils/profileStorage';
import { playSoundFX } from '../utils/audioEngine';
import { LEVELS_DATA } from '../utils/musicData';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: UserProfile[];
  activeProfile: UserProfile;
  onSelectProfile: (profile: UserProfile) => void;
  onUpdateProfiles: (profiles: UserProfile[], nextActive: UserProfile) => void;
}

const AVATAR_OPTIONS: { id: BallAvatar; label: string; icon: string; desc: string }[] = [
  { id: 'star', label: 'Golden Star', icon: '⭐', desc: 'Bright glowing star for confident singers' },
  { id: 'birdie', label: 'Singing Birdie', icon: '🐥', desc: 'Melodic songbird with cheerful chirps' },
  { id: 'kitty', label: 'Musical Kitty', icon: '🐱', desc: 'Playful cat with cute whiskers' },
  { id: 'blob', label: 'Happy Blob', icon: '🫧', desc: 'Soft pastel jelly with bubbly bounces' },
  { id: 'comet', label: 'Cosmic Comet', icon: '☄️', desc: 'Fast trailing star with light streaks' },
  { id: 'note', label: 'Music Note', icon: '🎵', desc: 'Eighth note for classical scale pros' },
];

const GAME_MODE_LABELS: { mode: GameMode; name: string; icon: string }[] = [
  { mode: 'levels', name: 'Levels Progression', icon: '🏆' },
  { mode: 'toddler', name: 'Toddler Fun', icon: '👶' },
  { mode: 'rhythm_precision', name: 'Precision Wait', icon: '🎯' },
  { mode: 'scale_runner', name: 'Scale Runner', icon: '🎹' },
  { mode: 'song_runner', name: 'Song Runner', icon: '🎵' },
  { mode: 'free_run', name: 'Free Run', icon: '🚀' },
];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  profiles,
  activeProfile,
  onSelectProfile,
  onUpdateProfiles,
}) => {
  const [view, setView] = useState<'list' | 'create' | 'edit'>('list');
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<BallAvatar>('star');
  const [newColor, setNewColor] = useState(PROFILE_COLOR_PALETTES[0]);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleStartCreate = () => {
    setNewName(`Player ${profiles.length + 1}`);
    setNewAvatar('star');
    setNewColor(PROFILE_COLOR_PALETTES[profiles.length % PROFILE_COLOR_PALETTES.length]);
    setView('create');
    playSoundFX('pop');
  };

  const handleStartEdit = (profile: UserProfile, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingProfileId(profile.id);
    setNewName(profile.name);
    setNewAvatar(profile.avatar);
    setNewColor(profile.color || PROFILE_COLOR_PALETTES[0]);
    setView('edit');
    playSoundFX('pop');
  };

  const handleConfirmCreate = () => {
    if (!newName.trim()) return;
    const { profile, allProfiles } = createNewProfile(newName, newAvatar, newColor);
    onUpdateProfiles(allProfiles, profile);
    playSoundFX('complete');
    setView('list');
  };

  const handleConfirmEdit = () => {
    if (!editingProfileId || !newName.trim()) return;
    const updated = updateProfileById(editingProfileId, {
      name: newName.trim(),
      avatar: newAvatar,
      color: newColor,
    });
    const currentActive = updated.find((p) => p.id === activeProfile.id) || updated[0];
    onUpdateProfiles(updated, currentActive);
    playSoundFX('pop');
    setView('list');
    setEditingProfileId(null);
  };

  const handleDelete = (profileId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (profiles.length <= 1) {
      alert('You must keep at least one profile.');
      return;
    }
    if (window.confirm('Delete this player profile and its saved high scores?')) {
      const { remaining, activeProfile: nextActive } = deleteProfileById(profileId);
      onUpdateProfiles(remaining, nextActive);
      playSoundFX('pop');
    }
  };

  const handleResetProgress = (profileId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Reset level progress and high scores for this player?')) {
      const updated = updateProfileById(profileId, {
        currentLevel: 1,
        unlockedLevels: [1],
        highScores: {
          levels: 0,
          toddler: 0,
          rhythm_precision: 0,
          scale_runner: 0,
          song_runner: 0,
          free_run: 0,
        },
        levelScores: {},
        totalStars: 0,
        totalGamesPlayed: 0,
      });
      const currentActive = updated.find((p) => p.id === activeProfile.id) || updated[0];
      onUpdateProfiles(updated, currentActive);
      playSoundFX('pop');
    }
  };

  const getAvatarIcon = (av: BallAvatar) => {
    const found = AVATAR_OPTIONS.find((a) => a.id === av);
    return found ? found.icon : '⭐';
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div 
        id="profile-modal-container"
        className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-100"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20 text-white">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                <span>Player Profiles</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30">
                  Local Device
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Switch users to remember individual settings, unlocked levels & high scores.
              </p>
            </div>
          </div>

          <button
            id="close-profile-modal-btn"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {view === 'list' && (
            <>
              {/* Active Player Spotlight Card */}
              <div 
                className="p-4 sm:p-5 rounded-2xl border relative overflow-hidden bg-slate-800/80 shadow-lg"
                style={{ borderColor: `${activeProfile.color || '#8B5CF6'}66` }}
              >
                <div 
                  className="absolute top-0 right-0 w-36 h-36 blur-3xl opacity-20 rounded-full pointer-events-none"
                  style={{ backgroundColor: activeProfile.color || '#8B5CF6' }}
                />

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div 
                      className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-xl shrink-0 border-2"
                      style={{ 
                        backgroundColor: `${activeProfile.color || '#8B5CF6'}22`,
                        borderColor: activeProfile.color || '#8B5CF6'
                      }}
                    >
                      {getAvatarIcon(activeProfile.avatar)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          Active Player
                        </span>
                        <span className="text-xs text-slate-400">
                          Playing since {new Date(activeProfile.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="text-xl font-black text-white mt-1">
                        {activeProfile.name}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-300">
                        <span className="flex items-center gap-1 text-amber-400 font-bold">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span>{activeProfile.totalStars || 0} Stars</span>
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="flex items-center gap-1 text-purple-300 font-bold">
                          <Trophy className="w-3.5 h-3.5" />
                          <span>Level {activeProfile.currentLevel || 1} Unlocked</span>
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-400">
                          {activeProfile.totalGamesPlayed || 0} runs
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={(e) => handleStartEdit(activeProfile, e)}
                      className="px-3 py-2 rounded-xl bg-slate-700/80 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition min-h-[40px]"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={(e) => handleResetProgress(activeProfile.id, e)}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-400 hover:text-rose-300 flex items-center gap-1.5 transition min-h-[40px]"
                      title="Reset progress"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>

                {/* Detailed High Scores Grid for Active Player */}
                <div className="mt-4 pt-4 border-t border-slate-700/60 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {GAME_MODE_LABELS.map(({ mode, name, icon }) => (
                    <div key={mode} className="bg-slate-900/60 rounded-xl p-2.5 border border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs text-slate-300 truncate">
                        <span>{icon}</span>
                        <span className="truncate">{name.split(' ')[0]}</span>
                      </div>
                      <span className="font-mono font-black text-xs text-amber-400">
                        {activeProfile.highScores?.[mode] || 0}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* All Saved Local Profiles */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span>Saved Local Players ({profiles.length})</span>
                  </h4>

                  <button
                    id="add-new-profile-btn"
                    onClick={handleStartCreate}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md shadow-purple-500/20 transition min-h-[38px]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Player</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {profiles.map((profile) => {
                    const isActive = profile.id === activeProfile.id;
                    return (
                      <div
                        key={profile.id}
                        onClick={() => {
                          onSelectProfile(profile);
                          playSoundFX('pop');
                        }}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                          isActive
                            ? 'bg-purple-950/40 border-purple-500/80 shadow-lg shadow-purple-950/50'
                            : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div 
                            className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0 border"
                            style={{ 
                              backgroundColor: `${profile.color || '#8B5CF6'}22`,
                              borderColor: profile.color || '#8B5CF6'
                            }}
                          >
                            {getAvatarIcon(profile.avatar)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h5 className="font-black text-sm text-white truncate">
                                {profile.name}
                              </h5>
                              {isActive && (
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                              <span className="text-amber-400 font-bold">⭐ {profile.totalStars || 0}</span>
                              <span>•</span>
                              <span>Lvl {profile.currentLevel || 1}</span>
                              <span>•</span>
                              <span>Best: {profile.highScores?.levels || 0}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={(e) => handleStartEdit(profile, e)}
                            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/60 transition"
                            title="Edit Name/Avatar"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {profiles.length > 1 && (
                            <button
                              onClick={(e) => handleDelete(profile.id, e)}
                              className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-700/60 transition"
                              title="Delete Profile"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Create or Edit Form */}
          {(view === 'create' || view === 'edit') && (
            <div className="space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <h3 className="font-black text-base text-white">
                  {view === 'create' ? '✨ Create New Player Profile' : '✏️ Edit Player Profile'}
                </h3>
                <button
                  onClick={() => setView('list')}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>

              {/* Name input */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-300 mb-1.5">
                  Player Name / Nickname
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Leo, Emma, Mom, Vocal Ace"
                  maxLength={24}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white font-bold placeholder-slate-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                />
              </div>

              {/* Avatar Selector */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-300 mb-2">
                  Choose Ball Avatar Character
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {AVATAR_OPTIONS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => {
                        setNewAvatar(av.id);
                        playSoundFX('pop');
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                        newAvatar === av.id
                          ? 'bg-purple-950/60 border-purple-500 text-white shadow-lg shadow-purple-950/40'
                          : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 text-slate-300'
                      }`}
                    >
                      <span className="text-3xl">{av.icon}</span>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-white truncate">{av.label}</div>
                        <div className="text-[10px] text-slate-400 line-clamp-1">{av.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Accent Picker */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-300 mb-2">
                  Profile Accent Color
                </label>
                <div className="flex items-center gap-3 flex-wrap">
                  {PROFILE_COLOR_PALETTES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewColor(c)}
                      className={`w-9 h-9 rounded-full transition-transform flex items-center justify-center ${
                        newColor === c ? 'scale-110 ring-4 ring-white/40 shadow-lg' : 'hover:scale-105 opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c }}
                    >
                      {newColor === c && <Check className="w-4 h-4 text-white drop-shadow" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  id="save-profile-btn"
                  type="button"
                  onClick={view === 'create' ? handleConfirmCreate : handleConfirmEdit}
                  disabled={!newName.trim()}
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25 transition disabled:opacity-50 min-h-[44px]"
                >
                  {view === 'create' ? 'Create Profile ✨' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 px-5 bg-slate-950/80 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>All profiles and vocal settings stay 100% private on your device.</span>
          </span>
          <span className="font-mono text-slate-500">v1.2</span>
        </div>
      </div>
    </div>
  );
};
