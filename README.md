# Mindora

**Free your mind. One thought at a time.**

Mindora is a minimalist iOS productivity and mental clarity app that helps users capture thoughts, process emotions, and gain insights through AI-powered analysis.

## Features

### 🧠 Core Features
- **Voice-First Recording**: Large, beautiful central recording button as primary interaction
- **Smart Text Formatting**: AI automatically formats and structures your raw thoughts into clear, well-edited text with customizable writing styles and rewrite levels
- **Auto-Generated Headings**: AI creates concise, descriptive headings for each dump
- **Voice Recording**: Speak your thoughts and get automatic transcription
  - **Pre-Recording Settings Modal**: Beautiful full-screen overlay with teal-tinted blur background
    - **Segmented Control**: iOS-style pill selector for rewrite level (Low/Medium/High)
    - **Card-Based Style Selection**: Elegant cards for writing styles with title and description
    - **Native Language Dropdowns**: iOS Action Sheets for input/output language selection
    - **Apple HIG Compliance**: Follows Human Interface Guidelines with proper spacing, typography, and visual hierarchy
  - **Dark Bottom Sheet Recording UI**: Sleek, dark-themed recording interface that slides up from the bottom
  - **Floating Waveform Button**: Green pill-shaped button with animated waveform icon to start recording
  - **Timer Display**: Large red timer counting up (MM:SS format) during recording
  - **Animated Audio Waveform**: Beautiful real-time animated waveform bars that respond to recording state
  - **Recording Controls**: Three-button control panel with restart (refresh icon), pause/play (center), and stop (square)
  - **Pause/Resume Support**: Pause recording and resume where you left off
  - **Restart Recording**: Start over without leaving the recording interface
  - **Time Limits**: Free users (3 mins), Pro users (30 mins)
  - **Auto-Stop**: Recording automatically stops and transcribes when time limit is reached
  - **Local Storage**: Voice recordings are saved to device and can be replayed anytime
  - **Audio Player**: Beautiful audio player on dump detail screen with play/pause, progress bar, and download
  - **Voice Download**: Download voice recordings to your device with one tap
- **Mood Tracking**: Tag each dump with an emoji to track emotional patterns
- **AI Categorization**: Automatic categorization into Ideas, Tasks, Emotions, Reminders, or Random
- **AI Clarity**: Get instant AI-powered summaries and suggestions for each thought (generated once, cached for future views)
- **Tags**: Add custom tags to organize and categorize your dumps
- **Folders**: Create custom folders with color coding (12 colors) to organize your thoughts
  - **Folder Assignment**: Assign dumps to folders when creating them
  - **Folder Filtering**: Filter past dumps by folder on the Past Dumps screen
- **Quick Actions**: Copy, share, download voice, or delete dumps with one tap

### 🎨 AI Customization
- **Input/Output Languages**: Support for 12 languages including English, Spanish, French, German, Italian, Portuguese, Chinese, Japanese, Korean, Arabic, Hindi, and Russian
- **Writing Styles**: Choose from Casual, Professional, Creative, Concise, or Detailed
- **Rewrite Levels**: Select Minimal (light touch-ups), Moderate (balanced), or Extensive (full polish)
- **Adaptive AI**: AI formatting respects your language and style preferences

### 📊 Insights & Analytics
- Weekly dump statistics and trends
- Most common mood tracking
- Category breakdown visualization
- Word cloud of frequent topics
- AI-generated reflections on mental patterns

### 🔥 Streak & Engagement System
- **Daily Streaks**: Track consecutive days of brain dumping with beautiful animations
- **Milestone Celebrations**: Unlock achievements at 3, 7, 14, 30, 60, 90, 180, and 365 days with confetti celebrations
- **Daily Prompts**: AI-curated prompts by category (morning, evening, reflection, creativity, anxiety relief) to help you get started
- **Smart Push Notifications**: Streak reminders, morning/evening prompts, and milestone alerts
- **Referral Program**: Invite friends and earn free Pro months - share your unique referral code

