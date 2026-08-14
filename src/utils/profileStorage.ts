import { UserProfile, UserProfileSettings, GameMode, BallAvatar } from '../types';

const STORAGE_PROFILES_KEY = 'pitch_challenge_local_profiles_v1';
const STORAGE_ACTIVE_ID_KEY = 'pitch_challenge_active_profile_id_v1';

export const DEFAULT_USER_SETTINGS: UserProfileSettings = {
  notationSystem: 'solfege',
  rootKey: 'C',
  rootOctave: 4,
  scaleType: 'solfege_3note',
  selectedSongId: 'twinkle_twinkle',
  tolerance: 'standard',
  theme: 'musical_castle',
  avatar: 'star',
  vocalRange: {
    minMidi: 60, // C4
    maxMidi: 72, // C5
    userComfortRootOctave: 4,
  },
  isMuted: false,
  showPiano: false,
};

export const PROFILE_COLOR_PALETTES = [
  '#EC4899', // Pink
  '#8B5CF6', // Purple
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#06B6D4', // Cyan
  '#EF4444', // Red
  '#6366F1', // Indigo
];

export const createDefaultProfile = (name = 'Singer 1', avatar: BallAvatar = 'star', color = '#8B5CF6'): UserProfile => {
  const id = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  return {
    id,
    name,
    avatar,
    color,
    createdAt: Date.now(),
    lastActive: Date.now(),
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
    settings: { ...DEFAULT_USER_SETTINGS, avatar },
  };
};

export const loadProfiles = (): UserProfile[] => {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILES_KEY);
    if (!raw) {
      const initial = createDefaultProfile('Player 1', 'star', '#8B5CF6');
      saveProfiles([initial]);
      setActiveProfileId(initial.id);
      return [initial];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initial = createDefaultProfile('Player 1', 'star', '#8B5CF6');
      saveProfiles([initial]);
      setActiveProfileId(initial.id);
      return [initial];
    }
    return parsed;
  } catch (err) {
    console.error('Failed to load profiles from localStorage:', err);
    const initial = createDefaultProfile('Player 1', 'star', '#8B5CF6');
    return [initial];
  }
};

export const saveProfiles = (profiles: UserProfile[]): void => {
  try {
    localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profiles));
  } catch (err) {
    console.error('Failed to save profiles to localStorage:', err);
  }
};

export const getActiveProfileId = (): string => {
  try {
    const stored = localStorage.getItem(STORAGE_ACTIVE_ID_KEY);
    if (stored) return stored;
  } catch (err) {
    console.error('Failed to get active profile ID:', err);
  }
  const profiles = loadProfiles();
  const firstId = profiles[0]?.id || 'default';
  setActiveProfileId(firstId);
  return firstId;
};

export const setActiveProfileId = (id: string): void => {
  try {
    localStorage.setItem(STORAGE_ACTIVE_ID_KEY, id);
  } catch (err) {
    console.error('Failed to set active profile ID:', err);
  }
};

export const getActiveProfile = (): UserProfile => {
  const profiles = loadProfiles();
  const activeId = getActiveProfileId();
  const found = profiles.find((p) => p.id === activeId);
  if (found) return found;
  if (profiles.length > 0) {
    setActiveProfileId(profiles[0].id);
    return profiles[0];
  }
  const fallback = createDefaultProfile('Player 1', 'star', '#8B5CF6');
  saveProfiles([fallback]);
  setActiveProfileId(fallback.id);
  return fallback;
};

export const createNewProfile = (name: string, avatar: BallAvatar, color?: string): { profile: UserProfile; allProfiles: UserProfile[] } => {
  const profiles = loadProfiles();
  const chosenColor = color || PROFILE_COLOR_PALETTES[profiles.length % PROFILE_COLOR_PALETTES.length];
  const newProfile = createDefaultProfile(name.trim() || `Player ${profiles.length + 1}`, avatar, chosenColor);
  const updatedList = [...profiles, newProfile];
  saveProfiles(updatedList);
  setActiveProfileId(newProfile.id);
  return { profile: newProfile, allProfiles: updatedList };
};

