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
  withSpring,
  withSequence,
  withDelay,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
          backgroundColor: "#2C5F5F",
          borderRadius: 2,
          opacity: 0.6 + (index % 3) * 0.15,
        },
        animatedStyle,
      ]}
    />
  );
};

// Elegant circular pulse animation
const PulseCircle = () => {
  const scale1 = useSharedValue(1);
  const scale2 = useSharedValue(1);
  const scale3 = useSharedValue(1);
  const opacity1 = useSharedValue(0.4);
  const opacity2 = useSharedValue(0.3);
  const opacity3 = useSharedValue(0.2);

  useEffect(() => {
    // Outer ring
    scale1.value = withRepeat(
      withSequence(
        withTiming(1.8, { duration: 2000, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 0 })
      ),
      -1,
      false
    );
    opacity1.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 2000, easing: Easing.out(Easing.ease) }),
        withTiming(0.4, { duration: 0 })
      ),
      -1,
      false
    );

    // Middle ring
    scale2.value = withDelay(
      600,
      withRepeat(
        withSequence(
          withTiming(1.8, { duration: 2000, easing: Easing.out(Easing.ease) }),
          withTiming(1, { duration: 0 })
        ),
        -1,
        false
      )
    );
    opacity2.value = withDelay(
      600,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 2000, easing: Easing.out(Easing.ease) }),
          withTiming(0.3, { duration: 0 })
        ),
        -1,
        false
      )
    );

    // Inner ring
    scale3.value = withDelay(
      1200,
      withRepeat(
        withSequence(
          withTiming(1.8, { duration: 2000, easing: Easing.out(Easing.ease) }),
          withTiming(1, { duration: 0 })
        ),
        -1,
        false
      )
    );
    opacity3.value = withDelay(
      1200,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 2000, easing: Easing.out(Easing.ease) }),
          withTiming(0.2, { duration: 0 })
        ),
        -1,
        false
      )
    );
  }, []);

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: scale1.value }],
    opacity: opacity1.value,
  }));

  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: scale2.value }],
    opacity: opacity2.value,
  }));

  const ring3Style = useAnimatedStyle(() => ({
    transform: [{ scale: scale3.value }],
    opacity: opacity3.value,
  }));

  return (
    <View className="items-center justify-center" style={{ width: 200, height: 200 }}>
      <Animated.View
        style={[
          {
            position: "absolute",
            width: 180,
            height: 180,
            borderRadius: 90,
            borderWidth: 1,
            borderColor: "#2C5F5F",
          },
          ring1Style,
        ]}
      />
      <Animated.View
        style={[
          {
            position: "absolute",
            width: 180,
            height: 180,
            borderRadius: 90,
            borderWidth: 1,
            borderColor: "#2C5F5F",
          },
          ring2Style,
        ]}
      />
      <Animated.View
        style={[
          {
            position: "absolute",
            width: 180,
            height: 180,
            borderRadius: 90,
            borderWidth: 1,
            borderColor: "#2C5F5F",
          },
          ring3Style,
        ]}
      />
      {/* Center circle */}
      <View
        style={{
          width: 100,
          height: 100,
          borderRadius: 50,
          backgroundColor: "#2C5F5F",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: "#2C5F5F",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.3,
          shadowRadius: 24,
        }}
      >
        <Ionicons name="mic" size={40} color="#F5F1E8" />
      </View>
    </View>
  );
};