### 💎 Premium Subscription (Mindora Pro)
- **Strategic Paywall**: Beautifully designed premium upgrade screen with floating animations
- **Free Tier Limits**:
  - 10 brain dumps per month
  - 3 transforms per month (blog, twitter, linkedin, etc.)
  - 2-minute voice recordings
  - All transcription styles available
  - No AI rewriting (Pro exclusive)
  - No audio upload (Pro exclusive)
  - No append to note (Pro exclusive)
- **Pro Tier Benefits**:
  - Unlimited brain dumps
  - Unlimited content transformations
  - Unlimited AI rewrites
  - Audio file upload
  - Append to existing notes
  - 30-minute voice recordings
  - Streak freeze protection
- **Smart Triggers**: Paywall appears contextually when users hit limits
- **Usage Tracking**: Monthly reset of free tier limits
- **Pricing**: $9.99/month or $79.99/year (33% savings)

### 🔐 Privacy & Security
- Face ID lock (coming soon)
- Local-first data storage
- iCloud backup (coming soon)
- All data stays private and secure

### ⚙️ Customization
- **Profile**: Name and email with account tier display (shown in Settings and Dump screen)
- **Languages**: Set input and output languages independently (12 languages, affects all AI operations)
- **Writing Style**: Choose how AI formats your thoughts - Casual, Professional, Creative, Concise, or Detailed (affects text formatting)
- **Rewrite Level**: Control how much AI edits your text - Minimal, Moderate, or Extensive (affects text formatting)
- **Folders**: Create custom folders with 12 color options to organize your dumps
- **Themes**: Light, Dark, and Calm modes
- **Notifications**: Daily reminders (morning/night/off)
- **Export**: Download all thoughts as a formatted text file via share sheet
- **User Tiers**: Free (2 min recording, 10 dumps/month, 3 transforms/month) / Pro (30 min recording, unlimited) - displayed as badge in UI
- **Logout**: Reset app to onboarding screen

## App Structure

### Screens

1. **OnboardingScreen** - Welcome screen with animated waveform visualization and "Mindora" branding
2. **OnboardingQuestionsScreen** - Personalized 3-step questionnaire to understand user goals, challenges, and usage patterns
3. **SignInScreen** - Authentication with Google sign-in, email OTP, and skip option
4. **EmailAuthScreen** - Email authentication with OTP verification
5. **HomeScreen (DumpScreen)** - Clean, minimalist feed showing past dumps with floating recording button and integrated search
6. **AIClarityScreen** - AI analysis and suggestions for each dump with voice playback and download
7. **InsightsScreen** - View patterns and statistics
8. **SettingsScreen** - Manage preferences, profile, account, languages, writing style, folders, and privacy

### Onboarding Flow

The app features a premium, personalized onboarding experience:

1. **Welcome Screen** - Beautiful animated waveform with "Mindora" branding and tagline
2. **Question 1: Goals** - "What brings you to Mindora?"
   - Clear my mental clutter
   - Capture ideas before I forget
   - Process my emotions
   - Stay organized
   - All of the above
3. **Question 2: Challenges** - "What is your biggest challenge?"
   - My thoughts feel scattered
   - I forget important ideas
   - I struggle to process feelings
   - I feel overwhelmed
   - I just want to brain dump
4. **Question 3: Usage Time** - "When do you need mental clarity?"
   - Morning
   - During work or study
   - Evening
   - When stress hits
   - Randomly throughout the day
5. **Sign In Screen** - Authentication options or skip to continue as guest

User responses are stored in settings and can be used to personalize daily prompts and AI suggestions.

### Authentication Flow

- **New users**: Onboarding -> Sign In -> Home (can skip to continue as guest)
- **Existing users**: Can sign in anytime from Settings to sync across devices
- **Sign-in options**:
  - **Google OAuth**: Sign in with Google account via Supabase (requires Supabase configuration)
  - **Email OTP**: Sign in with email using one-time passcode (requires Supabase configuration)
  - **Skip/Guest Mode**: Continue without signing in - all features work locally
