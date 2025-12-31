import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";

// Check if Supabase is configured
export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

const SESSION_KEY = "supabase_session";

export interface SupabaseUser {
  id: string;
  email: string;
  user_metadata?: {
    full_name?: string;
    name?: string;
    avatar_url?: string;
    picture?: string;
  };
  app_metadata?: {
    provider?: string;
  };
}

export interface SupabaseSession {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  user: SupabaseUser;
}

interface AuthResponse {
  user: SupabaseUser | null;
  session: SupabaseSession | null;
  error?: { message: string };
}

// Storage helpers
async function getStoredSession(): Promise<SupabaseSession | null> {
  try {
    let data: string | null = null;
    if (Platform.OS === "web") {
      data = localStorage.getItem(SESSION_KEY);
    } else {
      data = await SecureStore.getItemAsync(SESSION_KEY);
    }
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

async function storeSession(session: SupabaseSession | null): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (session) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } else {
      if (session) {
        await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
      } else {
        await SecureStore.deleteItemAsync(SESSION_KEY);
      }
    }
  } catch {
    // Silently fail
  }
}

// Send OTP to email (magic link)
export async function sendOTP(
  email: string
): Promise<{ error?: { message: string } }> {
  if (!isSupabaseConfigured()) {
    return {
      error: { message: "Email authentication is not configured. Please use Skip to continue." },
    };
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        email,
        create_user: true,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        error: { message: data.error_description || data.msg || "Failed to send code" },
      };
    }

    return {};
  } catch (err) {
    return {
      error: { message: "Network error. Please try again." },
    };
  }
}

// Verify OTP code
export async function verifyOTP(
  email: string,
  token: string
): Promise<AuthResponse> {
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        email,
        token,
        type: "email",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        user: null,
        session: null,
        error: { message: data.error_description || data.msg || "Invalid code" },
      };
    }

    const session: SupabaseSession = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at,
      user: data.user,
    };

    await storeSession(session);

    return {
      user: data.user,
      session,
    };
  } catch (err) {
    return {
      user: null,
      session: null,
      error: { message: "Network error. Please try again." },
    };
  }
}

// Sign out
export async function signOut(): Promise<{ error?: { message: string } }> {
  try {
    const session = await getStoredSession();

    if (session?.access_token) {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${session.access_token}`,
        },
      });
    }

    await storeSession(null);
    return {};
  } catch {
    await storeSession(null);
    return {};
  }
}

// Get current session
export async function getSession(): Promise<SupabaseSession | null> {
  const session = await getStoredSession();

  if (!session) return null;

  // Check if session is expired
  if (session.expires_at && session.expires_at * 1000 < Date.now()) {
    // Try to refresh
    const refreshed = await refreshSession(session.refresh_token);
    return refreshed;
  }

  return session;
}

// Refresh session
export async function refreshSession(
  refreshToken: string
): Promise<SupabaseSession | null> {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      }
    );

    if (!response.ok) {
      await storeSession(null);
      return null;
    }

    const data = await response.json();

    const session: SupabaseSession = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at,
      user: data.user,
    };

    await storeSession(session);
    return session;
  } catch {
    await storeSession(null);
    return null;
  }
}

// Password reset
export async function resetPassword(
  email: string
): Promise<{ error?: { message: string } }> {
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/recover`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      const data = await response.json();
      return {
        error: { message: data.error_description || data.msg || "Password reset failed" },
      };
    }

    return {};
  } catch {
    return { error: { message: "Network error. Please try again." } };
  }
}

// Get Google OAuth URL for sign-in
export function getGoogleOAuthUrl(redirectUrl: string): string {
  const params = new URLSearchParams({
    provider: "google",
    redirect_to: redirectUrl,
  });

  return `${SUPABASE_URL}/auth/v1/authorize?${params.toString()}`;
}

// Exchange OAuth code for session (after redirect)
export async function exchangeCodeForSession(
  code: string
): Promise<AuthResponse> {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=authorization_code`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ code }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        user: null,
        session: null,
        error: { message: data.error_description || data.msg || "OAuth failed" },
      };
    }

    const session: SupabaseSession = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at,
      user: data.user,
    };

    await storeSession(session);

    return {
      user: data.user,
      session,
    };
  } catch {
    return {
      user: null,
      session: null,
      error: { message: "Network error. Please try again." },
    };
  }
}
