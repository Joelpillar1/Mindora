import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ThemeMode, NotificationTime, UserTier, WritingStyle, RewriteLevel, Language, Folder, AuthUser, OnboardingPreferences } from "../types/dump";

interface UsageLimits {
  transformsUsedThisMonth: number;
  totalRecordings: number; // Total recordings ever (not reset monthly)
  lastResetMonth: string; // ISO month string YYYY-MM
}

interface SettingsState {
  // Existing settings
  faceIdEnabled: boolean;
  iCloudBackupEnabled: boolean;
  theme: ThemeMode;
  notificationTime: NotificationTime;
  userTier: UserTier;

  // Auth state
  isSignedIn: boolean;
  authUser: AuthUser | null;

  // New AI & Language settings
  inputLanguage: Language;
  outputLanguage: Language;
  writingStyle: WritingStyle;
  rewriteLevel: RewriteLevel;

  // Profile settings
  userName: string;
  userEmail: string;

  // Folders
  folders: Folder[];

  // Usage tracking for free tier limits
  usageLimits: UsageLimits;

  // Onboarding preferences
  onboardingPreferences: OnboardingPreferences;

  // Setters
  setFaceIdEnabled: (enabled: boolean) => void;
  setICloudBackupEnabled: (enabled: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  setNotificationTime: (time: NotificationTime) => void;
  setUserTier: (tier: UserTier) => void;
  setInputLanguage: (language: Language) => void;
  setOutputLanguage: (language: Language) => void;
  setWritingStyle: (style: WritingStyle) => void;
  setRewriteLevel: (level: RewriteLevel) => void;
  setUserName: (name: string) => void;
  setUserEmail: (email: string) => void;
  addFolder: (name: string, color: string) => string;
  deleteFolder: (id: string) => void;
  updateFolder: (id: string, updates: Partial<Folder>) => void;

  // Auth methods
  signIn: (user: AuthUser) => void;
  signOut: () => void;

  // Usage tracking methods
  incrementTransformUsage: () => boolean; // returns true if allowed, false if limit reached
  incrementDumpUsage: () => boolean; // returns true if allowed, false if limit reached
  resetDumpUsage: () => void; // Reset dump usage counter (for testing)
  canUseTransform: () => boolean;
  canUseRewrite: () => boolean; // Pro only - returns false for free users, true for pro
  canCreateDump: () => boolean;
  getTransformsRemaining: () => number;
  getDumpsRemaining: () => number;
  resetMonthlyUsageIfNeeded: () => void;

  // Onboarding preferences methods
  setOnboardingPreferences: (prefs: Partial<OnboardingPreferences>) => void;
}

// Free tier limits
const FREE_TRANSFORMS_PER_MONTH = 3;
const FREE_TOTAL_RECORDINGS = 10; // Total recordings forever (not monthly)

// Recording time limits in seconds
export const FREE_RECORDING_LIMIT_SECONDS = 120; // 2 minutes
export const PRO_RECORDING_LIMIT_SECONDS = 1200; // 20 minutes
export const MAX_AUDIO_DURATION_SECONDS = 1200; // 20 minutes - max for uploads and recordings

const getCurrentMonthString = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      // Existing defaults
      faceIdEnabled: true,
      iCloudBackupEnabled: false,
      theme: "calm",
      notificationTime: "off",
      userTier: "free",

      // Auth defaults
      isSignedIn: false,
      authUser: null,

      // New defaults
      inputLanguage: "en",
      outputLanguage: "en",
      writingStyle: "casual",
      rewriteLevel: "moderate",
      userName: "",
      userEmail: "",
      folders: [],

      // Usage limits
      usageLimits: {
        transformsUsedThisMonth: 0,
        totalRecordings: 0,
        lastResetMonth: getCurrentMonthString(),
      },

      // Onboarding preferences
      onboardingPreferences: {},

