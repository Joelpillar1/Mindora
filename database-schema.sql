-- =============================================
-- BRAINDUMP / MINDORA COMPLETE DATABASE SCHEMA
-- =============================================
-- Run this entire file in your Supabase SQL Editor
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- 1. USERS TABLE
-- =============================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  photo_url TEXT,
  provider TEXT NOT NULL DEFAULT 'email' CHECK (provider IN ('google', 'email', 'apple', 'none')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 2. USER SETTINGS TABLE
-- =============================================
CREATE TABLE user_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  face_id_enabled BOOLEAN DEFAULT TRUE,
  icloud_backup_enabled BOOLEAN DEFAULT FALSE,
  theme TEXT DEFAULT 'calm' CHECK (theme IN ('light', 'dark', 'calm')),
  notification_time TEXT DEFAULT 'off' CHECK (notification_time IN ('morning', 'night', 'off')),
  input_language TEXT DEFAULT 'en',
  output_language TEXT DEFAULT 'en',
  writing_style TEXT DEFAULT 'casual' CHECK (writing_style IN ('casual', 'professional', 'creative', 'concise', 'detailed')),
  rewrite_level TEXT DEFAULT 'moderate' CHECK (rewrite_level IN ('minimal', 'moderate', 'extensive')),
  onboarding_goal TEXT CHECK (onboarding_goal IN ('clear_mental_clutter', 'capture_ideas', 'process_emotions', 'stay_organized', 'all_of_above')),
  onboarding_challenge TEXT CHECK (onboarding_challenge IN ('scattered_thoughts', 'forget_ideas', 'process_feelings', 'overwhelmed', 'simple_brain_dump')),
  onboarding_usage_time TEXT CHECK (onboarding_usage_time IN ('morning', 'during_work', 'evening', 'stress_moments', 'random')),
  has_seen_onboarding BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 3. SUBSCRIPTIONS TABLE
-- =============================================
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,

  -- Subscription status
  user_tier TEXT DEFAULT 'free' CHECK (user_tier IN ('free', 'pro')),
  status TEXT DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'cancelled', 'expired', 'trial', 'grace_period')),

  -- Plan details
  plan_type TEXT CHECK (plan_type IN ('monthly', 'yearly', 'lifetime')),
  price_paid DECIMAL(10,2),
  currency TEXT DEFAULT 'USD',

  -- RevenueCat integration
  revenuecat_customer_id TEXT,
  revenuecat_entitlement_id TEXT,
  product_id TEXT,

  -- Dates
  started_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  trial_ends_at TIMESTAMPTZ,

  -- Billing
  is_auto_renew BOOLEAN DEFAULT TRUE,
  last_payment_at TIMESTAMPTZ,
  next_billing_date TIMESTAMPTZ,

  -- Platform
  platform TEXT CHECK (platform IN ('ios', 'android', 'web')),
  store TEXT CHECK (store IN ('app_store', 'play_store', 'stripe')),
  original_transaction_id TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 4. SUBSCRIPTION HISTORY TABLE (for tracking changes)
-- =============================================
CREATE TABLE subscription_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE CASCADE,

  event_type TEXT NOT NULL CHECK (event_type IN (
    'started', 'renewed', 'upgraded', 'downgraded',
    'cancelled', 'expired', 'reactivated', 'refunded',
    'trial_started', 'trial_converted', 'trial_expired',
    'grace_period_started', 'grace_period_ended'
  )),

  from_plan TEXT,
  to_plan TEXT,
  amount DECIMAL(10,2),
  currency TEXT DEFAULT 'USD',
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 5. USAGE LIMITS TABLE
-- =============================================
CREATE TABLE usage_limits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,

  -- Monthly limits (reset each month)
  transforms_used_this_month INTEGER DEFAULT 0,
  rewrites_used_this_month INTEGER DEFAULT 0,
  ai_clarity_used_this_month INTEGER DEFAULT 0,

  -- Lifetime limits (never reset for free users)
  total_recordings INTEGER DEFAULT 0,
  total_transforms_ever INTEGER DEFAULT 0,

  -- Recording time tracking (in seconds)
  total_recording_time INTEGER DEFAULT 0,

  -- Reset tracking
  last_reset_month TEXT NOT NULL,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 6. FOLDERS TABLE
-- =============================================
CREATE TABLE folders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  icon TEXT,
  sort_order INTEGER DEFAULT 0,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 7. DUMPS TABLE (Brain Dumps)
