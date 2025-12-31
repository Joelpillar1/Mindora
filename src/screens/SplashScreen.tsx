import React, { useEffect } from "react";
import { View, Text, Dimensions } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  withSpring,
  Easing,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

const { width, height } = Dimensions.get("window");

interface SplashScreenProps {
  onAnimationComplete: () => void;
}

export default function SplashScreen({ onAnimationComplete }: SplashScreenProps) {
  const logoScale = useSharedValue(0);
  const logoOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const textTranslateY = useSharedValue(20);
  const fadeOut = useSharedValue(1);

  useEffect(() => {
    // Logo animation
    logoOpacity.value = withDelay(
      300,
      withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) })
    );
    logoScale.value = withDelay(
      300,
      withSequence(
        withSpring(1.1, { damping: 8, stiffness: 150 }),
        withSpring(1, { damping: 10, stiffness: 200 })
      )
    );

    // Text animation
    textOpacity.value = withDelay(
      600,
      withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) })
    );
    textTranslateY.value = withDelay(
      600,
      withSpring(0, { damping: 12, stiffness: 100 })
    );

    // Fade out and complete
    fadeOut.value = withDelay(
      1800,
      withTiming(0, { duration: 300, easing: Easing.in(Easing.cubic) })
    );

    const timeout = setTimeout(() => {
      onAnimationComplete();
    }, 2200);

    return () => clearTimeout(timeout);
  }, []);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));

  const containerStyle = useAnimatedStyle(() => ({
    opacity: fadeOut.value,
  }));

  return (
    <Animated.View style={[{ flex: 1 }, containerStyle]}>
      <LinearGradient
        colors={["#2C5F5F", "#234A4A", "#1A3838"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {/* Logo Container */}
        <Animated.View
          style={[
            {
              alignItems: "center",
              justifyContent: "center",
            },
            logoAnimatedStyle,
          ]}
        >
          <View
            style={{
              width: 100,
              height: 100,
              borderRadius: 24,
              backgroundColor: "#F5F1E8",
              justifyContent: "center",
              alignItems: "center",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            {/* 6-bar waveform logo */}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              {[
                { height: 18, offset: 0 },
                { height: 30, offset: -3 },
                { height: 24, offset: 0 },
                { height: 36, offset: -2 },
                { height: 28, offset: 2 },
                { height: 18, offset: 3 },
              ].map((bar, index) => (
                <View
                  key={index}
                  style={{
                    width: 6,
                    height: bar.height,
                    backgroundColor: "#2C5F5F",
                    borderRadius: 3,
                    marginTop: bar.offset,
                  }}
                />
              ))}
            </View>
          </View>
        </Animated.View>

        {/* App name */}
        <Animated.View style={[{ marginTop: 28, alignItems: "center" }, textAnimatedStyle]}>
          <Text
            style={{
              fontSize: 36,
              fontFamily: "HankenGrotesk_700Bold",
              color: "#F5F1E8",
              letterSpacing: 0.5,
            }}
          >
            Mindora
          </Text>
          <Text
            style={{
              fontSize: 15,
              fontFamily: "HankenGrotesk_400Regular",
              color: "rgba(245, 241, 232, 0.7)",
              marginTop: 8,
            }}
          >
            Clear your mind
          </Text>
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
}