- **Sign Out**: Users can sign out from Settings, which clears the session and returns to Sign In
- **Note**: If Supabase is not configured (EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are empty), users can tap "Skip for now" to continue as a guest

### Navigation

The app uses a voice-first design with stack navigation:
- **Home** - Feed of past dumps with floating recording button and integrated search (primary screen)
- **Insights** - View analytics (accessible via header quick action)
- **Settings** - Configure app (accessible via header quick action)

Navigation is elegantly integrated into the home screen header with circular quick-action buttons. The home screen features a clean, card-based feed of past dumps inspired by Steve Jobs' minimalist design principles, with a floating recording button anchored at the bottom and built-in search functionality.

## Tech Stack

- **Framework**: Expo SDK 53 + React Native 0.76.7
- **Navigation**: React Navigation (Native Stack + Bottom Tabs)
- **State Management**: Zustand with AsyncStorage persistence
- **Styling**: NativeWind (TailwindCSS for React Native)
- **Typography**: Hanken Grotesk font family
- **Animations**: React Native Reanimated v3
- **AI**: OpenAI GPT-4o for analysis and categorization
- **Voice**: Expo AV + OpenAI Whisper (gpt-4o-transcribe)
- **Notifications**: Expo Notifications
- **Authentication**: Supabase Auth (Google OAuth + Email/Password)

## Design Philosophy

