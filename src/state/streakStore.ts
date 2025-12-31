import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Milestone definitions
export const MILESTONES = [
  { days: 3, title: "Getting Started", message: "3 days of clarity!", emoji: "🌱" },
  { days: 7, title: "One Week Strong", message: "A full week of brain dumps!", emoji: "🔥" },
  { days: 14, title: "Two Week Warrior", message: "14 days of mental clarity!", emoji: "⚡" },
  { days: 30, title: "Monthly Master", message: "30 days! You're unstoppable!", emoji: "🏆" },
  { days: 60, title: "60 Day Champion", message: "Two months of consistency!", emoji: "💎" },
  { days: 90, title: "Quarter Year Hero", message: "90 days of dedication!", emoji: "👑" },
  { days: 180, title: "Half Year Legend", message: "6 months of brain dumping!", emoji: "🌟" },
  { days: 365, title: "Year of Clarity", message: "365 days! Legendary status!", emoji: "🎯" },
];

// Daily prompts by category
export const DAILY_PROMPTS = {
  morning: [
    "What's the first thing on your mind this morning?",
    "What do you want to accomplish today?",
    "How are you feeling as you start your day?",
    "What's one thing you're grateful for right now?",
    "What's been keeping you up at night?",
    "What would make today a great day?",
    "What's your energy level this morning?",
    "Is there anything worrying you about today?",
  ],
  evening: [
    "What was the highlight of your day?",
    "What challenged you today?",
    "What did you learn today?",
    "How are you feeling right now?",
    "What's still on your mind from today?",
    "What are you proud of accomplishing?",
    "Is there anything you wish you'd done differently?",
    "What are you looking forward to tomorrow?",
  ],
  reflection: [
    "What's been occupying your thoughts lately?",
    "Is there a decision you've been putting off?",
    "What emotions have been strongest this week?",
    "Who or what has been on your mind?",
    "What do you need to let go of?",
    "What's something you've been avoiding?",
    "What would your ideal day look like?",
    "What's one small thing that could improve your life?",
  ],
  creativity: [
    "If you could do anything tomorrow, what would it be?",
    "What's an idea you've been sitting on?",
    "What problem would you love to solve?",
    "What would you create if you had no limits?",
    "What excites you about the future?",
    "What's a crazy idea worth exploring?",
    "What skill would you love to master?",
    "What's your dream project?",
  ],
  anxiety: [
    "What's making you feel anxious right now?",
    "What would help you feel calmer?",
    "What's the worst that could happen? Is it likely?",
    "What's within your control right now?",
    "Take a breath. What do you really need?",
    "What's one small step you could take?",
    "Who could help you with this?",
    "What would you tell a friend in your situation?",
  ],
};

export interface DailyPrompt {
  id: string;
  text: string;
  category: keyof typeof DAILY_PROMPTS;
  date: string; // YYYY-MM-DD
}

export interface Referral {
  id: string;
  referredEmail: string;
  status: "pending" | "completed";
  createdAt: number;
  completedAt?: number;
}

interface StreakState {
  // Streak data
  currentStreak: number;
  longestStreak: number;
  lastDumpDate: string | null; // YYYY-MM-DD format
  totalDumps: number;

  // Milestones
  unlockedMilestones: number[]; // Array of milestone days achieved
  lastMilestoneSeen: number | null; // Last milestone the user was shown

  // Daily prompts
  todaysPrompt: DailyPrompt | null;
  usedPromptIds: string[];

  // Notifications
  notificationEnabled: boolean;
  notificationTime: string; // HH:MM format
  lastNotificationDate: string | null;

  // Referrals
  referralCode: string;
  referrals: Referral[];
  freeMonthsEarned: number;

  // Streak freeze (Pro feature)
  streakFreezeAvailable: boolean;
  lastStreakFreezeUsed: string | null;

  // Actions
  recordDump: () => {
    newStreak: number;
    milestone: typeof MILESTONES[0] | null;
    isNewMilestone: boolean;
  };
  checkAndUpdateStreak: () => void;
  useStreakFreeze: () => boolean;
  resetStreakFreeze: () => void;
  generateDailyPrompt: (category?: keyof typeof DAILY_PROMPTS) => DailyPrompt;
  markMilestoneSeen: (days: number) => void;
  setNotificationEnabled: (enabled: boolean) => void;
  setNotificationTime: (time: string) => void;
  generateReferralCode: () => string;
  addReferral: (email: string) => void;
  completeReferral: (referralId: string) => void;
  getNextMilestone: () => typeof MILESTONES[0] | null;
}

// Helper to get today's date in YYYY-MM-DD format
const getTodayDate = () => {
  const now = new Date();
  return now.toISOString().split("T")[0];
};

// Helper to get yesterday's date
const getYesterdayDate = () => {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  return now.toISOString().split("T")[0];
};

// Generate a unique referral code
const generateCode = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "BRAIN";
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

