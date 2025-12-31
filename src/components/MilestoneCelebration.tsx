import React, { useEffect } from "react";
import { View, Text, Pressable, Dimensions } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withSequence,
  withTiming,
  withRepeat,
  Easing,
  FadeIn,
  FadeOut,
  runOnJS,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

interface MilestoneCelebrationProps {
  days: number;
  title: string;
  message: string;
  emoji: string;
  onDismiss: () => void;
}

// Confetti particle component
const ConfettiParticle = ({ delay, color }: { delay: number; color: string }) => {
  const translateY = useSharedValue(-50);
  const translateX = useSharedValue(Math.random() * SCREEN_WIDTH);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(0);

  useEffect(() => {
    const startX = Math.random() * SCREEN_WIDTH;
    const endX = startX + (Math.random() - 0.5) * 200;

    translateX.value = startX;
    translateY.value = -50;

    scale.value = withDelay(delay, withSpring(1, { damping: 8 }));

    translateY.value = withDelay(
      delay,
      withTiming(SCREEN_HEIGHT + 100, {
        duration: 3000 + Math.random() * 2000,
        easing: Easing.in(Easing.quad),
      })
    );

    translateX.value = withDelay(
      delay,
      withTiming(endX, {
        duration: 3000 + Math.random() * 2000,
        easing: Easing.inOut(Easing.sin),
      })
    );

    rotate.value = withDelay(
      delay,
      withRepeat(
        withTiming(360, { duration: 1000 + Math.random() * 1000 }),
        -1,
        false
      )
    );

    opacity.value = withDelay(
      delay + 2000,
      withTiming(0, { duration: 1000 })
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    position: "absolute",
    width: 10 + Math.random() * 10,
    height: 10 + Math.random() * 10,
    backgroundColor: color,
    borderRadius: Math.random() > 0.5 ? 10 : 2,
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  return <Animated.View style={animatedStyle} />;
};

export default function MilestoneCelebration({
  days,
  title,
  message,
  emoji,
  onDismiss,
}: MilestoneCelebrationProps) {
  const cardScale = useSharedValue(0);
  const cardOpacity = useSharedValue(0);
  const emojiScale = useSharedValue(0);
  const streakScale = useSharedValue(0);
  const buttonOpacity = useSharedValue(0);
  const glowOpacity = useSharedValue(0);

  const confettiColors = ["#FFD700", "#FF6B6B", "#4ECDC4", "#A78BFA", "#F472B6", "#34D399", "#FBBF24"];

  useEffect(() => {
    // Trigger haptic feedback
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Animate card entrance
    cardOpacity.value = withTiming(1, { duration: 300 });
    cardScale.value = withSpring(1, { damping: 12, stiffness: 100 });

    // Animate emoji with bounce
    emojiScale.value = withDelay(
      300,
      withSequence(
        withSpring(1.3, { damping: 8, stiffness: 200 }),
        withSpring(1, { damping: 10, stiffness: 150 })
      )
    );

    // Animate streak number
    streakScale.value = withDelay(500, withSpring(1, { damping: 10, stiffness: 100 }));

    // Animate button
    buttonOpacity.value = withDelay(800, withTiming(1, { duration: 400 }));

    // Pulse glow effect
    glowOpacity.value = withDelay(
      400,
      withRepeat(
        withSequence(
          withTiming(0.8, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.3, { duration: 1000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );

    // Additional haptics for extra celebration
    setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }, 300);
  }, []);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }],
    opacity: cardOpacity.value,
  }));

  const emojiAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: emojiScale.value }],
  }));

  const streakAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: streakScale.value }],
  }));

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    opacity: buttonOpacity.value,
  }));

  const glowAnimatedStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const handleDismiss = () => {
    Haptics.selectionAsync();
    onDismiss();
  };

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(200)}
      className="absolute inset-0 items-center justify-center"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.85)" }}
    >
      {/* Confetti */}
      {Array.from({ length: 50 }).map((_, i) => (
        <ConfettiParticle
          key={i}
          delay={i * 50}
          color={confettiColors[i % confettiColors.length]}
        />
      ))}

      {/* Glow effect behind card */}
      <Animated.View
        style={[
          {
            position: "absolute",
            width: SCREEN_WIDTH * 0.9,
            height: 400,
            borderRadius: 40,
          },
          glowAnimatedStyle,
        ]}
      >
        <LinearGradient
          colors={["#FFD700", "#FFA500", "#FF6B6B"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            flex: 1,
            borderRadius: 40,
            opacity: 0.3,
          }}
        />
      </Animated.View>

      {/* Main Card */}
      <Animated.View
        style={[
          {
            width: SCREEN_WIDTH - 48,
            borderRadius: 32,
            overflow: "hidden",
          },
          cardAnimatedStyle,
        ]}
      >
        <LinearGradient
          colors={["#1C1C1E", "#2C2C2E"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={{
            padding: 32,
            alignItems: "center",
          }}
        >
          {/* Trophy/Emoji */}
          <Animated.View style={emojiAnimatedStyle}>
            <View
              style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                backgroundColor: "rgba(255, 215, 0, 0.2)",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 24,
              }}
            >
              <Text style={{ fontSize: 56 }}>{emoji}</Text>
            </View>
          </Animated.View>

          {/* Title */}
          <Text
            style={{
              fontSize: 28,
              fontFamily: "HankenGrotesk_700Bold",
              color: "#FFD700",
              textAlign: "center",
              marginBottom: 8,
            }}
          >
            {title}
          </Text>

          {/* Streak Number */}
          <Animated.View style={streakAnimatedStyle}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "baseline",
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  fontSize: 72,
                  fontFamily: "HankenGrotesk_700Bold",
                  color: "#FFFFFF",
                }}
              >
                {days}
              </Text>
              <Text
                style={{
                  fontSize: 24,
                  fontFamily: "HankenGrotesk_500Medium",
                  color: "rgba(255, 255, 255, 0.7)",
                  marginLeft: 8,
                }}
              >
                day streak
              </Text>
            </View>
          </Animated.View>

          {/* Message */}
          <Text
            style={{
              fontSize: 18,
              fontFamily: "HankenGrotesk_400Regular",
              color: "rgba(255, 255, 255, 0.8)",
              textAlign: "center",
              marginBottom: 32,
              lineHeight: 26,
            }}
          >
            {message}
          </Text>

          {/* Fire streak indicator */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "rgba(255, 107, 107, 0.2)",
              paddingHorizontal: 20,
              paddingVertical: 12,
              borderRadius: 24,
              marginBottom: 32,
            }}
          >
            <Ionicons name="flame" size={24} color="#FF6B6B" />
            <Text
              style={{
                fontSize: 16,
                fontFamily: "HankenGrotesk_600SemiBold",
                color: "#FF6B6B",
                marginLeft: 8,
              }}
            >
              Keep the streak alive!
            </Text>
          </View>

          {/* Continue Button */}
          <Animated.View style={[{ width: "100%" }, buttonAnimatedStyle]}>
            <Pressable
              onPress={handleDismiss}
              style={{
                backgroundColor: "#FFD700",
                paddingVertical: 18,
                borderRadius: 16,
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontFamily: "HankenGrotesk_700Bold",
                  color: "#1C1C1E",
                }}
              >
                Keep Going!
              </Text>
            </Pressable>
          </Animated.View>
        </LinearGradient>
      </Animated.View>
    </Animated.View>
  );
}