-- =============================================
CREATE TABLE dumps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  folder_id UUID REFERENCES folders(id) ON DELETE SET NULL,

  -- Content
  text TEXT NOT NULL,
  raw_transcript TEXT,
  heading TEXT,

  -- Categorization
  mood TEXT CHECK (mood IN ('😊', '😢', '😠', '😰', '🤔', '😴', '😌', '🥳', '😔', '😤', '🙂', '😐')),
  category TEXT CHECK (category IN ('Idea', 'Task', 'Emotion', 'Reminder', 'Random')),
  tags TEXT[] DEFAULT '{}',

  -- AI generated content
  ai_summary TEXT,
  ai_suggestion TEXT,

  -- Media
  voice_url TEXT,
  voice_duration INTEGER, -- in seconds

  -- Status
  resolved BOOLEAN DEFAULT FALSE,
  is_pinned BOOLEAN DEFAULT FALSE,
  is_archived BOOLEAN DEFAULT FALSE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 8. DUMP TRANSFORMS TABLE (AI Content Transformations)
-- =============================================
CREATE TABLE dump_transforms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dump_id UUID REFERENCES dumps(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  -- Transform type
  format TEXT NOT NULL CHECK (format IN (
    'podcast', 'blog', 'newsletter', 'twitter', 'linkedin',
    'instagram', 'facebook', 'youtube', 'article',
    'press-release', 'list', 'post', 'advert'
  )),

  -- Content
  original_text TEXT NOT NULL,
  transformed_text TEXT NOT NULL,

  -- Metadata
  word_count INTEGER,
  is_favorite BOOLEAN DEFAULT FALSE,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 9. DUMP REWRITES TABLE (Style Rewrites)
-- =============================================
CREATE TABLE dump_rewrites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dump_id UUID REFERENCES dumps(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  -- Rewrite settings
  writing_style TEXT NOT NULL CHECK (writing_style IN ('casual', 'professional', 'creative', 'concise', 'detailed')),
  rewrite_level TEXT NOT NULL CHECK (rewrite_level IN ('minimal', 'moderate', 'extensive')),

  -- Content
  original_text TEXT NOT NULL,
  rewritten_text TEXT NOT NULL,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 10. STREAKS TABLE
-- =============================================
CREATE TABLE streaks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,

  -- Streak data
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_dump_date DATE,
  total_dumps INTEGER DEFAULT 0,

  -- Milestones (3, 7, 14, 30, 60, 90, 180, 365 days)
  unlocked_milestones INTEGER[] DEFAULT '{}',
  last_milestone_seen INTEGER,

  -- Streak freeze (Pro feature)
  streak_freeze_available BOOLEAN DEFAULT FALSE,
  streak_freezes_remaining INTEGER DEFAULT 0,
  last_streak_freeze_used DATE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 11. MILESTONES TABLE (Achievement History)
-- =============================================
CREATE TABLE milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  milestone_days INTEGER NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  emoji TEXT,

  unlocked_at TIMESTAMPTZ DEFAULT NOW(),
  seen_at TIMESTAMPTZ
);

-- =============================================
-- 12. REFERRALS TABLE
-- =============================================
CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Referrer (existing user)
  referrer_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  referral_code TEXT UNIQUE NOT NULL,

  -- Referred user
  referred_email TEXT,
  referred_user_id UUID REFERENCES users(id) ON DELETE SET NULL,

  -- Status
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'signed_up', 'subscribed', 'completed', 'expired')),

  -- Rewards
  referrer_reward_type TEXT CHECK (referrer_reward_type IN ('free_month', 'discount', 'credits')),
  referrer_reward_amount DECIMAL(10,2),
  referrer_reward_claimed BOOLEAN DEFAULT FALSE,

  referred_reward_type TEXT CHECK (referred_reward_type IN ('free_trial', 'discount', 'credits')),
  referred_reward_amount DECIMAL(10,2),
  referred_reward_claimed BOOLEAN DEFAULT FALSE,

  -- Dates
  signed_up_at TIMESTAMPTZ,
  subscribed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 13. REFERRAL REWARDS TABLE (Track earned rewards)
-- =============================================
CREATE TABLE referral_rewards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  referral_id UUID REFERENCES referrals(id) ON DELETE CASCADE,

  reward_type TEXT NOT NULL CHECK (reward_type IN ('free_month', 'discount', 'credits', 'extended_trial')),
  reward_value DECIMAL(10,2),

  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'applied', 'expired')),
  applied_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 14. NOTIFICATIONS TABLE
