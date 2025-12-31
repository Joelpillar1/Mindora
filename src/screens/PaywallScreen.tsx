import React, { useEffect } from "react";
import { View, Text, Pressable, ScrollView, StatusBar, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSettingsStore } from "../state/settingsStore";

interface PaywallScreenProps {
  visible: boolean;
  onClose: () => void;
  trigger?: "transform" | "rewrite" | "recording" | "insights" | "general" | "dumps";
}

// Waveform bar component
const WaveBar = ({ index }: { index: number }) => {
  const height = useSharedValue(20);

  useEffect(() => {
    const baseHeight = 20 + Math.sin(index * 0.5) * 30;
    const delay = index * 50;

    height.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(baseHeight + 40, { duration: 600 + Math.random() * 400, easing: Easing.inOut(Easing.ease) }),
          withTiming(baseHeight, { duration: 600 + Math.random() * 400, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
  }, [index, height]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width: 3,
          backgroundColor: "#fff",
          borderRadius: 2,
          opacity: 0.6 + (index % 3) * 0.15,
        },
        animatedStyle,
      ]}
    />
  );
};

// Waveform visualization component
const WaveformVisualization = () => {
  const bars = Array.from({ length: 32 });

  return (
    <View className="flex-row items-center justify-center" style={{ height: 100, gap: 4 }}>
      {bars.map((_, index) => (
        <WaveBar key={index} index={index} />
      ))}
    </View>
  );
};

const FEATURES = [
  {
    icon: "mic",
    title: "Longer Recording",
    desc: "Record up to 20 minutes of voice notes",
  },
  {
    icon: "cloud-upload",
    title: "Audio Upload",
    desc: "Import voice memos and audio files (up to 20 min)",
  },
  {
    icon: "infinite",
    title: "Capture Thoughts Freely",
    desc: "Voice whenever inspiration hits",
  },
  {
    icon: "sparkles",
    title: "AI Rewriting",
    desc: "Transform your writing style with AI",
  },
  {
    icon: "color-wand",
    title: "Unlimited Transforms",
    desc: "Blog, Twitter, LinkedIn, Podcast & more",
  },
  {
    icon: "shield-checkmark",
    title: "Streak Freeze",
    desc: "Protect your streak on busy days",
  },
];

const TRIGGER_MESSAGES: Record<string, { title: string; subtitle: string }> = {
  transform: {
    title: "Unlock Content Creation",
    subtitle: "Transform your thoughts into polished content for any platform",
  },
  rewrite: {
    title: "Unlock AI Rewriting",
    subtitle: "Let AI refine your writing in any style you choose",
  },
  recording: {
    title: "Unlock Longer Recording",
    subtitle: "Record up to 20 minutes of voice notes",
  },
  insights: {
    title: "Unlock Deep Insights",
    subtitle: "Understand your mind with advanced analytics",
  },
  dumps: {
    title: "Unlimited Brain Dumps",
    subtitle: "Capture all your thoughts without monthly limits",
  },
  general: {
    title: "Unlock Your Full Potential",
    subtitle: "Get the most out of your brain dumps",
  },
};

