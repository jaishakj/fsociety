import { create } from "zustand";
import { persist } from "zustand/middleware";

function todayKey(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function yesterdayKey(now = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return todayKey(d);
}

interface RealityProgressState {
  readSlugs: string[];
  activeDates: string[];
  streakDays: number;
  lastActiveDate: string | null;
  recordConceptRead: (slug: string) => void;
  reset: () => void;
}

export const useRealityProgressStore = create<RealityProgressState>()(
  persist(
    (set) => ({
      readSlugs: [],
      activeDates: [],
      streakDays: 0,
      lastActiveDate: null,

      recordConceptRead: (slug) =>
        set((state) => {
          const today = todayKey();
          const readSlugs = state.readSlugs.includes(slug)
            ? state.readSlugs
            : [slug, ...state.readSlugs].slice(0, 200);
          const activeDates = state.activeDates.includes(today)
            ? state.activeDates
            : [today, ...state.activeDates].slice(0, 90);

          let streakDays = state.streakDays;
          if (state.lastActiveDate !== today) {
            streakDays =
              state.lastActiveDate === yesterdayKey() ? Math.max(1, state.streakDays + 1) : 1;
          }

          return {
            readSlugs,
            activeDates,
            streakDays,
            lastActiveDate: today,
          };
        }),

      reset: () => set({ readSlugs: [], activeDates: [], streakDays: 0, lastActiveDate: null }),
    }),
    { name: "fsociety-reality-progress" },
  ),
);