// Transformation animation component
const TransformationVisual = () => {
  const lineProgress = useSharedValue(0);

  useEffect(() => {
    lineProgress.value = withDelay(
      800,
      withTiming(1, { duration: 1500, easing: Easing.out(Easing.cubic) })
    );
  }, []);

  const lineStyle = useAnimatedStyle(() => ({
    width: `${lineProgress.value * 100}%`,
  }));

  return (
    <View className="w-full px-2">
      {/* Raw thought */}
      <Animated.View
        entering={FadeIn.delay(300).duration(600)}
        className="mb-6"
      >
        <Text className="text-xs uppercase tracking-widest text-lightText/60 mb-3 font-medium">
          You say
        </Text>
        <View className="bg-white/40 rounded-2xl p-5 border border-black/5">
          <Text className="text-base text-darkText/60 leading-relaxed italic" style={{ fontFamily: "HankenGrotesk_400Regular" }}>
            {'"okay so I need to remember to call the bank tomorrow and also pick up dry cleaning and I had this idea for the presentation maybe we could..."'}
          </Text>
        </View>
      </Animated.View>

      {/* Connection line */}
      <Animated.View
        entering={FadeIn.delay(1000).duration(400)}
        className="items-center mb-6"
      >
        <View className="h-8 w-px bg-primary/20" />
        <View className="w-3 h-3 rounded-full bg-primary/40" />
        <View className="h-8 w-px bg-primary/20" />
      </Animated.View>

      {/* Transformed result */}
      <Animated.View
        entering={FadeIn.delay(1400).duration(600)}
      >
        <Text className="text-xs uppercase tracking-widest text-primary/80 mb-3 font-medium">
          Mindora captures
        </Text>
        <View className="bg-white rounded-2xl p-5 border border-primary/20 shadow-sm">
          <Text className="text-lg font-semibold text-darkText mb-3" style={{ fontFamily: "HankenGrotesk_600SemiBold" }}>
            {"Tomorrow's Tasks"}
          </Text>
          <View className="space-y-2">
            <View className="flex-row items-center">
              <View className="w-1.5 h-1.5 rounded-full bg-primary mr-3" />
              <Text className="text-base text-darkText" style={{ fontFamily: "HankenGrotesk_400Regular" }}>Call the bank</Text>
            </View>
            <View className="flex-row items-center">
              <View className="w-1.5 h-1.5 rounded-full bg-primary mr-3" />
              <Text className="text-base text-darkText" style={{ fontFamily: "HankenGrotesk_400Regular" }}>Pick up dry cleaning</Text>
            </View>
            <View className="flex-row items-center">
              <View className="w-1.5 h-1.5 rounded-full bg-primary mr-3" />
              <Text className="text-base text-darkText" style={{ fontFamily: "HankenGrotesk_400Regular" }}>Presentation idea noted</Text>
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

// Privacy visual with elegant lock
const PrivacyVisual = () => {
  const lockScale = useSharedValue(0.8);
  const lockOpacity = useSharedValue(0);
  const checkScale = useSharedValue(0);

  useEffect(() => {
    lockOpacity.value = withTiming(1, { duration: 600 });
    lockScale.value = withSpring(1, { damping: 12, stiffness: 100 });

    checkScale.value = withDelay(
      800,
      withSpring(1, { damping: 10, stiffness: 120 })
    );
  }, []);

  const lockStyle = useAnimatedStyle(() => ({
    transform: [{ scale: lockScale.value }],
    opacity: lockOpacity.value,
  }));

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  return (
    <View className="items-center justify-center" style={{ width: 140, height: 140 }}>
      <Animated.View style={lockStyle}>
        <View
          style={{
            width: 90,
            height: 105,
            backgroundColor: "#2C5F5F",
            borderRadius: 16,
            alignItems: "center",
            justifyContent: "center",
            shadowColor: "#2C5F5F",
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.25,
            shadowRadius: 16,
          }}
        >
          {/* Lock shackle */}
          <View
            style={{
              position: "absolute",
              top: -24,
              width: 46,
              height: 38,
              borderWidth: 6,
              borderColor: "#2C5F5F",
              borderBottomWidth: 0,
              borderTopLeftRadius: 23,
              borderTopRightRadius: 23,
            }}
          />
          {/* Keyhole */}
          <View className="items-center">
            <View
              style={{
                width: 18,
                height: 18,
                borderRadius: 9,
                backgroundColor: "#F5F1E8",
                marginBottom: 3,
              }}
            />
            <View
              style={{
                width: 9,
                height: 15,
                backgroundColor: "#F5F1E8",
                borderBottomLeftRadius: 5,
                borderBottomRightRadius: 5,
              }}
            />
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

// Progress dots
const ProgressDots = ({ current, total }: { current: number; total: number }) => {
  return (
    <View className="flex-row items-center justify-center" style={{ gap: 8 }}>
      {Array.from({ length: total }).map((_, index) => (
        <View
          key={index}
          style={{
            width: current === index ? 24 : 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: current === index ? "#2C5F5F" : "rgba(44, 95, 95, 0.2)",
          }}
        />
      ))}
    </View>
  );
};

export default function OnboardingScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const handleGetStarted = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate("OnboardingQuestions" as never);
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
