import { create } from 'zustand';

import { getServices, notifyDataMutated } from '@/services/container';
import { DEFAULT_APP_SETTINGS, type AppSettings } from '@/types/learning';

interface SettingsState {
  settings: AppSettings;
  isLoaded: boolean;
  isSaving: boolean;
  error: string | null;
  loadSettings: () => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  reset: () => void;
}

const initialState = {
  settings: { ...DEFAULT_APP_SETTINGS },
  isLoaded: false,
  isSaving: false,
  error: null as string | null,
};

export const useSettingsStore = create<SettingsState>((set) => ({
  ...initialState,

  loadSettings: async () => {
    set({ error: null });
    try {
      const { settingsRepo } = await getServices();
      const settings = await settingsRepo.getSettings();
      set({ settings, isLoaded: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load settings.';
      set({ error: message });
    }
  },

  updateSettings: async (partial) => {
    set({ isSaving: true, error: null });
    try {
      const { settingsRepo } = await getServices();
      const settings = await settingsRepo.updateSettings(partial);
      set({ settings, isLoaded: true, isSaving: false });
      await notifyDataMutated();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save settings.';
      set({ isSaving: false, error: message });
    }
  },

  reset: () => set({ ...initialState, settings: { ...DEFAULT_APP_SETTINGS } }),
}));