export default function PaywallScreen({ visible, onClose, trigger = "general" }: PaywallScreenProps) {
  const insets = useSafeAreaInsets();
  const setUserTier = useSettingsStore((s) => s.setUserTier);

  const handleSubscribe = (plan: "monthly" | "yearly") => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setUserTier("pro");
    onClose();
  };

  const handleRestore = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  if (!visible) return null;

  const { title, subtitle } = TRIGGER_MESSAGES[trigger];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-primary">
        <StatusBar barStyle="light-content" />

        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          {/* Close Button */}
          <View
            className="absolute z-10"
            style={{ top: insets.top + 8, right: 16 }}
          >
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onClose();
              }}
              className="w-10 h-10 rounded-full items-center justify-center"
              style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
            >
              <Ionicons name="close" size={22} color="#fff" />
            </Pressable>
          </View>

          {/* Header */}
          <View style={{ paddingTop: insets.top + 50 }} className="px-6">
            {/* Waveform Animation */}
            <Animated.View
              entering={FadeIn.delay(100).duration(600)}
              className="self-center mb-8"
            >
              <WaveformVisualization />
            </Animated.View>

            {/* Action Words */}
            <Animated.View
              entering={FadeInDown.delay(200).duration(500)}
              className="self-center mb-6"
            >
              <Text
                className="text-white/60 text-lg text-center tracking-wider uppercase mb-2"
                style={{ letterSpacing: 3 }}
              >
                From scattered
              </Text>
              <Text
                className="text-white text-4xl text-center font-bold mb-1"
                style={{ lineHeight: 48 }}
              >
                To Structured.
              </Text>
              <View className="flex-row items-center justify-center mt-3 gap-2">
                <View
                  style={{ width: 24, height: 2, backgroundColor: "rgba(255,255,255,0.3)", borderRadius: 1 }}
                />
                <Text className="text-white/50 text-xs tracking-widest uppercase">
                  Just press record
                </Text>
                <View
                  style={{ width: 24, height: 2, backgroundColor: "rgba(255,255,255,0.3)", borderRadius: 1 }}
                />
              </View>
            </Animated.View>

            {/* Tagline */}
            <Animated.Text
              entering={FadeInDown.delay(300).duration(500)}
              className="text-white/60 text-base text-center mb-6 italic"
            >
              Your voice, transformed into clarity.
            </Animated.Text>

            {/* Pro Badge */}
            <Animated.View
              entering={FadeInDown.delay(400).duration(500)}
              className="self-center mb-4"
            >
              <View
                className="flex-row items-center px-5 py-2.5 rounded-full"
                style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
              >
                <Ionicons name="diamond" size={18} color="#fff" />
                <Text className="text-white font-bold text-sm ml-2 tracking-widest">
                  MINDORA PRO
                </Text>
              </View>
            </Animated.View>

            {/* Title */}
            <Animated.Text
              entering={FadeInDown.delay(500).duration(500)}
              className="text-white text-[32px] font-bold text-center mb-3"
              style={{ lineHeight: 40 }}
            >
              {title}
            </Animated.Text>

            {/* Subtitle */}
            <Animated.Text
              entering={FadeInDown.delay(600).duration(500)}
              className="text-white/70 text-base text-center mb-8 px-4"
              style={{ lineHeight: 24 }}
            >
              {subtitle}
            </Animated.Text>
          </View>

          {/* Features Grid */}
          <View className="px-6 mb-8">
            {FEATURES.map((feature, index) => (
              <Animated.View
                key={feature.title}
                entering={FadeInDown.delay(700 + index * 80).duration(500)}
                className="flex-row items-center mb-4 p-4 rounded-2xl"
                style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
              >
                <View
                  className="w-12 h-12 rounded-xl items-center justify-center mr-4"
                  style={{ backgroundColor: "rgba(255,255,255,0.15)" }}
                >
                  <Ionicons name={feature.icon as any} size={22} color="#fff" />
                </View>
                <View className="flex-1">
                  <Text className="text-white font-semibold text-[15px] mb-0.5">
                    {feature.title}
                  </Text>
                  <Text className="text-white/60 text-[13px]">{feature.desc}</Text>
                </View>
                <Ionicons name="checkmark-circle" size={22} color="#fff" />
              </Animated.View>
            ))}
          </View>

          {/* Pricing Cards */}
          <View className="px-6 mb-6">
            {/* Yearly - Best Value */}
            <Animated.View entering={FadeInUp.delay(900).duration(500)}>
              <Pressable
                onPress={() => handleSubscribe("yearly")}
                className="rounded-3xl p-5 mb-4"
                style={{ backgroundColor: "#fff" }}
              >
                {/* Best Value Badge */}
                <View
                  className="absolute -top-0 -right-0 px-4 py-1.5 rounded-bl-2xl rounded-tr-3xl"
                  style={{ backgroundColor: "#FFD700" }}
                >
                  <Text className="text-[10px] font-bold text-black tracking-wider">
                    BEST VALUE
                  </Text>
                </View>

                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-primary/70 text-sm font-medium mb-1">
                      Yearly
                    </Text>
                    <View className="flex-row items-baseline">
                      <Text className="text-primary text-4xl font-bold">$79.99</Text>
                      <Text className="text-primary/50 text-sm ml-2">/year</Text>
                    </View>
                    <View className="flex-row items-center mt-2">
                      <Text className="text-primary/40 text-sm line-through mr-2">
                        $119.88
                      </Text>
                      <View className="bg-green-500/20 px-2 py-0.5 rounded-full">
                        <Text className="text-green-600 text-xs font-semibold">
                          Save 33%
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View className="items-center">
                    <Text className="text-primary/60 text-xs mb-1">Just</Text>
                    <Text className="text-primary text-xl font-bold">$6.67</Text>
                    <Text className="text-primary/60 text-xs">/month</Text>
                  </View>
                </View>
              </Pressable>
            </Animated.View>

            {/* Monthly */}
            <Animated.View entering={FadeInUp.delay(1000).duration(500)}>
              <Pressable
                onPress={() => handleSubscribe("monthly")}
                className="rounded-2xl p-5"
                style={{ backgroundColor: "rgba(255,255,255,0.15)" }}
              >
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-white/70 text-sm font-medium mb-1">Monthly</Text>
                    <View className="flex-row items-baseline">
                      <Text className="text-white text-2xl font-bold">$9.99</Text>
                      <Text className="text-white/50 text-sm ml-2">/month</Text>
                    </View>
                  </View>
                  <View className="w-10 h-10 rounded-full items-center justify-center bg-white/20">
                    <Ionicons name="chevron-forward" size={20} color="#fff" />
                  </View>
                </View>
              </Pressable>
            </Animated.View>
          </View>

          {/* Trust Elements */}
          <Animated.View entering={FadeIn.delay(1100).duration(500)} className="px-6 mb-6">
            <View className="flex-row items-center justify-center mb-4">
              <View className="flex-row items-center mr-6">
                <Ionicons name="shield-checkmark" size={16} color="rgba(255,255,255,0.5)" />
                <Text className="text-white/50 text-xs ml-1.5">Secure Payment</Text>
              </View>
              <View className="flex-row items-center">
                <Ionicons name="refresh" size={16} color="rgba(255,255,255,0.5)" />
                <Text className="text-white/50 text-xs ml-1.5">Cancel Anytime</Text>
              </View>
            </View>

            {/* Restore */}
            <Pressable onPress={handleRestore} className="items-center py-2">
              <Text className="text-white/50 text-sm underline">Restore Purchases</Text>
            </Pressable>
          </Animated.View>

          {/* Terms */}
          <Animated.View entering={FadeIn.delay(1200).duration(500)} className="px-8">
            <Text className="text-white/40 text-[10px] text-center leading-4">
              By subscribing, you agree to our Terms of Service and Privacy Policy.
              Subscription automatically renews unless cancelled at least 24 hours before
              the end of the current period. Manage subscriptions in Account Settings.
            </Text>
          </Animated.View>
        </ScrollView>
      </View>
    </Modal>
  );
}
