import React, { useState, useCallback, useEffect } from "react";
import { View, Text, Pressable, Dimensions, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  FadeIn,
  SlideInRight,
  SlideOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  interpolateColor,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSettingsStore } from "../state/settingsStore";
import { useDumpStore } from "../state/dumpStore";
import type {
  OnboardingGoal,
  OnboardingChallenge,
  OnboardingUsageTime,
} from "../types/dump";

const { width, height } = Dimensions.get("window");

// App theme color palette
const COLORS = {
  primary: "#2C5F5F",
  primaryDark: "#1A3A3A",
  primaryLight: "#3A7A7A",
  background: "#F5F1E8",
  backgroundLight: "#FAF8F3",
  backgroundDark: "#EDE9E0",
  text: "#1A1A1A",
  textLight: "#6B6B6B",
  white: "#FFFFFF",
  glassBg: "rgba(255, 255, 255, 0.75)",
  glassBorder: "rgba(255, 255, 255, 0.9)",
};

// Question data
const QUESTIONS = [
  {
    id: "goal",
    question: "What brings you\nto Mindora?",
    subtitle: "We will personalize your experience",
    options: [
      {
        id: "clear_mental_clutter",
        label: "Clear my mental clutter",
        icon: "cloud-outline",
        description: "Free up headspace",
      },
      {
        id: "capture_ideas",
        label: "Capture ideas before I forget",
        icon: "bulb-outline",
        description: "Never lose a thought",
      },
      {
        id: "process_emotions",
        label: "Process my emotions",
        icon: "heart-outline",
        description: "Understand yourself better",
      },
      {
        id: "stay_organized",
        label: "Stay organized",
        icon: "checkbox-outline",
        description: "Tasks and reminders",
      },
      {
        id: "all_of_above",
        label: "All of the above",
        icon: "sparkles-outline",
        description: "The complete experience",
      },
    ],
  },
  {
    id: "challenge",
    question: "What is your\nbiggest challenge?",
    subtitle: "Help us understand your needs",
    options: [
      {
        id: "scattered_thoughts",
        label: "My thoughts feel scattered",
        icon: "shuffle-outline",
        description: "Hard to focus",
      },
      {
        id: "forget_ideas",
        label: "I forget important ideas",
        icon: "help-outline",
        description: "Ideas slip away",
      },
      {
        id: "process_feelings",
        label: "I struggle to process feelings",
        icon: "pulse-outline",
        description: "Emotional clarity",
      },
      {
        id: "overwhelmed",
        label: "I feel overwhelmed",
        icon: "thunderstorm-outline",
        description: "Too much to remember",
      },
      {
        id: "simple_brain_dump",
        label: "I just want to brain dump",
        icon: "chatbox-outline",
        description: "Simple and quick",
      },
    ],
  },
  {
    id: "usageTime",
    question: "When do you need\nmental clarity?",
    subtitle: "We will send helpful reminders",
    options: [
      {
        id: "morning",
        label: "Morning",
        icon: "sunny-outline",
        description: "Start the day fresh",
      },
      {
        id: "during_work",
        label: "During work or study",
        icon: "briefcase-outline",
        description: "Stay productive",
      },
      {
        id: "evening",
        label: "Evening",
        icon: "moon-outline",
        description: "Wind down peacefully",
      },
      {
        id: "stress_moments",
        label: "When stress hits",
        icon: "fitness-outline",
        description: "Instant relief",
      },
      {
        id: "random",
        label: "Randomly throughout the day",
        icon: "time-outline",
        description: "Whenever I need it",
      },
    ],
  },
];

