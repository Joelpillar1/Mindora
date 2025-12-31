import React, { useState, useEffect } from "react";
import { View, Text, Pressable, Image, Dimensions, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { useSettingsStore } from "../state/settingsStore";
import * as Haptics from "expo-haptics";
import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";
import Animated, { FadeIn, FadeInDown, FadeInUp } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { getGoogleOAuthUrl, exchangeCodeForSession, isSupabaseConfigured } from "../api/supabase";

type SignInScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Required for expo-auth-session
WebBrowser.maybeCompleteAuthSession();

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<SignInScreenNavigationProp>();
  const [googlePressed, setGooglePressed] = useState(false);
  const [emailPressed, setEmailPressed] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = useSettingsStore((s) => s.signIn);
  const supabaseConfigured = isSupabaseConfigured();

  // Get the redirect URL for OAuth
  const redirectUrl = AuthSession.makeRedirectUri({
    scheme: "mindora",
    path: "auth/callback",
  });

  const handleGooglePress = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setError(null);
    setGoogleLoading(true);

    try {
      // Get the OAuth URL from Supabase
      const authUrl = getGoogleOAuthUrl(redirectUrl);

      // Open the browser for Google OAuth
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);

      if (result.type === "success" && result.url) {
        // Supabase returns tokens in the URL hash fragment (after #)
        // Parse both query params and hash fragment
        const url = new URL(result.url);

        // Check query params first (for code flow)
        let code = url.searchParams.get("code");

        // If no code in query, check hash fragment (implicit flow)
        if (!code && url.hash) {
          const hashParams = new URLSearchParams(url.hash.substring(1));
          const accessToken = hashParams.get("access_token");
          const refreshToken = hashParams.get("refresh_token");

          if (accessToken) {
            // We have tokens directly from the hash - fetch user info
            const userResponse = await fetch(
              `${process.env.EXPO_PUBLIC_SUPABASE_URL}/auth/v1/user`,
              {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
                },
              }
            );

            if (userResponse.ok) {
              const user = await userResponse.json();
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

              const userName =
                user.user_metadata?.full_name ||
                user.user_metadata?.name ||
                user.email?.split("@")[0] || "User";

              const photoUrl =
                user.user_metadata?.avatar_url ||
                user.user_metadata?.picture;

              signIn({
                id: user.id,
                email: user.email,
                name: userName,
                photoUrl,
                provider: "google",
              });

              navigation.reset({
                index: 0,
                routes: [{ name: "Home" }],
              });
              return;
            }
          }
        }

        if (code) {
          // Exchange the code for a session
          const authResult = await exchangeCodeForSession(code);

          if (authResult.error) {
            setError(authResult.error.message);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          } else if (authResult.user && authResult.session) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

            const userName =
              authResult.user.user_metadata?.full_name ||
              authResult.user.user_metadata?.name ||
              authResult.user.email.split("@")[0];

            const photoUrl =
              authResult.user.user_metadata?.avatar_url ||
              authResult.user.user_metadata?.picture;

            signIn({
              id: authResult.user.id,
              email: authResult.user.email,
              name: userName,
              photoUrl,
              provider: "google",
            });

            navigation.reset({
              index: 0,
              routes: [{ name: "Home" }],
            });
          }
        } else {
          // Log the URL for debugging
          console.log("OAuth callback URL:", result.url);
          setError("No authorization code received");
        }
      } else if (result.type === "cancel") {
        // User cancelled - no error needed
      }
    } catch (err) {
      console.log("Google sign-in error:", err);
      setError("Failed to sign in with Google");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("EmailAuth");
  };

  return (
    <View className="flex-1 bg-background">
      {/* Subtle gradient overlay at top */}
      <LinearGradient
        colors={["rgba(44, 95, 95, 0.03)", "transparent"]}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 400,
        }}
      />

      <View
        className="flex-1"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <View className="flex-1 px-8">
          {/* Logo & Brand */}
          <Animated.View
            entering={FadeIn.duration(600).delay(100)}
            className="flex-row items-center justify-center pt-16 mb-4"
          >
            {/* App Logo - Squircle with waveform matching the app icon */}
            <View
              className="items-center justify-center mr-3"
              style={{
                width: 56,
                height: 56,
                backgroundColor: "#2C5F5F",
                borderRadius: 14,
              }}
            >
              {/* Waveform bars - 6 bars matching the logo pattern */}
              <View className="flex-row items-center" style={{ gap: 2.5 }}>
                {[
                  { height: 12, offset: 0 },
                  { height: 20, offset: -2 },
                  { height: 16, offset: 0 },
                  { height: 24, offset: -1 },
                  { height: 18, offset: 1 },
                  { height: 12, offset: 2 },
                ].map((bar, index) => (
                  <View
                    key={index}
                    style={{
                      width: 4,
                      height: bar.height,
                      backgroundColor: "#F5F1E8",
                      borderRadius: 2,
                      marginTop: bar.offset,
                    }}
                  />
                ))}
              </View>
            </View>
            <Text
              className="text-2xl font-bold text-[#1a1a2e]"
              style={{ letterSpacing: -0.5 }}
            >
              Mindora
            </Text>
          </Animated.View>

          {/* Main Headline */}
          <Animated.View
            entering={FadeInDown.duration(700).delay(300)}
            className="items-center mt-12 mb-8"
          >
            <Text
              className="text-[42px] font-bold text-[#1a1a2e] text-center leading-[50px]"
              style={{ letterSpacing: -1 }}
            >
              Turn messy{"\n"}thoughts into{"\n"}
              <Text style={{ fontStyle: "italic", color: "#2C5F5F" }}>clarity.</Text>
            </Text>
          </Animated.View>

          {/* Subheadline */}
          <Animated.View
            entering={FadeInDown.duration(600).delay(500)}
            className="items-center mb-12"
          >
            <Text className="text-lg text-[#666] text-center leading-7 px-4">
              Mindora transforms your voice into{"\n"}organized thoughts you can actually use.
            </Text>
          </Animated.View>

          {/* Trust indicators */}
          <Animated.View
            entering={FadeIn.duration(600).delay(700)}
            className="flex-row justify-center items-center mb-16"
          >
            {["Private", "AI-Powered", "Effortless"].map((item, index) => (
              <React.Fragment key={item}>
                <Text className="text-sm text-[#999] font-medium">{item}</Text>
                {index < 2 && (
                  <View className="w-1 h-1 rounded-full bg-[#ccc] mx-3" />
                )}
              </React.Fragment>
            ))}
          </Animated.View>

          {/* Spacer */}
          <View className="flex-1" />

          {/* Error Message */}
          {error && (
            <Animated.View
              entering={FadeIn.duration(200)}
              className="bg-red-50 rounded-xl p-4 mb-4"
            >
              <Text className="text-red-600 text-sm text-center">{error}</Text>
            </Animated.View>
          )}

          {/* CTA Buttons */}
          <Animated.View
            entering={FadeInUp.duration(600).delay(800)}
            className="w-full pb-4"
          >
            {/* Primary CTA - Google */}
            <Pressable
              onPress={handleGooglePress}
              onPressIn={() => setGooglePressed(true)}
              onPressOut={() => setGooglePressed(false)}
              disabled={googleLoading}
              style={{
                backgroundColor: "#2C5F5F",
                borderRadius: 28,
                paddingVertical: 18,
                paddingHorizontal: 32,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 12,
                transform: [{ scale: googlePressed ? 0.98 : 1 }],
                shadowColor: "#2C5F5F",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
                elevation: 8,
                opacity: googleLoading ? 0.7 : 1,
              }}
            >
              {googleLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <View
                    className="w-6 h-6 rounded-full bg-white items-center justify-center mr-3"
                  >
                    <Image
                      source={{ uri: "https://www.google.com/favicon.ico" }}
                      style={{ width: 14, height: 14 }}
                    />
                  </View>
                  <Text className="text-lg font-semibold text-white">
                    Continue with Google
                  </Text>
                </>
              )}
            </Pressable>

            {/* Secondary CTA - Email */}
            <Pressable
              onPress={handleEmailPress}
              onPressIn={() => setEmailPressed(true)}
              onPressOut={() => setEmailPressed(false)}
              disabled={googleLoading}
              style={{
                backgroundColor: "transparent",
                borderRadius: 28,
                paddingVertical: 18,
                paddingHorizontal: 32,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 12,
                borderWidth: 1.5,
                borderColor: "#E0E0E0",
                transform: [{ scale: emailPressed ? 0.98 : 1 }],
                opacity: googleLoading ? 0.5 : 1,
              }}
            >
              <Ionicons name="mail-outline" size={20} color="#1a1a2e" style={{ marginRight: 10 }} />
              <Text className="text-lg font-semibold text-[#1a1a2e]">
                Continue with Email
              </Text>
            </Pressable>

            {/* Terms */}
            <Text className="text-xs text-[#bbb] text-center mt-6 mb-2 leading-5">
              By continuing, you agree to our{" "}
              <Text className="text-[#999] underline">Terms</Text> and{" "}
              <Text className="text-[#999] underline">Privacy Policy</Text>
            </Text>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}