- **Steve Jobs Minimalism**: Clean, focused interface inspired by Apple's design ethos - every element serves a purpose
- **Content First**: Past dumps displayed in a beautiful, scannable feed on the home screen
- **Floating Action**: Elegant floating recording button always accessible but never intrusive
- **Minimalist UI**: Inspired by Apple's design language with generous white space, refined typography, and purposeful use of color
- **Maximum Focus**: Clean, distraction-free interface that puts thoughts first
- **Elegant Navigation**: Circular quick-action buttons in header provide instant access to all features without cluttering the main interface
- **Typography**: Hanken Grotesk font family with careful attention to hierarchy and readability
- **Subtle Elegance**: Warm cream background (#F5F1E8), white cards with subtle borders, refined color variations
- **Apple HIG**: Follows Human Interface Guidelines with native iOS patterns
- **Smooth Animations**: Thoughtful transitions with slide-up modal for recording, pulsing effects, and haptic feedback
- **Mental Clarity First**: Every design decision reduces cognitive load and encourages free expression

## Color Scheme

The app uses a calming, professional color palette:
- **Background**: Soft cream (#F5F1E8)
- **Card**: Slightly lighter cream (#FAF8F3) - Subtle differentiation from background
- **Primary**: Deep teal (#2C5F5F) - Used for buttons, active states, and icons
- **Dark Text**: Rich black (#1A1A1A) - Primary text color
- **Light Text**: Medium gray (#6B6B6B) - Secondary text and labels

## State Management

### DumpStore (`src/state/dumpStore.ts`)
Manages all dumps with features:
- Add/update/delete dumps
- AI text formatting and structuring (respects user writing style, rewrite level, and language settings)
- AI heading generation (uses output language from settings)
- Search and filter functionality
- AI categorization
- AI clarity generation with caching (uses output language from settings)
- Logout functionality (resets onboarding status)

### SettingsStore (`src/state/settingsStore.ts`)
Manages user preferences:
- Face ID toggle
- iCloud backup toggle
- Theme selection
- Notification preferences
- User tier (free/pro) for recording limits
- Profile (name and email)
- Input/output languages (12 languages)
- Writing style (5 options: casual, professional, creative, concise, detailed)
- Rewrite level (3 options: minimal, moderate, extensive)
- Folder management (create, update, delete folders with color coding)

### StreakStore (`src/state/streakStore.ts`)
Manages engagement and retention features:
- Current and longest streak tracking
- Milestone unlocking and celebration triggers
- Daily prompt generation by category
- Notification scheduling preferences
- Referral code generation and tracking
- Free months earned from referrals

## Data Model

### Dump
```typescript
{
  id: string
  text: string
  heading?: string
  mood?: MoodEmoji
  category?: DumpCategory
  createdAt: number
  aiSummary?: string
  aiSuggestion?: string
  voiceUrl?: string
  resolved?: boolean
  tags?: string[]
  folderId?: string
}
```

### Categories
- **Idea** - Creative thoughts and concepts
- **Task** - Things to do
- **Emotion** - Feelings and emotional states
- **Reminder** - Things to remember
- **Random** - Miscellaneous thoughts

## AI Features

### Smart Text Formatting
When you save a brain dump (via text or voice), the AI automatically:
- Fixes spelling and grammar errors
- Adds proper punctuation and capitalization
- Structures text into clear paragraphs
- Preserves your original meaning and tone
- Makes it concise while keeping all important information
- Respects your selected writing style (casual/professional/creative/concise/detailed)
- Applies your chosen rewrite level (minimal/moderate/extensive)
- Translates between input and output languages if they differ

### Auto-Generated Headings
Every dump gets a concise, descriptive heading (3-7 words) that:
- Captures the main idea of the thought
- Appears on the Past Dumps screen for easy scanning
- Helps you quickly identify and organize your thoughts
- Is automatically generated using AI in your selected output language

### Auto-Categorization
When you save a dump, AI automatically categorizes it to help organize your thoughts.

### AI Clarity
Get instant analysis including:
- **Summary**: What your thought means (in your selected output language)
- **Suggestion**: Actionable next steps (in your selected output language)
- **Regenerate**: Get fresh perspective anytime
- **Quick Actions**:
  - **Add Tags**: Organize dumps with custom tags
  - **Copy**: Copy dump text and insights to clipboard (with sound effect feedback)
  - **Share**: Share your dump via text or as a beautiful branded image card
  - **Download Voice**: Save voice recording to device
  - **Delete**: Remove dumps with confirmation

**Note**: AI insights are generated once when you first save a dump and cached for future views. You can regenerate them anytime using the "Regenerate Insight" button. All insights respect your output language setting.

### Insights
Weekly AI reflections on your mental patterns and growth areas.

## Development

The app is built with:
- TypeScript for type safety
- Proper error handling
- Loading states for async operations
- Haptic feedback for better UX
- Optimized Zustand selectors to prevent re-renders

## Future Enhancements

- **AI Therapist chat mode**
- **Auto-folders (Work, Personal, Random)**
- **Share Clarity Cards to social media**
- **Export to PDF with formatting**
- **Calendar integration for reminders**
- **Multi-language support expansion**
- **Weekly Mind Report** - AI-generated summary of your weekly thoughts

## Notes

- All AI operations use OpenAI GPT-4o model
- Voice transcription uses OpenAI's gpt-4o-transcribe
- Voice recordings are saved locally to device storage (documentDirectory)
- Audio files are stored as .m4a format for optimal quality and compatibility
- Recording limits: 2 minutes (free tier), 30 minutes (pro tier)
- Recording automatically stops and transcribes when time limit is reached (no longer starts a new recording)
- Recording timer shows real-time duration with animated pulsing microphone icon
- Timer UI displays with fade-in animation when recording starts
- All AI operations (text formatting, heading generation, clarity insights) respect user language and style settings
- Settings are fully functional and integrated across the entire app
- Folder system allows organizing dumps with visual color coding (12 colors available)
- Profile information (name, email, tier) displays in Settings and as personalized greeting on Dump screen
- Notifications require user permission
- Face ID and iCloud backup are planned features (coming soon)
- Data is stored locally with export functionality available
- Export creates a formatted text file with all thoughts, AI summaries, and metadata

---

Built with ❤️ using Vibecode