// Premium animated option component
const OptionCard = ({
  option,
  isSelected,
  onSelect,
  index,
}: {
  option: {
    id: string;
    label: string;
    icon: string;
    description: string;
  };
  isSelected: boolean;
  onSelect: () => void;
  index: number;
}) => {
  const scale = useSharedValue(1);
  const progress = useSharedValue(isSelected ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(isSelected ? 1 : 0, {
      damping: 15,
      stiffness: 150,
    });
  }, [isSelected, progress]);

  const animatedCardStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      progress.value,
      [0, 1],
      [COLORS.glassBg, "rgba(44, 95, 95, 0.12)"]
    );

    const borderColor = interpolateColor(
      progress.value,
      [0, 1],
      [COLORS.glassBorder, COLORS.primary]
    );

    return {
      backgroundColor,
      borderColor,
      transform: [{ scale: scale.value }],
    };
  });

  const iconContainerStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      progress.value,
      [0, 1],
      ["rgba(44, 95, 95, 0.06)", "rgba(44, 95, 95, 0.15)"]
    );

    return {
      backgroundColor,
    };
  });

  const checkmarkStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: progress.value }],
      opacity: progress.value,
    };
  });

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  return (
    <Animated.View entering={FadeIn.delay(80 + index * 50).duration(350)}>
      <Pressable
        onPress={onSelect}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <Animated.View
          style={[
            {
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 10,
              paddingHorizontal: 14,
              borderRadius: 14,
              borderWidth: 1.5,
              marginBottom: 8,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.04,
              shadowRadius: 8,
            },
            animatedCardStyle,
          ]}
        >
          <Animated.View
            style={[
              {
                width: 38,
                height: 38,
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              },
              iconContainerStyle,
            ]}
          >
            <Ionicons
              name={option.icon as any}
              size={20}
              color={COLORS.primary}
            />
          </Animated.View>

          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 14,
                fontFamily: "HankenGrotesk_600SemiBold",
                color: COLORS.text,
                letterSpacing: -0.2,
              }}
            >
              {option.label}
            </Text>
            <Text
              style={{
                fontSize: 12,
                fontFamily: "HankenGrotesk_400Regular",
                color: COLORS.textLight,
                letterSpacing: 0.1,
              }}
            >
              {option.description}
            </Text>
          </View>

          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 11,
              borderWidth: 2,
              borderColor: isSelected ? COLORS.primary : "rgba(0, 0, 0, 0.12)",
              backgroundColor: isSelected ? COLORS.primary : "transparent",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Animated.View style={checkmarkStyle}>
              <Ionicons name="checkmark" size={12} color={COLORS.white} />
            </Animated.View>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

// Progress indicator
const ProgressIndicator = ({
  current,
  total,
}: {
  current: number;
  total: number;
}) => {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      {Array.from({ length: total }).map((_, index) => {
        const isActive = index <= current;
        const isCurrent = index === current;

        return (
          <ProgressDot key={index} isActive={isActive} isCurrent={isCurrent} />
        );
      })}
    </View>
  );
};

const ProgressDot = ({
  isActive,
  isCurrent,
}: {
  isActive: boolean;
  isCurrent: boolean;
}) => {
  const dotWidth = useSharedValue(isCurrent ? 24 : 8);
  const dotOpacity = useSharedValue(isActive ? 1 : 0.3);

  useEffect(() => {
    dotWidth.value = withSpring(isCurrent ? 24 : 8, {
      damping: 15,
      stiffness: 120,
    });
    dotOpacity.value = withTiming(isActive ? 1 : 0.3, { duration: 300 });
  }, [isCurrent, isActive, dotWidth, dotOpacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: dotWidth.value,
    opacity: dotOpacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          height: 8,
          borderRadius: 4,
          backgroundColor: COLORS.primary,
        },
        animatedStyle,
      ]}
    />
  );
};

