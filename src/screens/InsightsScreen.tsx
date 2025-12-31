import React, { useMemo } from "react";
import { View, Text, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useDumpStore } from "../state/dumpStore";
import { MoodEmoji, DumpCategory } from "../types/dump";
import Animated, { FadeInDown } from "react-native-reanimated";

export default function InsightsScreen() {
  const dumps = useDumpStore((s) => s.dumps);

  const insights = useMemo(() => {
    const now = Date.now();
    const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const weeklyDumps = dumps.filter((d) => d.createdAt >= oneWeekAgo);

    // Count moods
    const moodCounts: Record<string, number> = {};
    weeklyDumps.forEach((dump) => {
      if (dump.mood) {
        moodCounts[dump.mood] = (moodCounts[dump.mood] || 0) + 1;
      }
    });

    const mostCommonMood = Object.keys(moodCounts).length > 0
      ? (Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0][0] as MoodEmoji)
      : undefined;

    // Count categories
    const categoryCounts: Record<string, number> = {};
    weeklyDumps.forEach((dump) => {
      if (dump.category) {
        categoryCounts[dump.category] = (categoryCounts[dump.category] || 0) + 1;
      }
    });

    const mostCommonCategory = Object.keys(categoryCounts).length > 0
      ? (Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0][0] as DumpCategory)
      : undefined;

    // Word frequency
    const wordCounts: Record<string, number> = {};
    weeklyDumps.forEach((dump) => {
      const words = dump.text
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 4);
      words.forEach((word) => {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      });
    });

    const wordCloud = Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word, count]) => ({ word, count }));

    return {
      weeklyDumpCount: weeklyDumps.length,
      mostCommonMood,
      mostCommonCategory,
      categoryCounts,
      moodCounts,
      wordCloud,
    };
  }, [dumps]);

  return (
    <ScrollView
      className="flex-1 bg-background"
      showsVerticalScrollIndicator={false}
    >
      <View className="px-6 pt-4 pb-20">
        {/* This Week Summary */}
        <Animated.View
          entering={FadeInDown.delay(100).duration(600)}
          className="bg-card rounded-3xl p-6 mb-6"
        >
          <View className="flex-row items-center mb-4">
            <Ionicons name="calendar" size={24} color="#2C5F5F" />
            <Text className="text-xl font-bold text-darkText ml-2">
              This Week&apos;s Summary
            </Text>
          </View>

          <View className="space-y-4">
            <View className="flex-row justify-between items-center py-3 border-b border-gray-100">
              <Text className="text-base text-lightText">Total Dumps</Text>
              <Text className="text-2xl font-bold text-primary">
                {insights.weeklyDumpCount}
              </Text>
            </View>

            {insights.mostCommonMood && (
              <View className="flex-row justify-between items-center py-3 border-b border-gray-100">
                <Text className="text-base text-lightText">Most Common Mood</Text>
                <View className="flex-row items-center">
                  <Text className="text-3xl mr-2">{insights.mostCommonMood}</Text>
                  <Text className="text-sm text-lightText">
                    ({insights.moodCounts[insights.mostCommonMood]}x)
                  </Text>
                </View>
              </View>
            )}

            {insights.mostCommonCategory && (
              <View className="flex-row justify-between items-center py-3">
                <Text className="text-base text-lightText">Top Category</Text>
                <View className="bg-card border border-primary px-4 py-2 rounded-full">
                  <Text className="text-sm font-semibold text-primary">
                    {insights.mostCommonCategory}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </Animated.View>

        {/* Category Distribution */}
        {Object.keys(insights.categoryCounts).length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(200).duration(600)}
            className="bg-card rounded-3xl p-6 mb-6"
          >
            <View className="flex-row items-center mb-4">
              <Ionicons name="pie-chart" size={24} color="#2C5F5F" />
              <Text className="text-xl font-bold text-darkText ml-2">
                Category Breakdown
              </Text>
            </View>

            {Object.entries(insights.categoryCounts).map(([category, count]) => (
              <View key={category} className="mb-3">
                <View className="flex-row justify-between mb-1">
                  <Text className="text-sm font-medium text-darkText">
                    {category}
                  </Text>
                  <Text className="text-sm text-lightText">{count}</Text>
                </View>
                <View className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <View
                    className="h-full bg-primary rounded-full"
                    style={{
                      width: `${(count / insights.weeklyDumpCount) * 100}%`,
                    }}
                  />
                </View>
              </View>
            ))}
          </Animated.View>
        )}

        {/* Word Cloud */}
        {insights.wordCloud.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(300).duration(600)}
            className="bg-card rounded-3xl p-6 mb-6"
          >
            <View className="flex-row items-center mb-4">
              <Ionicons name="text" size={24} color="#2C5F5F" />
              <Text className="text-xl font-bold text-darkText ml-2">
                Frequent Words
              </Text>
            </View>

            <View className="flex-row flex-wrap">
              {insights.wordCloud.map(({ word, count }) => (
                <View
                  key={word}
                  className="bg-card border border-primary px-4 py-2 rounded-full mr-2 mb-2"
                >
                  <Text className="text-sm font-medium text-primary">
                    {word} ({count})
                  </Text>
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        {/* AI Reflection Placeholder */}
        <Animated.View
          entering={FadeInDown.delay(400).duration(600)}
          className="bg-card rounded-3xl p-6"
        >
          <View className="flex-row items-center mb-4">
            <Ionicons name="sparkles" size={24} color="#2C5F5F" />
            <Text className="text-xl font-bold text-darkText ml-2">
              AI Reflection
            </Text>
          </View>

          {insights.weeklyDumpCount === 0 ? (
            <Text className="text-base text-darkText leading-6">
              Start dumping your thoughts to see personalized AI reflections about
              your mental patterns and growth.
            </Text>
          ) : (
            <Text className="text-base text-darkText leading-6">
              This week, you have been actively processing your thoughts. Your most
              common focus has been on {insights.mostCommonCategory || "various topics"},
              showing a balanced approach to mental clarity. Keep up the great work!
            </Text>
          )}
        </Animated.View>
      </View>
    </ScrollView>
  );
}
