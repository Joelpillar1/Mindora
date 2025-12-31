// Types for BrainDump app

export type DumpCategory = "Idea" | "Task" | "Emotion" | "Reminder" | "Random";

export type MoodEmoji = "😊" | "😢" | "😠" | "😰" | "🤔" | "😴" | "😌" | "🥳" | "😔" | "😤" | "🙂" | "😐";

export interface Dump {
  id: string;
  text: string;
  rawTranscript?: string;
  heading?: string;
  mood?: MoodEmoji;
  category?: DumpCategory;
  createdAt: number;
  aiSummary?: string;
  aiSuggestion?: string;
  voiceUrl?: string;
  resolved?: boolean;
  tags?: string[];
  folderId?: string;
}

export interface InsightData {
  weeklyDumpCount: number;
  mostCommonMood?: MoodEmoji;
  mostCommonCategory?: DumpCategory;
  averageClarityScore?: number;
  aiReflection?: string;
  moodTrend: { date: string; mood: MoodEmoji }[];
  wordCloud: { word: string; count: number }[];
}

export type FilterType = "All" | "Work" | "Personal" | "Emotional" | "Ideas";

export type ThemeMode = "light" | "dark" | "calm";

export type NotificationTime = "morning" | "night" | "off";

export type UserTier = "free" | "pro";

export type WritingStyle = "casual" | "professional" | "creative" | "concise" | "detailed";

export type RewriteLevel = "minimal" | "moderate" | "extensive";

export type ContentFormat =
  | "podcast"
  | "blog"
  | "newsletter"
  | "twitter"
  | "linkedin"
  | "instagram"
  | "facebook"
  | "youtube"
  | "article"
  | "press-release"
  | "list"
  | "post"
  | "advert";

export type Language =
  | "en" // English
  | "es" // Spanish
  | "fr" // French
  | "de" // German
  | "it" // Italian
  | "pt" // Portuguese
  | "zh" // Chinese
  | "ja" // Japanese
  | "ko" // Korean
  | "ar" // Arabic
  | "hi" // Hindi
  | "ru"; // Russian

export interface Folder {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

export type AuthProvider = "google" | "email" | "none";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  photoUrl?: string;
  provider: AuthProvider;
}

// Onboarding preferences types
export type OnboardingGoal =
  | "clear_mental_clutter"
  | "capture_ideas"
  | "process_emotions"
  | "stay_organized"
  | "all_of_above";

export type OnboardingChallenge =
  | "scattered_thoughts"
  | "forget_ideas"
  | "process_feelings"
  | "overwhelmed"
  | "simple_brain_dump";

export type OnboardingUsageTime =
  | "morning"
  | "during_work"
  | "evening"
  | "stress_moments"
  | "random";

export interface OnboardingPreferences {
  goal?: OnboardingGoal;
  challenge?: OnboardingChallenge;
  usageTime?: OnboardingUsageTime;
}