export default function OnboardingQuestionsScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const completeOnboarding = useDumpStore((s) => s.completeOnboarding);
  const setOnboardingPreferences = useSettingsStore(
    (s) => s.setOnboardingPreferences
  );

  const [currentStep, setCurrentStep] = useState(0);
  const [selections, setSelections] = useState<{
    goal?: OnboardingGoal;
    challenge?: OnboardingChallenge;
    usageTime?: OnboardingUsageTime;
  }>({});
  const [isTransitioning, setIsTransitioning] = useState(false);

  const currentQuestion = QUESTIONS[currentStep];
  const totalSteps = QUESTIONS.length;

  const handleSelect = useCallback(
    (optionId: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      const questionId = currentQuestion.id;
      setSelections((prev) => ({
        ...prev,
        [questionId]: optionId,
      }));
    },
    [currentQuestion.id]
  );

  const handleNext = useCallback(() => {
    const questionId = currentQuestion.id;
    const currentSelection = selections[questionId as keyof typeof selections];

    if (!currentSelection) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsTransitioning(true);

    setTimeout(() => {
      if (currentStep < totalSteps - 1) {
        setCurrentStep(currentStep + 1);
      } else {
        setOnboardingPreferences(selections);
        completeOnboarding();
        navigation.navigate("SignIn" as never);
      }
      setIsTransitioning(false);
    }, 300);
  }, [
    currentQuestion.id,
    selections,
    currentStep,
    totalSteps,
    setOnboardingPreferences,
    completeOnboarding,
    navigation,
  ]);

  const handleBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentStep > 0) {
      setIsTransitioning(true);
      setTimeout(() => {
        setCurrentStep(currentStep - 1);
        setIsTransitioning(false);
      }, 300);
    } else {
      navigation.goBack();
    }
  }, [currentStep, navigation]);

  const currentSelection =
    selections[currentQuestion.id as keyof typeof selections];
  const canProceed = Boolean(currentSelection);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {/* Background gradient */}
      <LinearGradient
        colors={[COLORS.backgroundLight, COLORS.background, COLORS.backgroundDark]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative orbs with app theme colors */}
      <View
        style={{
          position: "absolute",
          width: 200,
          height: 200,
          borderRadius: 100,
          top: -80,
          right: -60,
          overflow: "hidden",
        }}
      >
        <LinearGradient
          colors={["rgba(44, 95, 95, 0.12)", "transparent"]}
          style={{ width: "100%", height: "100%" }}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
      </View>
      <View
        style={{
          position: "absolute",
          width: 140,
          height: 140,
          borderRadius: 70,
          top: height * 0.35,
          left: -60,
          overflow: "hidden",
        }}
      >
        <LinearGradient
          colors={["rgba(44, 95, 95, 0.08)", "transparent"]}
          style={{ width: "100%", height: "100%" }}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
      </View>
      <View
        style={{
          position: "absolute",
          width: 120,
          height: 120,
          borderRadius: 60,
          bottom: 150,
          right: -40,
          overflow: "hidden",
        }}
      >
        <LinearGradient
          colors={["rgba(44, 95, 95, 0.1)", "transparent"]}
          style={{ width: "100%", height: "100%" }}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
      </View>

      {/* Header */}
      <Animated.View
        entering={FadeIn.duration(500)}
        style={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 24,
          paddingBottom: 12,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <Pressable
            onPress={handleBack}
            hitSlop={16}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: COLORS.glassBg,
              borderWidth: 1,
              borderColor: COLORS.glassBorder,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.04,
              shadowRadius: 8,
            }}
          >
            <Ionicons name="chevron-back" size={20} color={COLORS.primary} />
          </Pressable>

          <ProgressIndicator current={currentStep} total={totalSteps} />

          {/* Spacer for alignment */}
          <View style={{ width: 40 }} />
        </View>
      </Animated.View>

      {/* Question content */}
      <View style={{ flex: 1, paddingHorizontal: 24 }}>
        {!isTransitioning && (
          <Animated.View
            key={currentStep}
            entering={SlideInRight.duration(350)}
            exiting={SlideOutLeft.duration(250)}
            style={{ flex: 1 }}
          >
            {/* Question header */}
            <View style={{ marginBottom: 16 }}>
              <Text
                style={{
                  fontSize: 26,
                  fontFamily: "HankenGrotesk_700Bold",
                  color: COLORS.text,
                  letterSpacing: -0.6,
                  lineHeight: 32,
                  marginBottom: 6,
                }}
              >
                {currentQuestion.question}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <View
                  style={{
                    width: 20,
                    height: 2,
                    backgroundColor: COLORS.primary,
                    borderRadius: 1,
                    marginRight: 8,
                  }}
                />
                <Text
                  style={{
                    fontSize: 13,
                    fontFamily: "HankenGrotesk_400Regular",
                    color: COLORS.textLight,
                    letterSpacing: 0.2,
                  }}
                >
                  {currentQuestion.subtitle}
                </Text>
              </View>
            </View>

            {/* Options */}
            <View style={{ marginTop: 4 }}>
              {currentQuestion.options.map((option, index) => (
                <OptionCard
                  key={option.id}
                  option={option}
                  isSelected={currentSelection === option.id}
                  onSelect={() => handleSelect(option.id)}
                  index={index}
                />
              ))}
            </View>
          </Animated.View>
        )}
      </View>

      {/* Bottom CTA */}
      <View
        style={{
          paddingHorizontal: 24,
          paddingBottom: insets.bottom + 16,
          paddingTop: 12,
        }}
      >
        <Pressable
          onPress={handleNext}
          disabled={!canProceed}
          style={{
            backgroundColor: canProceed ? COLORS.primary : "rgba(44, 95, 95, 0.3)",
            paddingVertical: 16,
            borderRadius: 14,
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "row",
            shadowColor: canProceed ? COLORS.primary : "transparent",
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: canProceed ? 0.2 : 0,
            shadowRadius: 12,
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontFamily: "HankenGrotesk_600SemiBold",
              color: COLORS.white,
              letterSpacing: 0.3,
            }}
          >
            {currentStep === totalSteps - 1 ? "Get Started" : "Continue"}
          </Text>
          {canProceed && (
            <View style={{ marginLeft: 6 }}>
              <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
            </View>
          )}
        </Pressable>

        {/* Step indicator text */}
        <Text
          style={{
            textAlign: "center",
            marginTop: 12,
            fontSize: 12,
            fontFamily: "HankenGrotesk_400Regular",
            color: COLORS.textLight,
            letterSpacing: 0.5,
          }}
        >
          Step {currentStep + 1} of {totalSteps}
        </Text>
      </View>
    </View>
  );
}
