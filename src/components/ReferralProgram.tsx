import React, { useState } from "react";
import { View, Text, Pressable, TextInput, Share, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useStreakStore } from "../state/streakStore";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface ReferralProgramProps {
  onClose: () => void;
}

export default function ReferralProgram({ onClose }: ReferralProgramProps) {
  const referralCode = useStreakStore((s) => s.referralCode);
  const referrals = useStreakStore((s) => s.referrals);
  const freeMonthsEarned = useStreakStore((s) => s.freeMonthsEarned);
  const generateReferralCode = useStreakStore((s) => s.generateReferralCode);
  const addReferral = useStreakStore((s) => s.addReferral);

  const [email, setEmail] = useState("");
  const [copied, setCopied] = useState(false);
  const [inviteSent, setInviteSent] = useState(false);

  // Generate code if not exists
  React.useEffect(() => {
    if (!referralCode) {
      generateReferralCode();
    }
  }, []);

  const code = referralCode || generateReferralCode();
  const referralLink = `https://braindump.app/invite/${code}`;

  const completedReferrals = referrals.filter((r) => r.status === "completed").length;
  const pendingReferrals = referrals.filter((r) => r.status === "pending").length;

  const handleCopyCode = async () => {
    await Clipboard.setStringAsync(code);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLink = async () => {
    await Clipboard.setStringAsync(referralLink);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await Share.share({
        message: `Hey! I've been using Mindora to clear my mind and organize my thoughts. Use my code ${code} to get 1 month free! ${referralLink}`,
      });
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  const handleSendInvite = () => {
    if (email && email.includes("@")) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      addReferral(email);
      setEmail("");
      setInviteSent(true);
      setTimeout(() => setInviteSent(false), 3000);
    }
  };

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      className="absolute inset-0 bg-black/60 justify-end"
    >
      <Pressable className="flex-1" onPress={onClose} />

      <Animated.View
        entering={FadeInDown.springify().damping(20)}
        className="bg-background rounded-t-3xl"
        style={{ maxHeight: "90%" }}
      >
        {/* Handle */}
        <View className="w-10 h-1 bg-gray-300 rounded-full self-center mt-3 mb-2" />

        {/* Header */}
        <View className="px-6 pt-2 pb-4 border-b border-gray-200">
          <View className="flex-row items-center justify-between">
            <Text className="text-2xl font-bold text-darkText">Refer Friends</Text>
            <Pressable
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
            >
              <Ionicons name="close" size={20} color="#6B6B6B" />
            </Pressable>
          </View>
          <Text className="text-base text-lightText mt-1">
            Give a month, get a month free
          </Text>
        </View>

        {/* Content */}
        <View className="px-6 py-6">
          {/* Reward Banner */}
          <View className="rounded-2xl overflow-hidden mb-6">
            <LinearGradient
              colors={["#2C5F5F", "#1E4545"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ padding: 20 }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-white text-lg font-bold mb-1">
                    {freeMonthsEarned} Month{freeMonthsEarned !== 1 ? "s" : ""} Earned
                  </Text>
                  <Text className="text-white/70 text-sm">
                    {completedReferrals} friend{completedReferrals !== 1 ? "s" : ""} joined
                    {pendingReferrals > 0 && ` • ${pendingReferrals} pending`}
                  </Text>
                </View>
                <View className="w-16 h-16 rounded-full bg-white/20 items-center justify-center">
                  <Ionicons name="gift" size={32} color="white" />
                </View>
              </View>
            </LinearGradient>
          </View>

          {/* Your Referral Code */}
          <View className="bg-card rounded-2xl p-5 border border-primary/10 mb-4">
            <Text className="text-sm text-lightText mb-3">Your Referral Code</Text>
            <View className="flex-row items-center justify-between bg-background rounded-xl p-4">
              <Text className="text-2xl font-bold text-primary tracking-widest">
                {code}
              </Text>
              <Pressable
                onPress={handleCopyCode}
                className={`px-4 py-2 rounded-xl ${copied ? "bg-green-500" : "bg-primary"}`}
              >
                <View className="flex-row items-center">
                  <Ionicons
                    name={copied ? "checkmark" : "copy-outline"}
                    size={16}
                    color="white"
                  />
                  <Text className="text-white font-semibold ml-1.5">
                    {copied ? "Copied" : "Copy"}
                  </Text>
                </View>
              </Pressable>
            </View>
          </View>

          {/* Share Options */}
          <View className="flex-row space-x-3 mb-6">
            <Pressable
              onPress={handleShare}
              className="flex-1 bg-primary py-4 rounded-2xl items-center mr-2"
            >
              <View className="flex-row items-center">
                <Ionicons name="share-social" size={20} color="white" />
                <Text className="text-white font-semibold text-base ml-2">Share Link</Text>
              </View>
            </Pressable>
            <Pressable
              onPress={handleCopyLink}
              className="flex-1 bg-card border border-primary py-4 rounded-2xl items-center ml-2"
            >
              <View className="flex-row items-center">
                <Ionicons name="link" size={20} color="#2C5F5F" />
                <Text className="text-primary font-semibold text-base ml-2">Copy Link</Text>
              </View>
            </Pressable>
          </View>

          {/* Send Invite by Email */}
          <View className="bg-card rounded-2xl p-5 border border-primary/10 mb-6">
            <Text className="text-base font-semibold text-darkText mb-3">
              Send Invite via Email
            </Text>
            <View className="flex-row items-center">
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="friend@email.com"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
                className="flex-1 bg-background rounded-xl px-4 py-3 text-base text-darkText mr-3"
              />
              <Pressable
                onPress={handleSendInvite}
                disabled={!email || !email.includes("@")}
                className={`w-12 h-12 rounded-xl items-center justify-center ${
                  email && email.includes("@") ? "bg-primary" : "bg-gray-200"
                }`}
              >
                <Ionicons
                  name="send"
                  size={20}
                  color={email && email.includes("@") ? "white" : "#9CA3AF"}
                />
              </Pressable>
            </View>
            {inviteSent && (
              <Animated.View entering={FadeIn.duration(200)} className="mt-3">
                <View className="flex-row items-center">
                  <Ionicons name="checkmark-circle" size={16} color="#22C55E" />
                  <Text className="text-green-500 text-sm ml-1">Invite sent!</Text>
                </View>
              </Animated.View>
            )}
          </View>

          {/* How It Works */}
          <View className="bg-gray-50 rounded-2xl p-5">
            <Text className="text-base font-semibold text-darkText mb-4">How It Works</Text>

            <View className="flex-row items-start mb-4">
              <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center mr-3">
                <Text className="text-primary font-bold">1</Text>
              </View>
              <View className="flex-1">
                <Text className="text-sm font-medium text-darkText">Share your code</Text>
                <Text className="text-xs text-lightText">Send to friends who&apos;d love Mindora</Text>
              </View>
            </View>

            <View className="flex-row items-start mb-4">
              <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center mr-3">
                <Text className="text-primary font-bold">2</Text>
              </View>
              <View className="flex-1">
                <Text className="text-sm font-medium text-darkText">They sign up</Text>
                <Text className="text-xs text-lightText">Your friend gets 1 month of Pro free</Text>
              </View>
            </View>

            <View className="flex-row items-start">
              <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center mr-3">
                <Text className="text-primary font-bold">3</Text>
              </View>
              <View className="flex-1">
                <Text className="text-sm font-medium text-darkText">You get rewarded</Text>
                <Text className="text-xs text-lightText">You earn 1 month of Pro free too!</Text>
              </View>
            </View>
          </View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}
