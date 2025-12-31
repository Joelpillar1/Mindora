import React from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn, useSharedValue, useAnimatedStyle, withRepeat, withSequence, withTiming, Easing } from "react-native-reanimated";
import { useStreakStore, MILESTONES } from "../state/streakStore";
import * as Haptics from "expo-haptics";

interface StreakDisplayProps {
  compact?: boolean;
  onPress?: () => void;
}

export default function StreakDisplay({ compact = false, onPress }: StreakDisplayProps) {
  const currentStreak = useStreakStore((s) => s.currentStreak);
  const longestStreak = useStreakStore((s) => s.longestStreak);
  const totalDumps = useStreakStore((s) => s.totalDumps);
  const getNextMilestone = useStreakStore((s) => s.getNextMilestone);

  const nextMilestone = getNextMilestone();

  // Flame animation
  const flameScale = useSharedValue(1);

  React.useEffect(() => {
    if (currentStreak > 0) {
      flameScale.value = withRepeat(
        withSequence(
          withTiming(1.15, { duration: 600, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    }
  }, [currentStreak]);

  const flameAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: flameScale.value }],
  }));

  const handlePress = () => {
    if (onPress) {
      Haptics.selectionAsync();
      onPress();
    }
  };

  if (compact) {
    return (
      <Pressable onPress={handlePress}>
        <Animated.View
          entering={FadeIn.duration(400)}
          className="flex-row items-center bg-orange-500/10 rounded-full px-3 py-1.5"
        >
          <Animated.View style={flameAnimatedStyle}>
            <Ionicons
              name="flame"
              size={18}
              color={currentStreak > 0 ? "#F97316" : "#9CA3AF"}
            />
          </Animated.View>
          <Text
            className={`text-base font-bold ml-1 ${
              currentStreak > 0 ? "text-orange-500" : "text-gray-400"
            }`}
          >
            {currentStreak}
          </Text>
        </Animated.View>
      </Pressable>
    );
  }

  // Progress to next milestone
  const progress = nextMilestone
    ? (currentStreak / nextMilestone.days) * 100
    : 100;

  return (
    <Pressable onPress={handlePress}>
      <Animated.View
        entering={FadeIn.duration(400)}
        className="bg-card rounded-3xl p-5 border border-primary/10"
      >
        {/* Header */}
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center">
            <Animated.View style={flameAnimatedStyle}>
              <View className="w-12 h-12 rounded-full bg-orange-500/20 items-center justify-center">
                <Ionicons
                  name="flame"
                  size={28}
                  color={currentStreak > 0 ? "#F97316" : "#9CA3AF"}
                />
              </View>
            </Animated.View>
            <View className="ml-3">
              <Text className="text-2xl font-bold text-darkText">
                {currentStreak} Day{currentStreak !== 1 ? "s" : ""}
              </Text>
              <Text className="text-sm text-lightText">Current Streak</Text>
            </View>
          </View>

          {/* Arrow indicator */}
          <Ionicons name="chevron-forward" size={24} color="#9CA3AF" />
        </View>

        {/* Stats Row */}
        <View className="flex-row mb-4">
          <View className="flex-1 items-center py-2 border-r border-gray-200">
            <Text className="text-lg font-bold text-darkText">{longestStreak}</Text>
            <Text className="text-xs text-lightText">Best Streak</Text>
          </View>
          <View className="flex-1 items-center py-2">
            <Text className="text-lg font-bold text-darkText">{totalDumps}</Text>
            <Text className="text-xs text-lightText">Total Dumps</Text>
          </View>
        </View>

        {/* Next Milestone Progress */}
        {nextMilestone && (
          <View>
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center">
                <Text className="text-lg mr-2">{nextMilestone.emoji}</Text>
                <Text className="text-sm font-medium text-darkText">
                  {nextMilestone.title}
                </Text>
              </View>
              <Text className="text-sm text-lightText">
                {currentStreak}/{nextMilestone.days} days
              </Text>
            </View>

            {/* Progress Bar */}
            <View className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <View
                className="h-full bg-orange-500 rounded-full"
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </View>

            <Text className="text-xs text-lightText mt-2 text-center">
              {nextMilestone.days - currentStreak} day{nextMilestone.days - currentStreak !== 1 ? "s" : ""} to unlock
            </Text>
          </View>
        )}

        {/* All milestones achieved */}
        {!nextMilestone && currentStreak > 0 && (
          <View className="items-center py-2">
            <Text className="text-sm text-primary font-medium">
              All milestones achieved! Keep going!
            </Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}
