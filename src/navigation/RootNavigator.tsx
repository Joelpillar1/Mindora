import React, { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import WelcomeOnboardingScreen from "../screens/WelcomeOnboardingScreen";
import OnboardingQuestionsScreen from "../screens/OnboardingQuestionsScreen";
import SignInScreen from "../screens/SignInScreen";
import EmailAuthScreen from "../screens/EmailAuthScreen";
import DumpScreen from "../screens/DumpScreen";
import InsightsScreen from "../screens/InsightsScreen";
import SettingsScreen from "../screens/SettingsScreen";
import ClarityScreen from "../screens/ClarityScreen";
import { useDumpStore } from "../state/dumpStore";
import { useSettingsStore } from "../state/settingsStore";

export type RootStackParamList = {
  Onboarding: undefined;
  OnboardingQuestions: undefined;
  SignIn: undefined;
  EmailAuth: undefined;
  Home: undefined;
  Insights: undefined;
  Settings: undefined;
  Clarity: { dumpId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const [isHydrated, setIsHydrated] = useState(false);
  const hasSeenOnboarding = useDumpStore((s) => s.hasSeenOnboarding);
  const isSignedIn = useSettingsStore((s) => s.isSignedIn);

  // Wait for stores to hydrate from AsyncStorage
  useEffect(() => {
    const checkHydration = async () => {
      // Check if both stores are hydrated
      const settingsHydrated = useSettingsStore.persist.hasHydrated();
      const dumpHydrated = useDumpStore.persist.hasHydrated();

      if (settingsHydrated && dumpHydrated) {
        setIsHydrated(true);
      } else {
        // Subscribe to hydration events
        const unsubSettings = useSettingsStore.persist.onFinishHydration(() => {
          if (useDumpStore.persist.hasHydrated()) {
            setIsHydrated(true);
          }
        });
        const unsubDump = useDumpStore.persist.onFinishHydration(() => {
          if (useSettingsStore.persist.hasHydrated()) {
            setIsHydrated(true);
          }
        });

        return () => {
          unsubSettings();
          unsubDump();
        };
      }
    };

    checkHydration();
  }, []);

  // Show loading while stores hydrate
  if (!isHydrated) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#2C5F5F" />
      </View>
    );
  }

  // New users: Onboarding -> SignIn -> Home
  // Existing users who haven't signed in: Can sign in from Settings
  const showOnboarding = !hasSeenOnboarding;
  const showSignIn = hasSeenOnboarding && !isSignedIn;

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
      initialRouteName={showOnboarding ? "Onboarding" : showSignIn ? "SignIn" : "Home"}
    >
      <Stack.Screen name="Onboarding" component={WelcomeOnboardingScreen} />
      <Stack.Screen
        name="OnboardingQuestions"
        component={OnboardingQuestionsScreen}
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="SignIn"
        component={SignInScreen}
      />
      <Stack.Screen
        name="EmailAuth"
        component={EmailAuthScreen}
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen name="Home" component={DumpScreen} />
      <Stack.Screen
        name="Insights"
        component={InsightsScreen}
        options={{
          headerShown: true,
          headerTitle: "Insights",
          headerTintColor: "#2C5F5F",
          headerStyle: { backgroundColor: "#F5F1E8" },
        }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          headerShown: true,
          headerTitle: "Settings",
          headerTintColor: "#2C5F5F",
          headerStyle: { backgroundColor: "#F5F1E8" },
        }}
      />
      <Stack.Screen
        name="Clarity"
        component={ClarityScreen}
        options={{
          headerShown: true,
          headerTitle: "Clarity",
          headerTintColor: "#2C5F5F",
          headerStyle: { backgroundColor: "#F5F1E8" },
        }}
      />
    </Stack.Navigator>
  );
}
