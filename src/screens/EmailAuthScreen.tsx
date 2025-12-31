import React, { useState, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { useSettingsStore } from "../state/settingsStore";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { sendOTP, verifyOTP, isSupabaseConfigured } from "../api/supabase";

type EmailAuthScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

type AuthStep = "email" | "otp";

export default function EmailAuthScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<EmailAuthScreenNavigationProp>();

  const [step, setStep] = useState<AuthStep>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const otpRefs = useRef<(TextInput | null)[]>([]);

  const signIn = useSettingsStore((s) => s.signIn);
  const supabaseConfigured = isSupabaseConfigured();

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSendOTP = async () => {
    setError(null);

    if (!email.trim()) {
      setError("Please enter your email");
      return;
    }

    if (!validateEmail(email)) {
      setError("Please enter a valid email");
      return;
    }

    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const result = await sendOTP(email);

    setLoading(false);

    if (result.error) {
      setError(result.error.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStep("otp");
      // Focus first OTP input
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    }
  };

  const handleOTPChange = (value: string, index: number) => {
    // Only allow numbers
    const cleanValue = value.replace(/[^0-9]/g, "");

    if (cleanValue.length <= 1) {
      const newOtp = [...otp];
      newOtp[index] = cleanValue;
      setOtp(newOtp);

      // Auto-focus next input
      if (cleanValue && index < 5) {
        otpRefs.current[index + 1]?.focus();
      }

      // Auto-submit when all fields are filled
      if (cleanValue && index === 5) {
        const fullOtp = [...newOtp].join("");
        if (fullOtp.length === 6) {
          handleVerifyOTP(fullOtp);
        }
      }
    }
  };

  const handleOTPKeyPress = (key: string, index: number) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async (otpCode?: string) => {
    setError(null);

    const code = otpCode || otp.join("");

    if (code.length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }

    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const result = await verifyOTP(email, code);

    setLoading(false);

    if (result.error) {
      setError(result.error.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      // Clear OTP on error
      setOtp(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
      return;
    }

    if (result.user && result.session) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      const userName =
        result.user.user_metadata?.full_name ||
        result.user.user_metadata?.name ||
        email.split("@")[0];

      signIn({
        id: result.user.id,
        email: result.user.email,
        name: userName,
        provider: "email",
      });

      navigation.reset({
        index: 0,
        routes: [{ name: "Home" }],
      });
    }
  };

  const handleResendOTP = async () => {
    setError(null);
    setOtp(["", "", "", "", "", ""]);
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const result = await sendOTP(email);

    setLoading(false);

    if (result.error) {
      setError(result.error.message);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      otpRefs.current[0]?.focus();
    }
  };

  return (
    <View className="flex-1 bg-[#F5F1E8]">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            className="flex-1 px-6"
            style={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }}
          >
            {/* Back Button */}
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                if (step === "otp") {
                  setStep("email");
                  setOtp(["", "", "", "", "", ""]);
                  setError(null);
                } else {
                  navigation.goBack();
                }
              }}
              className="w-10 h-10 rounded-full bg-white items-center justify-center mb-8"
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
              }}
            >
              <Ionicons name="arrow-back" size={20} color="#1a1a2e" />
            </Pressable>

            {step === "email" ? (
              <>
                {/* Email Step */}
                <Animated.View entering={FadeIn.duration(500)}>
                  <Text
                    className="text-3xl font-bold text-[#1a1a2e] mb-2"
                    style={{ letterSpacing: -0.5 }}
                  >
                    Enter your email
                  </Text>
                  <Text className="text-base text-[#666] mb-8">
                    {"We'll send you a verification code"}
                  </Text>
                </Animated.View>

                <Animated.View entering={FadeInDown.duration(500).delay(100)}>
                  {/* Email Input */}
                  <View className="mb-6">
                    <Text className="text-sm font-medium text-[#666] mb-2">Email</Text>
                    <View
                      className="flex-row items-center bg-white rounded-2xl px-4"
                      style={{
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.03,
                        shadowRadius: 8,
                      }}
                    >
                      <Ionicons name="mail-outline" size={20} color="#999" />
                      <TextInput
                        className="flex-1 py-4 px-3 text-base text-[#1a1a2e]"
                        placeholder="your@email.com"
                        placeholderTextColor="#bbb"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                      />
                    </View>
                  </View>

                  {/* Error Message */}
                  {error && (
                    <Animated.View
                      entering={FadeIn.duration(200)}
                      className="bg-red-50 rounded-xl p-4 mb-4"
                    >
                      <Text className="text-red-600 text-sm text-center">{error}</Text>
                    </Animated.View>
                  )}

                  {/* Continue Button */}
                  <Pressable
                    onPress={handleSendOTP}
                    disabled={loading}
                    style={{
                      backgroundColor: "#2C5F5F",
                      borderRadius: 28,
                      paddingVertical: 18,
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: loading ? 0.7 : 1,
                      shadowColor: "#2C5F5F",
                      shadowOffset: { width: 0, height: 8 },
                      shadowOpacity: 0.3,
                      shadowRadius: 16,
                      elevation: 8,
                    }}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text className="text-lg font-semibold text-white">Continue</Text>
                    )}
                  </Pressable>
                </Animated.View>
              </>
            ) : (
              <>
                {/* OTP Step */}
                <Animated.View entering={FadeIn.duration(500)}>
                  <Text
                    className="text-3xl font-bold text-[#1a1a2e] mb-2"
                    style={{ letterSpacing: -0.5 }}
                  >
                    Check your email
                  </Text>
                  <Text className="text-base text-[#666] mb-2">
                    Enter the 6-digit code sent to
                  </Text>
                  <Text className="text-base font-semibold text-[#2C5F5F] mb-8">
                    {email}
                  </Text>
                </Animated.View>

                <Animated.View entering={FadeInDown.duration(500).delay(100)}>
                  {/* OTP Input */}
                  <View className="flex-row justify-between mb-6">
                    {otp.map((digit, index) => (
                      <TextInput
                        key={index}
                        ref={(ref) => {
                          otpRefs.current[index] = ref;
                        }}
                        className="w-12 h-14 bg-white rounded-xl text-center text-2xl font-bold text-[#1a1a2e]"
                        style={{
                          shadowColor: "#000",
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.03,
                          shadowRadius: 8,
                        }}
                        value={digit}
                        onChangeText={(value) => handleOTPChange(value, index)}
                        onKeyPress={({ nativeEvent }) =>
                          handleOTPKeyPress(nativeEvent.key, index)
                        }
                        keyboardType="number-pad"
                        maxLength={1}
                        selectTextOnFocus
                      />
                    ))}
                  </View>

                  {/* Error Message */}
                  {error && (
                    <Animated.View
                      entering={FadeIn.duration(200)}
                      className="bg-red-50 rounded-xl p-4 mb-4"
                    >
                      <Text className="text-red-600 text-sm text-center">{error}</Text>
                    </Animated.View>
                  )}

                  {/* Verify Button */}
                  <Pressable
                    onPress={() => handleVerifyOTP()}
                    disabled={loading || otp.join("").length !== 6}
                    style={{
                      backgroundColor: "#2C5F5F",
                      borderRadius: 28,
                      paddingVertical: 18,
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: loading || otp.join("").length !== 6 ? 0.7 : 1,
                      shadowColor: "#2C5F5F",
                      shadowOffset: { width: 0, height: 8 },
                      shadowOpacity: 0.3,
                      shadowRadius: 16,
                      elevation: 8,
                    }}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text className="text-lg font-semibold text-white">Verify</Text>
                    )}
                  </Pressable>

                  {/* Resend Code */}
                  <View className="flex-row justify-center mt-6">
                    <Text className="text-[#666]">{"Didn't receive the code? "}</Text>
                    <Pressable onPress={handleResendOTP} disabled={loading}>
                      <Text className="text-[#2C5F5F] font-semibold">Resend</Text>
                    </Pressable>
                  </View>
                </Animated.View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