export const updateActiveProfile = (updates: Partial<UserProfile>): UserProfile => {
  const profiles = loadProfiles();
  const activeId = getActiveProfileId();
  let updatedActive: UserProfile | null = null;

  const nextList = profiles.map((p) => {
    if (p.id === activeId) {
      updatedActive = {
        ...p,
        ...updates,
        settings: updates.settings ? { ...p.settings, ...updates.settings } : p.settings,
        lastActive: Date.now(),
      };
      return updatedActive;
    }
    return p;
  });

  if (!updatedActive) {
    updatedActive = createDefaultProfile('Player 1');
    nextList.push(updatedActive);
  }

  saveProfiles(nextList);
  return updatedActive;
};

export const updateProfileById = (id: string, updates: Partial<UserProfile>): UserProfile[] => {
  const profiles = loadProfiles();
  const nextList = profiles.map((p) => {
    if (p.id === id) {
      return {
        ...p,
        ...updates,
        settings: updates.settings ? { ...p.settings, ...updates.settings } : p.settings,
        lastActive: Date.now(),
      };
    }
    return p;
  });
  saveProfiles(nextList);
  return nextList;
};

export const deleteProfileById = (id: string): { remaining: UserProfile[]; activeProfile: UserProfile } => {
  const profiles = loadProfiles();
  let remaining = profiles.filter((p) => p.id !== id);
  if (remaining.length === 0) {
    const fresh = createDefaultProfile('Player 1');
    remaining = [fresh];
  }
  saveProfiles(remaining);

  const currentActiveId = getActiveProfileId();
  let nextActive = remaining.find((p) => p.id === currentActiveId);
  if (!nextActive) {
    nextActive = remaining[0];
    setActiveProfileId(nextActive.id);
  }
  return { remaining, activeProfile: nextActive };
};

export const recordGameScore = (
  profileId: string,
  mode: GameMode,
  score: number,
  stars: number,
  accuracy: number,
  levelNum?: number
): {
  isNewHighScore: boolean;
  isNewLevelBest: boolean;
  unlockedNewLevel: boolean;
  nextLevelNumber?: number;
  profile: UserProfile;
} => {
  const profiles = loadProfiles();
  let isNewHighScore = false;
  let isNewLevelBest = false;
  let unlockedNewLevel = false;
  let nextLevelNumber: number | undefined;
  let updatedProfile: UserProfile | null = null;

  const nextList = profiles.map((p) => {
    if (p.id === profileId) {
      const prevModeHigh = p.highScores?.[mode] || 0;
      if (score > prevModeHigh) {
        isNewHighScore = true;
      }
      const newHighScores = {
        ...p.highScores,
        [mode]: Math.max(prevModeHigh, score),
      };

      const updatedLevelScores = { ...(p.levelScores || {}) };
      let newCurrentLevel = p.currentLevel || 1;
      let newUnlocked = [...(p.unlockedLevels || [1])];

      if (mode === 'levels' && levelNum !== undefined) {
        const prevLevelScore = updatedLevelScores[levelNum]?.score || 0;
        if (score > prevLevelScore) {
          isNewLevelBest = true;
        }
        updatedLevelScores[levelNum] = {
          score: Math.max(prevLevelScore, score),
          stars: Math.max(updatedLevelScores[levelNum]?.stars || 0, stars),
          accuracy: Math.max(updatedLevelScores[levelNum]?.accuracy || 0, accuracy),
          completedAt: Date.now(),
        };

        // Unlock next level if score > 0 / completed
        const candidateNext = levelNum + 1;
        if (!newUnlocked.includes(candidateNext) && candidateNext <= 6) {
          newUnlocked.push(candidateNext);
          unlockedNewLevel = true;
          nextLevelNumber = candidateNext;
        }
        if (candidateNext <= 6) {
          newCurrentLevel = Math.max(newCurrentLevel, candidateNext);
        }
      }

      updatedProfile = {
        ...p,
        highScores: newHighScores,
        levelScores: updatedLevelScores,
        totalStars: (p.totalStars || 0) + stars,
        totalGamesPlayed: (p.totalGamesPlayed || 0) + 1,
        currentLevel: newCurrentLevel,
        unlockedLevels: newUnlocked,
        lastActive: Date.now(),
      };
      return updatedProfile;
    }
    return p;
  });

  saveProfiles(nextList);
  return {
    isNewHighScore,
    isNewLevelBest,
    unlockedNewLevel,
    nextLevelNumber,
    profile: updatedProfile || profiles[0],
  };
};
