import React, { useEffect } from "react";
import { View, Text, Dimensions } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeIn,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import type { RootStackParamList } from "../navigation/RootNavigator";

const { width } = Dimensions.get("window");

type AuthScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, "Home">;

export default function AuthScreen() {
  const navigation = useNavigation<AuthScreenNavigationProp>();
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    // Pulse animation for the lock icon
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    // Auto-navigate to Home after a brief moment
    const timer = setTimeout(() => {
      navigation.replace("Home");
    }, 1000);

    return () => clearTimeout(timer);
  }, [navigation]);

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  return (
    <View className="flex-1">
      <LinearGradient
        colors={["#2C5F5F", "#1E4545", "#163636"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {/* Decorative circles */}
        <View
          style={{
            position: "absolute",
            width: width * 1.2,
            height: width * 1.2,
            borderRadius: width * 0.6,
            backgroundColor: "rgba(255, 255, 255, 0.08)",
            top: -width * 0.3,
            right: -width * 0.4,
          }}
        />
        <View
          style={{
            position: "absolute",
            width: width * 0.8,
            height: width * 0.8,
            borderRadius: width * 0.4,
            backgroundColor: "rgba(255, 255, 255, 0.06)",
            bottom: -width * 0.2,
            left: -width * 0.3,
          }}
        />

        <Animated.View
          entering={FadeIn.duration(600)}
          className="items-center"
        >
          <Animated.View style={pulseAnimatedStyle}>
            <View
              style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                backgroundColor: "rgba(255, 255, 255, 0.15)",
                justifyContent: "center",
                alignItems: "center",
                borderWidth: 2,
                borderColor: "rgba(255, 255, 255, 0.2)",
              }}
            >
              <Ionicons name="lock-closed" size={48} color="#ffffff" />
            </View>
          </Animated.View>

          <Text
            style={{
              fontSize: 32,
              fontFamily: "HankenGrotesk_700Bold",
              color: "#ffffff",
              marginTop: 24,
            }}
          >
            Mindora
          </Text>
          <Text
            style={{
              fontSize: 16,
              fontFamily: "HankenGrotesk_400Regular",
              color: "rgba(255, 255, 255, 0.7)",
              marginTop: 8,
            }}
          >
            Your thoughts are secure
          </Text>

          <Text
            style={{
              fontSize: 14,
              fontFamily: "HankenGrotesk_400Regular",
              color: "rgba(255, 255, 255, 0.5)",
              marginTop: 32,
            }}
          >
            Authenticating...
          </Text>
        </Animated.View>
      </LinearGradient>
    </View>
  );
}