-- =============================================
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  -- Notification type
  type TEXT NOT NULL CHECK (type IN (
    'streak_reminder', 'streak_at_risk', 'streak_lost',
    'morning_prompt', 'evening_prompt',
    'milestone_achieved', 'milestone_reminder',
    'weekly_insights', 'monthly_summary',
    'subscription_expiring', 'subscription_expired',
    'referral_signed_up', 'referral_converted',
    'welcome', 'winback', 'feature_announcement',
    'tips_and_tricks'
  )),

  -- Content
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB DEFAULT '{}',

  -- Status
  is_read BOOLEAN DEFAULT FALSE,
  is_sent BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,

  -- Scheduling
  scheduled_for TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 15. NOTIFICATION SETTINGS TABLE
-- =============================================
CREATE TABLE notification_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,

  -- Global
  notifications_enabled BOOLEAN DEFAULT TRUE,

  -- By type
  streak_reminders BOOLEAN DEFAULT TRUE,
  daily_prompts BOOLEAN DEFAULT TRUE,
  milestone_alerts BOOLEAN DEFAULT TRUE,
  weekly_insights BOOLEAN DEFAULT TRUE,
  subscription_alerts BOOLEAN DEFAULT TRUE,
  referral_updates BOOLEAN DEFAULT TRUE,
  marketing_updates BOOLEAN DEFAULT FALSE,

  -- Time preferences
  preferred_time TEXT DEFAULT '09:00', -- HH:MM format
  timezone TEXT DEFAULT 'UTC',
  quiet_hours_start TEXT, -- HH:MM format
  quiet_hours_end TEXT,

  -- Push token
  push_token TEXT,
  push_platform TEXT CHECK (push_platform IN ('ios', 'android', 'web')),

  last_notification_date DATE,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 16. DAILY PROMPTS TABLE
-- =============================================
CREATE TABLE daily_prompts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  prompt_text TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('morning', 'evening', 'reflection', 'creativity', 'anxiety')),
  prompt_date DATE NOT NULL,

  -- If user responded
  was_used BOOLEAN DEFAULT FALSE,
  dump_id UUID REFERENCES dumps(id) ON DELETE SET NULL,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 17. INSIGHTS / ANALYTICS TABLE
-- =============================================
CREATE TABLE user_insights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  -- Period
  period_type TEXT NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly', 'yearly')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,

  -- Dump stats
  dump_count INTEGER DEFAULT 0,
  total_words INTEGER DEFAULT 0,
  avg_dump_length INTEGER DEFAULT 0,

  -- Mood analysis
  most_common_mood TEXT,
  mood_distribution JSONB DEFAULT '{}', -- {"😊": 5, "😢": 2, ...}
  mood_trend TEXT CHECK (mood_trend IN ('improving', 'stable', 'declining')),

  -- Category breakdown
  most_common_category TEXT,
  category_distribution JSONB DEFAULT '{}', -- {"Idea": 10, "Task": 5, ...}

  -- Engagement
  streak_days INTEGER DEFAULT 0,
  transforms_count INTEGER DEFAULT 0,
  rewrites_count INTEGER DEFAULT 0,

  -- AI generated
  ai_reflection TEXT,
  key_themes TEXT[],
  word_cloud JSONB DEFAULT '{}', -- {"word": count, ...}

  -- Scores
  clarity_score DECIMAL(3,2), -- 0.00 to 1.00
  consistency_score DECIMAL(3,2),

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 18. VOICE RECORDINGS TABLE (Media Storage)
-- =============================================
CREATE TABLE voice_recordings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  dump_id UUID REFERENCES dumps(id) ON DELETE CASCADE,

  -- Storage
  file_url TEXT NOT NULL,
  file_path TEXT,
  file_size INTEGER, -- in bytes

  -- Audio metadata
  duration INTEGER NOT NULL, -- in seconds
  format TEXT DEFAULT 'm4a',
  sample_rate INTEGER,

  -- Transcription
  transcript TEXT,
  transcription_status TEXT DEFAULT 'pending' CHECK (transcription_status IN ('pending', 'processing', 'completed', 'failed')),
  transcription_model TEXT,
  transcription_confidence DECIMAL(3,2),

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 19. EXPORT HISTORY TABLE
-- =============================================
CREATE TABLE export_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  export_type TEXT NOT NULL CHECK (export_type IN ('single_dump', 'folder', 'all_dumps', 'insights', 'full_backup')),
  format TEXT NOT NULL CHECK (format IN ('txt', 'pdf', 'json', 'csv', 'markdown')),

  -- What was exported
  dump_ids UUID[],
  folder_id UUID REFERENCES folders(id) ON DELETE SET NULL,

  -- File info
  file_url TEXT,
  file_size INTEGER,

  -- Status
  status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 20. FEEDBACK TABLE