export const useStreakStore = create<StreakState>()(
  persist(
    (set, get) => ({
      currentStreak: 0,
      longestStreak: 0,
      lastDumpDate: null,
      totalDumps: 0,
      unlockedMilestones: [],
      lastMilestoneSeen: null,
      todaysPrompt: null,
      usedPromptIds: [],
      notificationEnabled: false,
      notificationTime: "09:00",
      lastNotificationDate: null,
      referralCode: "",
      referrals: [],
      freeMonthsEarned: 0,
      streakFreezeAvailable: false,
      lastStreakFreezeUsed: null,

      recordDump: () => {
        const today = getTodayDate();
        const yesterday = getYesterdayDate();
        const { lastDumpDate, currentStreak, longestStreak, unlockedMilestones, totalDumps } = get();

        let newStreak = currentStreak;
        let milestone: typeof MILESTONES[0] | null = null;
        let isNewMilestone = false;

        // Calculate new streak
        if (lastDumpDate === today) {
          // Already dumped today, no streak change
          newStreak = currentStreak;
        } else if (lastDumpDate === yesterday) {
          // Consecutive day, increment streak
          newStreak = currentStreak + 1;
        } else if (lastDumpDate === null) {
          // First dump ever
          newStreak = 1;
        } else {
          // Streak broken, start fresh
          newStreak = 1;
        }

        // Check for new milestone
        const newMilestone = MILESTONES.find(
          (m) => m.days === newStreak && !unlockedMilestones.includes(m.days)
        );

        if (newMilestone) {
          milestone = newMilestone;
          isNewMilestone = true;
        }

        // Update state
        set({
          currentStreak: newStreak,
          longestStreak: Math.max(longestStreak, newStreak),
          lastDumpDate: today,
          totalDumps: totalDumps + 1,
          unlockedMilestones: newMilestone
            ? [...unlockedMilestones, newMilestone.days]
            : unlockedMilestones,
        });

        return { newStreak, milestone, isNewMilestone };
      },

      checkAndUpdateStreak: () => {
        const today = getTodayDate();
        const yesterday = getYesterdayDate();
        const { lastDumpDate, currentStreak, streakFreezeAvailable, lastStreakFreezeUsed } = get();

        // If last dump wasn't yesterday and wasn't today, streak is broken
        if (lastDumpDate && lastDumpDate !== today && lastDumpDate !== yesterday) {
          // Check if streak freeze can save us
          const twoDaysAgo = new Date();
          twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
          const twoDaysAgoStr = twoDaysAgo.toISOString().split("T")[0];

          if (lastDumpDate === twoDaysAgoStr && streakFreezeAvailable && lastStreakFreezeUsed !== yesterday) {
            // Auto-use streak freeze
            set({
              streakFreezeAvailable: false,
              lastStreakFreezeUsed: yesterday,
              lastDumpDate: yesterday, // Pretend we dumped yesterday
            });
          } else {
            // Streak is broken
            set({ currentStreak: 0 });
          }
        }
      },

      useStreakFreeze: () => {
        const { streakFreezeAvailable, lastStreakFreezeUsed } = get();
        const today = getTodayDate();

        if (streakFreezeAvailable && lastStreakFreezeUsed !== today) {
          set({
            streakFreezeAvailable: false,
            lastStreakFreezeUsed: today,
          });
          return true;
        }
        return false;
      },

      resetStreakFreeze: () => {
        // Called weekly for Pro users
        set({ streakFreezeAvailable: true });
      },

      generateDailyPrompt: (category) => {
        const today = getTodayDate();
        const { todaysPrompt, usedPromptIds } = get();

        // If we already have today's prompt, return it
        if (todaysPrompt && todaysPrompt.date === today) {
          return todaysPrompt;
        }

        // Determine category based on time of day if not specified
        let promptCategory = category;
        if (!promptCategory) {
          const hour = new Date().getHours();
          if (hour < 12) {
            promptCategory = "morning";
          } else if (hour >= 18) {
            promptCategory = "evening";
          } else {
            promptCategory = "reflection";
          }
        }

        // Get prompts from category
        const prompts = DAILY_PROMPTS[promptCategory];

        // Filter out recently used prompts
        const availablePrompts = prompts.filter(
          (p, i) => !usedPromptIds.includes(`${promptCategory}_${i}`)
        );

        // If all prompts used, reset
        const promptsToUse = availablePrompts.length > 0 ? availablePrompts : prompts;
        const randomIndex = Math.floor(Math.random() * promptsToUse.length);
        const selectedPrompt = promptsToUse[randomIndex];
        const originalIndex = prompts.indexOf(selectedPrompt);
        const promptId = `${promptCategory}_${originalIndex}`;

        const newPrompt: DailyPrompt = {
          id: promptId,
          text: selectedPrompt,
          category: promptCategory,
          date: today,
        };

        // Update used prompts (keep last 20)
        const newUsedPrompts = [...usedPromptIds, promptId].slice(-20);

        set({
          todaysPrompt: newPrompt,
          usedPromptIds: newUsedPrompts,
        });

        return newPrompt;
      },

      markMilestoneSeen: (days) => {
        set({ lastMilestoneSeen: days });
      },

      setNotificationEnabled: (enabled) => {
        set({ notificationEnabled: enabled });
      },

      setNotificationTime: (time) => {
        set({ notificationTime: time });
      },

      generateReferralCode: () => {
        const { referralCode } = get();
        if (referralCode) return referralCode;

        const newCode = generateCode();
        set({ referralCode: newCode });
        return newCode;
      },

      addReferral: (email) => {
        const referral: Referral = {
          id: `ref_${Date.now()}`,
          referredEmail: email,
          status: "pending",
          createdAt: Date.now(),
        };

        set((state) => ({
          referrals: [...state.referrals, referral],
        }));
      },

      completeReferral: (referralId) => {
        set((state) => ({
          referrals: state.referrals.map((r) =>
            r.id === referralId
              ? { ...r, status: "completed" as const, completedAt: Date.now() }
              : r
          ),
          freeMonthsEarned: state.freeMonthsEarned + 1,
        }));
      },

      getNextMilestone: () => {
        const { currentStreak, unlockedMilestones } = get();
        return MILESTONES.find(
          (m) => m.days > currentStreak && !unlockedMilestones.includes(m.days)
        ) || null;
      },
    }),
    {
      name: "braindump-streak",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
