import React from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useStreakStore, DAILY_PROMPTS, DailyPrompt } from "../state/streakStore";
import * as Haptics from "expo-haptics";

interface DailyPromptCardProps {
  onUsePrompt: (prompt: string) => void;
  onDismiss?: () => void;
}

export default function DailyPromptCard({ onUsePrompt, onDismiss }: DailyPromptCardProps) {
  const generateDailyPrompt = useStreakStore((s) => s.generateDailyPrompt);
  const todaysPrompt = useStreakStore((s) => s.todaysPrompt);

  const [prompt, setPrompt] = React.useState<DailyPrompt | null>(null);
  const [showCategories, setShowCategories] = React.useState(false);

  React.useEffect(() => {
    // Generate or retrieve today's prompt
    const currentPrompt = generateDailyPrompt();
    setPrompt(currentPrompt);
  }, []);

  const handleUsePrompt = () => {
    if (prompt) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onUsePrompt(prompt.text);
    }
  };

  const handleChangePrompt = (category: keyof typeof DAILY_PROMPTS) => {
    Haptics.selectionAsync();
    const newPrompt = generateDailyPrompt(category);
    setPrompt(newPrompt);
    setShowCategories(false);
  };

  const getCategoryIcon = (category: string): string => {
    switch (category) {
      case "morning":
        return "sunny";
      case "evening":
        return "moon";
      case "reflection":
        return "heart";
      case "creativity":
        return "bulb";
      case "anxiety":
        return "leaf";
      default:
        return "chatbubble";
    }
  };

  const getCategoryLabel = (category: string): string => {
    switch (category) {
      case "morning":
        return "Morning";
      case "evening":
        return "Evening";
      case "reflection":
        return "Reflection";
      case "creativity":
        return "Creativity";
      case "anxiety":
        return "Calm";
      default:
        return category;
    }
  };

  if (!prompt) return null;

  return (
    <Animated.View
      entering={FadeInDown.delay(200).duration(500)}
      className="bg-card rounded-3xl p-5 border border-primary/10 mb-4"
    >
      {/* Header */}
      <View className="flex-row items-center justify-between mb-4">
        <View className="flex-row items-center">
          <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center">
            <Ionicons name="sparkles" size={20} color="#2C5F5F" />
          </View>
          <View className="ml-3">
            <Text className="text-base font-semibold text-darkText">Daily Prompt</Text>
            <View className="flex-row items-center">
              <Ionicons
                name={getCategoryIcon(prompt.category) as any}
                size={12}
                color="#6B6B6B"
              />
              <Text className="text-xs text-lightText ml-1">
                {getCategoryLabel(prompt.category)}
              </Text>
            </View>
          </View>
        </View>

        {onDismiss && (
          <Pressable
            onPress={onDismiss}
            className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
          >
            <Ionicons name="close" size={18} color="#6B6B6B" />
          </Pressable>
        )}
      </View>

      {/* Prompt Text */}
      <Text className="text-lg text-darkText leading-7 mb-5 font-medium">
        {`"${prompt.text}"`}
      </Text>

      {/* Category Selector */}
      {showCategories ? (
        <Animated.View entering={FadeIn.duration(200)}>
          <Text className="text-sm text-lightText mb-3">Choose a different prompt type:</Text>
          <View className="flex-row flex-wrap -mx-1">
            {(Object.keys(DAILY_PROMPTS) as (keyof typeof DAILY_PROMPTS)[]).map((category) => (
              <Pressable
                key={category}
                onPress={() => handleChangePrompt(category)}
                className="m-1"
              >
                <View
                  className={`flex-row items-center px-3 py-2 rounded-full border ${
                    prompt.category === category
                      ? "bg-primary border-primary"
                      : "bg-gray-100 border-gray-200"
                  }`}
                >
                  <Ionicons
                    name={getCategoryIcon(category) as any}
                    size={14}
                    color={prompt.category === category ? "#FFFFFF" : "#2C5F5F"}
                  />
                  <Text
                    className={`text-sm ml-1.5 font-medium ${
                      prompt.category === category ? "text-white" : "text-darkText"
                    }`}
                  >
                    {getCategoryLabel(category)}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
          <Pressable
            onPress={() => setShowCategories(false)}
            className="mt-3 py-2 items-center"
          >
            <Text className="text-sm text-lightText">Cancel</Text>
          </Pressable>
        </Animated.View>
      ) : (
        <View className="flex-row space-x-3">
          {/* Use Prompt Button */}
          <Pressable
            onPress={handleUsePrompt}
            className="flex-1 bg-primary py-3.5 rounded-2xl items-center mr-2"
          >
            <View className="flex-row items-center">
              <Ionicons name="mic" size={18} color="white" />
              <Text className="text-white font-semibold text-base ml-2">Use This Prompt</Text>
            </View>
          </Pressable>

          {/* Change Prompt Button */}
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              setShowCategories(true);
            }}
            className="w-12 h-12 bg-gray-100 rounded-2xl items-center justify-center"
          >
            <Ionicons name="refresh" size={20} color="#6B6B6B" />
          </Pressable>
        </View>
      )}
    </Animated.View>
  );
}
