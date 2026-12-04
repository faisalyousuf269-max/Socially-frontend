import { create } from 'zustand';

/**
 * One sound preference for every Reel.
 *
 * Browsers block audio on autoplay, so the first visit starts muted. Once the
 * user enables sound it is remembered and reused for the next Reels and future
 * visits (localStorage), which is what people expect from an Instagram-style
 * vertical video feed.
 */
const SOUND_KEY = 'socialy.reels.sound';

function readInitialSound(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOUND_KEY) === 'on';
  } catch {
    return false;
  }
}

interface PlayerState {
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSound: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  soundEnabled: readInitialSound(),

  setSoundEnabled: (enabled) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off');
      } catch {
        // Private browsing can refuse storage; the in-memory state still works.
      }
    }
    set({ soundEnabled: enabled });
  },

  toggleSound: () => {
    get().setSoundEnabled(!get().soundEnabled);
  },
}));
