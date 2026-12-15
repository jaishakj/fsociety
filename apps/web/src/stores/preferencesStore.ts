import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { UserBodyMeasurements } from "@/lib/sizeChartData";

export type MotionPreference = "system" | "reduce" | "full";
export type MeasurementUnit = "cm" | "in";

export interface StyleProfile {
  categories: string[];
  sizes: string[];
  colors: string[];
  fit: "relaxed" | "regular" | "tailored" | null;
  maxBudget: number | null;
}

export interface NotificationSettings {
  restock: boolean;
  priceDrop: boolean;
  drops: boolean;
  channelEmail: boolean;
  channelWhatsapp: boolean;
}

export interface ConsentSettings {
  decided: boolean;
  functional: boolean;
  personalization: boolean;
}

export interface PreferencesState {
  motionPreference: MotionPreference;
  measurementUnit: MeasurementUnit;
  styleProfile: StyleProfile;
  measurements: UserBodyMeasurements;
  notifications: NotificationSettings;
  consent: ConsentSettings;
  recentSearches: string[];
  setMotionPreference: (pref: MotionPreference) => void;
  setMeasurementUnit: (unit: MeasurementUnit) => void;
  updateStyleProfile: (patch: Partial<StyleProfile>) => void;
  resetStyleProfile: () => void;
  updateMeasurements: (patch: Partial<UserBodyMeasurements>) => void;
  updateNotifications: (patch: Partial<NotificationSettings>) => void;
  setConsent: (consent: ConsentSettings) => void;
  addRecentSearch: (query: string) => void;
  removeRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  resetAll: () => void;
}

const DEFAULT_STYLE_PROFILE: StyleProfile = {
  categories: [],
  sizes: [],
  colors: [],
  fit: null,
  maxBudget: null,
};

// Strictly opt-in: all non-essential alerts and tracking remain OFF until chosen.
const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  restock: false,
  priceDrop: false,
  drops: false,
  channelEmail: false,
  channelWhatsapp: false,
};

const DEFAULT_CONSENT: ConsentSettings = {
  decided: false,
  functional: true,
  personalization: false,
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      motionPreference: "system",
      measurementUnit: "cm",
      styleProfile: DEFAULT_STYLE_PROFILE,
      measurements: {},
      notifications: DEFAULT_NOTIFICATIONS,
      consent: DEFAULT_CONSENT,
      recentSearches: [],

      setMotionPreference: (motionPreference) => set({ motionPreference }),
      setMeasurementUnit: (measurementUnit) => set({ measurementUnit }),
      updateStyleProfile: (patch) =>
        set((state) => ({ styleProfile: { ...state.styleProfile, ...patch } })),
      resetStyleProfile: () => set({ styleProfile: DEFAULT_STYLE_PROFILE, measurements: {} }),
      updateMeasurements: (patch) =>
        set((state) => ({ measurements: { ...state.measurements, ...patch } })),
      updateNotifications: (patch) =>
        set((state) => ({ notifications: { ...state.notifications, ...patch } })),
      setConsent: (consent) => set({ consent }),

      addRecentSearch: (raw) => {
        const query = raw.trim();
        if (query.length < 2) return;
        set((state) => ({
          recentSearches: [
            query,
            ...state.recentSearches.filter((q) => q.toLowerCase() !== query.toLowerCase()),
          ].slice(0, 6),
        }));
      },
      removeRecentSearch: (query) =>
        set((state) => ({
          recentSearches: state.recentSearches.filter((q) => q !== query),
        })),
      clearRecentSearches: () => set({ recentSearches: [] }),

      resetAll: () =>
        set({
          motionPreference: "system",
          measurementUnit: "cm",
          styleProfile: DEFAULT_STYLE_PROFILE,
          measurements: {},
          notifications: DEFAULT_NOTIFICATIONS,
          consent: DEFAULT_CONSENT,
          recentSearches: [],
        }),
    }),
    { name: "fsociety-preferences" },
  ),
);
