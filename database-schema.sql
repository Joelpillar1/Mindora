-- =============================================
-- BRAINDUMP SUPABASE DATABASE SCHEMA
-- =============================================
-- Run this entire file in your Supabase SQL Editor
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================
-- USERS TABLE
-- =====================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  photo_url TEXT,
  provider TEXT NOT NULL DEFAULT 'email' CHECK (provider IN ('google', 'email', 'none')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- USER SETTINGS TABLE
-- =====================
CREATE TABLE user_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  face_id_enabled BOOLEAN DEFAULT TRUE,
  icloud_backup_enabled BOOLEAN DEFAULT FALSE,
  theme TEXT DEFAULT 'calm' CHECK (theme IN ('light', 'dark', 'calm')),
  notification_time TEXT DEFAULT 'off' CHECK (notification_time IN ('morning', 'night', 'off')),
  user_tier TEXT DEFAULT 'free' CHECK (user_tier IN ('free', 'pro')),
  input_language TEXT DEFAULT 'en',
  output_language TEXT DEFAULT 'en',
  writing_style TEXT DEFAULT 'casual' CHECK (writing_style IN ('casual', 'professional', 'creative', 'concise', 'detailed')),
  rewrite_level TEXT DEFAULT 'moderate' CHECK (rewrite_level IN ('minimal', 'moderate', 'extensive')),
  onboarding_goal TEXT,
  onboarding_challenge TEXT,
  onboarding_usage_time TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- USAGE LIMITS TABLE
-- =====================
CREATE TABLE usage_limits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  transforms_used_this_month INTEGER DEFAULT 0,
  total_recordings INTEGER DEFAULT 0,
  last_reset_month TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- FOLDERS TABLE
-- =====================
CREATE TABLE folders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- DUMPS TABLE
-- =====================
CREATE TABLE dumps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  folder_id UUID REFERENCES folders(id) ON DELETE SET NULL,
  text TEXT NOT NULL,
  raw_transcript TEXT,
  heading TEXT,
  mood TEXT CHECK (mood IN ('😊', '😢', '😠', '😰', '🤔', '😴', '😌', '🥳', '😔', '😤', '🙂', '😐')),
  category TEXT CHECK (category IN ('Idea', 'Task', 'Emotion', 'Reminder', 'Random')),
  ai_summary TEXT,
  ai_suggestion TEXT,
  voice_url TEXT,
  resolved BOOLEAN DEFAULT FALSE,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- STREAKS TABLE
-- =====================
CREATE TABLE streaks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_dump_date DATE,
  total_dumps INTEGER DEFAULT 0,
  unlocked_milestones INTEGER[] DEFAULT '{}',
  last_milestone_seen INTEGER,
  notification_enabled BOOLEAN DEFAULT FALSE,
  notification_time TEXT DEFAULT '09:00',
  last_notification_date DATE,
  streak_freeze_available BOOLEAN DEFAULT FALSE,
  last_streak_freeze_used DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- REFERRALS TABLE
-- =====================
CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  referral_code TEXT UNIQUE NOT NULL,
  referred_email TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- DAILY PROMPTS TABLE
-- =====================
CREATE TABLE daily_prompts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  prompt_text TEXT NOT NULL,
  category TEXT NOT NULL,
  prompt_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- INDEXES FOR PERFORMANCE
-- =====================
CREATE INDEX idx_dumps_user_id ON dumps(user_id);
CREATE INDEX idx_dumps_folder_id ON dumps(folder_id);
CREATE INDEX idx_dumps_created_at ON dumps(created_at DESC);
CREATE INDEX idx_folders_user_id ON folders(user_id);
CREATE INDEX idx_referrals_user_id ON referrals(user_id);
CREATE INDEX idx_referrals_code ON referrals(referral_code);
CREATE INDEX idx_daily_prompts_user_date ON daily_prompts(user_id, prompt_date);

-- =====================
-- ROW LEVEL SECURITY
-- =====================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE dumps ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_prompts ENABLE ROW LEVEL SECURITY;

-- Users can only access their own data
CREATE POLICY "Users can view own data" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own data" ON users FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can view own settings" ON user_settings FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can view own usage" ON usage_limits FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own folders" ON folders FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own dumps" ON dumps FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own streaks" ON streaks FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own referrals" ON referrals FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own prompts" ON daily_prompts FOR ALL USING (auth.uid() = user_id);

-- =====================
-- UPDATED_AT TRIGGER
-- =====================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_usage_limits_updated_at BEFORE UPDATE ON usage_limits FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_dumps_updated_at BEFORE UPDATE ON dumps FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_streaks_updated_at BEFORE UPDATE ON streaks FOR EACH ROW EXECUTE FUNCTION update_updated_at();