-- =============================================
CREATE TABLE feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,

  type TEXT NOT NULL CHECK (type IN ('bug', 'feature_request', 'general', 'complaint', 'praise')),
  subject TEXT,
  message TEXT NOT NULL,

  -- Context
  app_version TEXT,
  device_info JSONB,
  screen_name TEXT,

  -- Status
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'in_progress', 'resolved', 'closed')),
  admin_notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 21. APP ANALYTICS TABLE (Usage Tracking)
-- =============================================
CREATE TABLE app_analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  event_type TEXT NOT NULL,
  event_name TEXT NOT NULL,
  event_data JSONB DEFAULT '{}',

  -- Session info
  session_id TEXT,
  screen_name TEXT,

  -- Device info
  platform TEXT,
  app_version TEXT,
  device_model TEXT,
  os_version TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- Users
CREATE INDEX idx_users_email ON users(email);

-- Dumps
CREATE INDEX idx_dumps_user_id ON dumps(user_id);
CREATE INDEX idx_dumps_folder_id ON dumps(folder_id);
CREATE INDEX idx_dumps_created_at ON dumps(created_at DESC);
CREATE INDEX idx_dumps_category ON dumps(category);
CREATE INDEX idx_dumps_mood ON dumps(mood);
CREATE INDEX idx_dumps_user_created ON dumps(user_id, created_at DESC);

-- Folders
CREATE INDEX idx_folders_user_id ON folders(user_id);

-- Subscriptions
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_expires ON subscriptions(expires_at);

-- Subscription history
CREATE INDEX idx_subscription_history_user ON subscription_history(user_id);
CREATE INDEX idx_subscription_history_sub ON subscription_history(subscription_id);

-- Referrals
CREATE INDEX idx_referrals_referrer ON referrals(referrer_user_id);
CREATE INDEX idx_referrals_code ON referrals(referral_code);
CREATE INDEX idx_referrals_referred_user ON referrals(referred_user_id);
CREATE INDEX idx_referrals_status ON referrals(status);

-- Notifications
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;
CREATE INDEX idx_notifications_scheduled ON notifications(scheduled_for) WHERE is_sent = FALSE;

-- Daily prompts
CREATE INDEX idx_daily_prompts_user_date ON daily_prompts(user_id, prompt_date);

-- Insights
CREATE INDEX idx_insights_user_period ON user_insights(user_id, period_type, period_start);

-- Voice recordings
CREATE INDEX idx_voice_recordings_user ON voice_recordings(user_id);
CREATE INDEX idx_voice_recordings_dump ON voice_recordings(dump_id);

-- Transforms
CREATE INDEX idx_transforms_dump ON dump_transforms(dump_id);
CREATE INDEX idx_transforms_user ON dump_transforms(user_id);

-- Analytics
CREATE INDEX idx_analytics_user ON app_analytics(user_id);
CREATE INDEX idx_analytics_event ON app_analytics(event_type, event_name);
CREATE INDEX idx_analytics_created ON app_analytics(created_at);

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE dumps ENABLE ROW LEVEL SECURITY;
ALTER TABLE dump_transforms ENABLE ROW LEVEL SECURITY;
ALTER TABLE dump_rewrites ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE export_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_analytics ENABLE ROW LEVEL SECURITY;

-- =============================================
-- RLS POLICIES
-- =============================================

-- Users
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);

-- User Settings
CREATE POLICY "Users can manage own settings" ON user_settings FOR ALL USING (auth.uid() = user_id);

-- Subscriptions
CREATE POLICY "Users can view own subscription" ON subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view own subscription history" ON subscription_history FOR SELECT USING (auth.uid() = user_id);

-- Usage Limits
CREATE POLICY "Users can manage own usage" ON usage_limits FOR ALL USING (auth.uid() = user_id);

-- Folders
CREATE POLICY "Users can manage own folders" ON folders FOR ALL USING (auth.uid() = user_id);

-- Dumps
CREATE POLICY "Users can manage own dumps" ON dumps FOR ALL USING (auth.uid() = user_id);

-- Transforms
CREATE POLICY "Users can manage own transforms" ON dump_transforms FOR ALL USING (auth.uid() = user_id);