      setFaceIdEnabled: (enabled) => set({ faceIdEnabled: enabled }),
      setICloudBackupEnabled: (enabled) => set({ iCloudBackupEnabled: enabled }),
      setTheme: (theme) => set({ theme }),
      setNotificationTime: (time) => set({ notificationTime: time }),
      setUserTier: (tier) => set({ userTier: tier }),
      setInputLanguage: (language) => set({ inputLanguage: language }),
      setOutputLanguage: (language) => set({ outputLanguage: language }),
      setWritingStyle: (style) => set({ writingStyle: style }),
      setRewriteLevel: (level) => set({ rewriteLevel: level }),
      setUserName: (name) => set({ userName: name }),
      setUserEmail: (email) => set({ userEmail: email }),

      // Auth methods
      signIn: (user) => set({
        isSignedIn: true,
        authUser: user,
        userName: user.name,
        userEmail: user.email,
      }),

      signOut: () => set({
        isSignedIn: false,
        authUser: null,
      }),

      addFolder: (name, color) => {
        const id = `folder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const newFolder: Folder = {
          id,
          name,
          color,
          createdAt: Date.now(),
        };
        set((state) => ({
          folders: [...state.folders, newFolder],
        }));
        return id;
      },

      deleteFolder: (id) => {
        set((state) => ({
          folders: state.folders.filter((f) => f.id !== id),
        }));
      },

      updateFolder: (id, updates) => {
        set((state) => ({
          folders: state.folders.map((f) => (f.id === id ? { ...f, ...updates } : f)),
        }));
      },

      // Usage tracking methods
      resetMonthlyUsageIfNeeded: () => {
        const currentMonth = getCurrentMonthString();
        const { usageLimits } = get();
        if (usageLimits.lastResetMonth !== currentMonth) {
          set({
            usageLimits: {
              ...usageLimits,
              transformsUsedThisMonth: 0,
              // totalRecordings is NOT reset - it's forever
              lastResetMonth: currentMonth,
            },
          });
        }
      },

      canUseTransform: () => {
        const { userTier, usageLimits } = get();
        get().resetMonthlyUsageIfNeeded();
        if (userTier === "pro") return true;
        return usageLimits.transformsUsedThisMonth < FREE_TRANSFORMS_PER_MONTH;
      },

      // Free users cannot use rewrite at all
      canUseRewrite: () => {
        const { userTier } = get();
        return userTier === "pro";
      },

      canCreateDump: () => {
        const { userTier, usageLimits } = get();
        if (userTier === "pro") return true;
        return usageLimits.totalRecordings < FREE_TOTAL_RECORDINGS;
      },

      getTransformsRemaining: () => {
        const { userTier, usageLimits } = get();
        get().resetMonthlyUsageIfNeeded();
        if (userTier === "pro") return 999;
        return Math.max(0, FREE_TRANSFORMS_PER_MONTH - usageLimits.transformsUsedThisMonth);
      },

      getDumpsRemaining: () => {
        const { userTier, usageLimits } = get();
        if (userTier === "pro") return 999;
        return Math.max(0, FREE_TOTAL_RECORDINGS - usageLimits.totalRecordings);
      },

      incrementTransformUsage: () => {
        const { userTier } = get();
        get().resetMonthlyUsageIfNeeded();
        if (userTier === "pro") return true;

        const { usageLimits } = get();
        if (usageLimits.transformsUsedThisMonth >= FREE_TRANSFORMS_PER_MONTH) {
          return false;
        }

        set((state) => ({
          usageLimits: {
            ...state.usageLimits,
            transformsUsedThisMonth: state.usageLimits.transformsUsedThisMonth + 1,
          },
        }));
        return true;
      },

      incrementDumpUsage: () => {
        const { userTier } = get();
        if (userTier === "pro") return true;

        const { usageLimits } = get();
        if (usageLimits.totalRecordings >= FREE_TOTAL_RECORDINGS) {
          return false;
        }

        set((state) => ({
          usageLimits: {
            ...state.usageLimits,
            totalRecordings: state.usageLimits.totalRecordings + 1,
          },
        }));
        return true;
      },

      resetDumpUsage: () => {
        set((state) => ({
          usageLimits: {
            ...state.usageLimits,
            totalRecordings: 0,
          },
        }));
      },

      // Onboarding preferences methods
      setOnboardingPreferences: (prefs) => {
        set((state) => ({
          onboardingPreferences: {
            ...state.onboardingPreferences,
            ...prefs,
          },
        }));
      },
    }),
    {
      name: "braindump-settings",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
