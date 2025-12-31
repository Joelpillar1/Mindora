import React, { useEffect, useCallback } from "react";
import { View, Text, Pressable, Dimensions, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";

const { width, height } = Dimensions.get("window");

// Elegant animated waveform visualization
const WaveformVisualization = () => {
  const bars = Array.from({ length: 32 });

  return (
    <View className="flex-row items-center justify-center" style={{ height: 120, gap: 4 }}>
      {bars.map((_, index) => (
        <WaveBar key={index} index={index} />
      ))}
    </View>
  );
};

const WaveBar = ({ index }: { index: number }) => {
  const barHeight = useSharedValue(20);

  useEffect(() => {
    const baseHeight = 20 + Math.sin(index * 0.5) * 30;
    const delay = index * 50;

    barHeight.value = withDelay(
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
  }, [index, barHeight]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: barHeight.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width: 3,
          backgroundColor: "#2C5F5F",
          borderRadius: 2,
          opacity: 0.6 + (index % 3) * 0.15,
        },
        animatedStyle,
      ]}
    />
  );
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function WelcomeOnboardingScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();

  const handleGetStarted = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate("OnboardingQuestions");
  }, [navigation]);

  return (
    <View className="flex-1 bg-background">
      {/* Background gradient */}
      <LinearGradient
        colors={["#FAF8F3", "#F5F1E8", "#EDE9E0"]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Welcome Screen */}
      <Animated.View
        entering={FadeIn.duration(800)}
        className="flex-1 px-8"
      >
        <View className="flex-1 items-center justify-center" style={{ marginTop: -40 }}>
          {/* Wordmark */}
          <Animated.View
            entering={FadeIn.delay(200).duration(800)}
            className="mb-8"
          >
            <Text
              className="text-6xl text-darkText tracking-tight"
              style={{ fontFamily: "HankenGrotesk_700Bold" }}
            >
              Mindora
            </Text>
          </Animated.View>

          {/* Waveform visualization */}
          <Animated.View
            entering={FadeIn.delay(600).duration(800)}
            className="mb-12"
          >
            <WaveformVisualization />
          </Animated.View>

          {/* Tagline */}
          <Animated.View
            entering={FadeIn.delay(1000).duration(800)}
            className="items-center"
          >
            <Text
              className="text-2xl text-darkText text-center leading-relaxed mb-4"
              style={{ fontFamily: "HankenGrotesk_500Medium" }}
            >
              Your thoughts deserve{"\n"}a place to breathe.
            </Text>
            <Text
              className="text-base text-lightText text-center"
              style={{ fontFamily: "HankenGrotesk_400Regular" }}
            >
              Capture everything. Miss nothing.
            </Text>
          </Animated.View>
        </View>

        {/* CTA Button */}
        <Animated.View
          entering={FadeIn.delay(1400).duration(600)}
          style={{ paddingBottom: insets.bottom + 40 }}
        >
          <Pressable
            onPress={handleGetStarted}
            style={{
              backgroundColor: "#2C5F5F",
              paddingVertical: 18,
              borderRadius: 16,
              shadowColor: "#2C5F5F",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.25,
              shadowRadius: 16,
            }}
          >
            <Text
              className="text-white text-center text-lg"
              style={{ fontFamily: "HankenGrotesk_600SemiBold" }}
            >
              Get Started
            </Text>
          </Pressable>
        </Animated.View>
      </Animated.View>
    </View>
  );
}