-- Rewrites
CREATE POLICY "Users can manage own rewrites" ON dump_rewrites FOR ALL USING (auth.uid() = user_id);

-- Streaks
CREATE POLICY "Users can manage own streaks" ON streaks FOR ALL USING (auth.uid() = user_id);

-- Milestones
CREATE POLICY "Users can manage own milestones" ON milestones FOR ALL USING (auth.uid() = user_id);

-- Referrals (can see referrals they created OR where they are referred)
CREATE POLICY "Users can view own referrals" ON referrals FOR SELECT USING (auth.uid() = referrer_user_id OR auth.uid() = referred_user_id);
CREATE POLICY "Users can create referrals" ON referrals FOR INSERT WITH CHECK (auth.uid() = referrer_user_id);

-- Referral Rewards
CREATE POLICY "Users can view own rewards" ON referral_rewards FOR SELECT USING (auth.uid() = user_id);

-- Notifications
CREATE POLICY "Users can manage own notifications" ON notifications FOR ALL USING (auth.uid() = user_id);

-- Notification Settings
CREATE POLICY "Users can manage notification settings" ON notification_settings FOR ALL USING (auth.uid() = user_id);

-- Daily Prompts
CREATE POLICY "Users can manage own prompts" ON daily_prompts FOR ALL USING (auth.uid() = user_id);

-- Insights
CREATE POLICY "Users can view own insights" ON user_insights FOR SELECT USING (auth.uid() = user_id);

-- Voice Recordings
CREATE POLICY "Users can manage own recordings" ON voice_recordings FOR ALL USING (auth.uid() = user_id);

-- Export History
CREATE POLICY "Users can view own exports" ON export_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create exports" ON export_history FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Feedback
CREATE POLICY "Users can create feedback" ON feedback FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own feedback" ON feedback FOR SELECT USING (auth.uid() = user_id);

-- Analytics
CREATE POLICY "Users can create analytics" ON app_analytics FOR INSERT WITH CHECK (auth.uid() = user_id);

-- =============================================
-- UPDATED_AT TRIGGER FUNCTION
-- =============================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_usage_limits_updated_at BEFORE UPDATE ON usage_limits FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_folders_updated_at BEFORE UPDATE ON folders FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_dumps_updated_at BEFORE UPDATE ON dumps FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_streaks_updated_at BEFORE UPDATE ON streaks FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_notification_settings_updated_at BEFORE UPDATE ON notification_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_feedback_updated_at BEFORE UPDATE ON feedback FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================
-- HELPER FUNCTIONS
-- =============================================

-- Function to check if user is pro
CREATE OR REPLACE FUNCTION is_user_pro(p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM subscriptions
    WHERE user_id = p_user_id
    AND user_tier = 'pro'
    AND status IN ('active', 'trial', 'grace_period')
    AND (expires_at IS NULL OR expires_at > NOW())
  );
END;
$$ LANGUAGE plpgsql;

-- Function to get current month string (YYYY-MM)
CREATE OR REPLACE FUNCTION get_current_month()
RETURNS TEXT AS $$
BEGIN
  RETURN TO_CHAR(NOW(), 'YYYY-MM');
END;
$$ LANGUAGE plpgsql;

-- Function to reset monthly usage limits
CREATE OR REPLACE FUNCTION reset_monthly_usage()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.last_reset_month != get_current_month() THEN
    NEW.transforms_used_this_month = 0;
    NEW.rewrites_used_this_month = 0;
    NEW.ai_clarity_used_this_month = 0;
    NEW.last_reset_month = get_current_month();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_monthly_reset BEFORE UPDATE ON usage_limits FOR EACH ROW EXECUTE FUNCTION reset_monthly_usage();

-- =============================================
-- STORAGE BUCKETS (Run in Supabase Dashboard)
-- =============================================
-- Note: Create these buckets in Supabase Dashboard > Storage
--
-- 1. voice-recordings (for audio files)
--    - Public: No
--    - File size limit: 50MB
--    - Allowed MIME types: audio/m4a, audio/mp4, audio/mpeg
--
-- 2. user-avatars (for profile pictures)
--    - Public: Yes
--    - File size limit: 5MB
--    - Allowed MIME types: image/jpeg, image/png, image/webp
--
-- 3. exports (for exported files)
--    - Public: No
--    - File size limit: 100MB
-- =============================================

-- =============================================
-- INITIAL DATA / SEED DATA
-- =============================================

-- You can add any initial/seed data here if needed
-- Example: default folders, system notifications, etc.

-- =============================================
-- END OF SCHEMA
-- =============================================
