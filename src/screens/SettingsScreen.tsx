import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, Switch, ActivityIndicator, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useSettingsStore } from "../state/settingsStore";
import { useDumpStore } from "../state/dumpStore";
import { useStreakStore } from "../state/streakStore";
import Animated, { FadeIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import type { WritingStyle, RewriteLevel, Language } from "../types/dump";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/RootNavigator";
import notificationService from "../services/notificationService";
import PaywallScreen from "./PaywallScreen";
import { LinearGradient } from "expo-linear-gradient";
import { format } from "date-fns";
import { signOut as supabaseSignOut } from "../api/supabase";

const LANGUAGES = [
  { code: "en" as Language, name: "English" },
  { code: "es" as Language, name: "Español" },
  { code: "fr" as Language, name: "Français" },
  { code: "de" as Language, name: "Deutsch" },
  { code: "it" as Language, name: "Italiano" },
  { code: "pt" as Language, name: "Português" },
  { code: "zh" as Language, name: "中文" },
  { code: "ja" as Language, name: "日本語" },
  { code: "ko" as Language, name: "한국어" },
  { code: "ar" as Language, name: "العربية" },
  { code: "hi" as Language, name: "हिन्दी" },
  { code: "ru" as Language, name: "Русский" },
];

const WRITING_STYLES: { value: WritingStyle; label: string; description: string }[] = [
  { value: "casual", label: "Casual", description: "Friendly and conversational" },
  { value: "professional", label: "Professional", description: "Polished and business-like" },
  { value: "creative", label: "Creative", description: "Expressive and imaginative" },
  { value: "concise", label: "Concise", description: "Brief and to the point" },
  { value: "detailed", label: "Detailed", description: "Comprehensive and thorough" },
];

const REWRITE_LEVELS: { value: RewriteLevel; label: string; description: string }[] = [
  { value: "minimal", label: "Minimal", description: "Light touch-ups only" },
  { value: "moderate", label: "Moderate", description: "Balance clarity and originality" },
  { value: "extensive", label: "Extensive", description: "Full restructure and polish" },
];

const FOLDER_COLORS = [
  "#EF4444", "#F97316", "#F59E0B", "#84CC16",
  "#10B981", "#14B8A6", "#06B6D4", "#3B82F6",
  "#6366F1", "#8B5CF6", "#A855F7", "#EC4899"
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [showLanguages, setShowLanguages] = useState(false);
  const [showWritingStyle, setShowWritingStyle] = useState(false);
  const [showRewriteLevel, setShowRewriteLevel] = useState(false);
  const [showFolders, setShowFolders] = useState(false);
  const [showAddFolder, setShowAddFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [selectedColor, setSelectedColor] = useState(FOLDER_COLORS[0]);
  const [showPaywall, setShowPaywall] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [showExportSuccess, setShowExportSuccess] = useState(false);

  const userTier = useSettingsStore((s) => s.userTier);
  const userName = useSettingsStore((s) => s.userName);
  const userEmail = useSettingsStore((s) => s.userEmail);
  const inputLanguage = useSettingsStore((s) => s.inputLanguage);
  const outputLanguage = useSettingsStore((s) => s.outputLanguage);
  const writingStyle = useSettingsStore((s) => s.writingStyle);
  const rewriteLevel = useSettingsStore((s) => s.rewriteLevel);
  const folders = useSettingsStore((s) => s.folders);
  const isSignedIn = useSettingsStore((s) => s.isSignedIn);
  const authUser = useSettingsStore((s) => s.authUser);
  const signOut = useSettingsStore((s) => s.signOut);

  const dumps = useDumpStore((s) => s.dumps);
  const setUserTier = useSettingsStore((s) => s.setUserTier);

  const setInputLanguage = useSettingsStore((s) => s.setInputLanguage);
  const setOutputLanguage = useSettingsStore((s) => s.setOutputLanguage);
  const setWritingStyle = useSettingsStore((s) => s.setWritingStyle);
  const setRewriteLevel = useSettingsStore((s) => s.setRewriteLevel);
  const addFolder = useSettingsStore((s) => s.addFolder);
  const deleteFolder = useSettingsStore((s) => s.deleteFolder);

  // Streak & notification store
  const notificationEnabled = useStreakStore((s) => s.notificationEnabled);
  const notificationTime = useStreakStore((s) => s.notificationTime);
  const setNotificationEnabled = useStreakStore((s) => s.setNotificationEnabled);
  const setNotificationTime = useStreakStore((s) => s.setNotificationTime);
  const currentStreak = useStreakStore((s) => s.currentStreak);
  const getNextMilestone = useStreakStore((s) => s.getNextMilestone);

  const handleToggle = (value: boolean, setter: (val: boolean) => void) => {
    Haptics.selectionAsync();
    setter(value);
  };

  const handleNotificationToggle = async (enabled: boolean) => {
    Haptics.selectionAsync();
    if (enabled) {
      const hasPermission = await notificationService.requestPermissions();
      if (hasPermission) {
        setNotificationEnabled(true);
        const nextMilestone = getNextMilestone();
        await notificationService.setupNotifications(
          {
            enabled: true,
            morningTime: "09:00",
            eveningTime: "21:00",
            streakReminders: true,
          },
          currentStreak,
          nextMilestone?.days
        );
      }
    } else {
      setNotificationEnabled(false);
      await notificationService.cancelAllNotifications();
    }
  };

  const handleSelectLanguage = (type: "input" | "output", language: Language) => {
    Haptics.selectionAsync();
    if (type === "input") {
      setInputLanguage(language);
    } else {
      setOutputLanguage(language);
    }
  };

  const handleSelectWritingStyle = (style: WritingStyle) => {
    Haptics.selectionAsync();
    setWritingStyle(style);
    setShowWritingStyle(false);
  };

  const handleSelectRewriteLevel = (level: RewriteLevel) => {
    Haptics.selectionAsync();
    setRewriteLevel(level);
    setShowRewriteLevel(false);
  };

  const handleAddFolder = () => {
    if (!newFolderName.trim()) return;

    addFolder(newFolderName.trim(), selectedColor);
    setNewFolderName("");
    setShowAddFolder(false);
    setSelectedColor(FOLDER_COLORS[0]);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleDeleteFolder = (id: string) => {
    deleteFolder(id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const getCurrentLanguageName = (code: Language) => {
    return LANGUAGES.find((l) => l.code === code)?.name || "English";
  };

  const handleExportDumps = async () => {
    if (dumps.length === 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }

    setIsExporting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        setIsExporting(false);
        return;
      }

      // Create export content
      const exportData = dumps.map((dump) => {
        const folder = folders.find((f) => f.id === dump.folderId);
        return {
          heading: dump.heading || "Untitled",
          text: dump.text,
          mood: dump.mood || "-",
          category: dump.category || "-",
          folder: folder?.name || "-",
          date: format(new Date(dump.createdAt), "MMM d, yyyy h:mm a"),
          aiSummary: dump.aiSummary || "-",
          aiSuggestion: dump.aiSuggestion || "-",
        };
      });

      // Create formatted text content
      let textContent = "# Mindora Export\n";
      textContent += `# Exported on ${format(new Date(), "MMMM d, yyyy")}\n`;
      textContent += `# Total thoughts: ${dumps.length}\n\n`;
      textContent += "---\n\n";

      exportData.forEach((dump, index) => {
        textContent += `## ${index + 1}. ${dump.heading}\n\n`;
        textContent += `**Date:** ${dump.date}\n`;
        textContent += `**Mood:** ${dump.mood}\n`;
        textContent += `**Category:** ${dump.category}\n`;
        textContent += `**Folder:** ${dump.folder}\n\n`;
        textContent += `### Content\n${dump.text}\n\n`;
        if (dump.aiSummary !== "-") {
          textContent += `### AI Summary\n${dump.aiSummary}\n\n`;
        }
        if (dump.aiSuggestion !== "-") {
          textContent += `### AI Suggestion\n${dump.aiSuggestion}\n\n`;
        }
        textContent += "---\n\n";
      });

      // Write to file
      const fileName = `mindora_export_${format(new Date(), "yyyy-MM-dd")}.txt`;
      const filePath = `${FileSystem.cacheDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(filePath, textContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      // Share the file
      await Sharing.shareAsync(filePath, {
        mimeType: "text/plain",
        dialogTitle: "Export Mindora Thoughts",
        UTI: "public.plain-text",
      });

      setShowExportSuccess(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => setShowExportSuccess(false), 2000);
    } catch (error) {
      console.error("Export error:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1 px-6 pt-4" showsVerticalScrollIndicator={false}>
        {/* Subscription Card */}
        {userTier === "free" ? (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowPaywall(true);
            }}
            className="mb-6 rounded-3xl overflow-hidden"
            style={{
              shadowColor: "#2C5F5F",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.2,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            <LinearGradient
              colors={["#2C5F5F", "#1a4545"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ padding: 20 }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <View className="flex-row items-center mb-2">
                    <Ionicons name="diamond" size={18} color="#FFD700" />
                    <Text className="text-white font-bold text-lg ml-2">Upgrade to Pro</Text>
                  </View>
                  <Text className="text-white/70 text-sm leading-5">
                    Unlimited transforms, rewrites, 20-min recordings & more
                  </Text>
                </View>
                <View className="w-12 h-12 rounded-full bg-white/20 items-center justify-center">
                  <Ionicons name="arrow-forward" size={22} color="#fff" />
                </View>
              </View>
              <View className="flex-row items-center mt-4 pt-4 border-t border-white/20">
                <View className="flex-row items-center mr-4">
                  <Ionicons name="checkmark-circle" size={16} color="#5FAAAA" />
                  <Text className="text-white/80 text-xs ml-1">20-min voice</Text>
                </View>
                <View className="flex-row items-center mr-4">
                  <Ionicons name="checkmark-circle" size={16} color="#5FAAAA" />
                  <Text className="text-white/80 text-xs ml-1">Unlimited AI</Text>
                </View>
                <View className="flex-row items-center">
                  <Ionicons name="checkmark-circle" size={16} color="#5FAAAA" />
                  <Text className="text-white/80 text-xs ml-1">All formats</Text>
                </View>
              </View>
            </LinearGradient>
          </Pressable>
        ) : (
          <View className="mb-6 rounded-3xl overflow-hidden bg-primary/10 border border-primary/20 p-5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className="w-12 h-12 rounded-full bg-primary items-center justify-center">
                  <Ionicons name="diamond" size={22} color="#fff" />
                </View>
                <View className="ml-3">
                  <Text className="text-primary font-bold text-lg">Mindora Pro</Text>
                  <Text className="text-lightText text-sm">All features unlocked</Text>
                </View>
              </View>
              <View className="bg-primary/20 px-3 py-1 rounded-full">
                <Text className="text-primary text-xs font-semibold">ACTIVE</Text>
              </View>
            </View>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setUserTier("free");
              }}
              className="mt-4 pt-4 border-t border-primary/20"
            >
              <Text className="text-red-500 text-sm text-center font-medium">Cancel Subscription</Text>
            </Pressable>
          </View>
        )}

        {/* Account Section */}
        {isSignedIn && authUser?.provider !== "none" ? (
          <View className="mb-6">
            <View className="bg-card rounded-2xl p-4 border border-gray-200">
              <View className="flex-row items-center">
                {authUser?.photoUrl ? (
                  <View className="w-12 h-12 rounded-full overflow-hidden bg-gray-200">
                    <Image
                      source={{ uri: authUser.photoUrl }}
                      style={{ width: 48, height: 48 }}
                    />
                  </View>
                ) : (
                  <View className="w-12 h-12 rounded-full bg-primary items-center justify-center">
                    <Text className="text-white text-lg font-bold">
                      {(authUser?.name || userName || "U").charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View className="ml-3 flex-1">
                  <Text className="text-base font-semibold text-darkText">
                    {authUser?.name || userName || "User"}
                  </Text>
                  <Text className="text-sm text-lightText">
                    {authUser?.email || userEmail || "No email"}
                  </Text>
                </View>
                <View className="flex-row items-center">
                  {authUser?.provider === "google" ? (
                    <Ionicons name="logo-google" size={16} color="#6B6B6B" />
                  ) : authUser?.provider === "email" ? (
                    <Ionicons name="mail-outline" size={16} color="#6B6B6B" />
                  ) : null}
                  <Text className="text-xs text-lightText ml-1">Connected</Text>
                </View>
              </View>
              <Pressable
                onPress={async () => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  await supabaseSignOut();
                  signOut();
                  navigation.reset({
                    index: 0,
                    routes: [{ name: "SignIn" }],
                  });
                }}
                className="mt-4 pt-4 border-t border-gray-200"
              >
                <Text className="text-red-500 text-sm text-center font-medium">Sign Out</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              navigation.navigate("SignIn");
            }}
            className="mb-6"
          >
            <View className="bg-card rounded-2xl p-4 border border-gray-200 flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className="w-12 h-12 rounded-full bg-primary/10 items-center justify-center">
                  <Ionicons name="person-outline" size={24} color="#2C5F5F" />
                </View>
                <View className="ml-3">
                  <Text className="text-base font-semibold text-darkText">Sign In</Text>
                  <Text className="text-sm text-lightText">Sync across devices</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B6B6B" />
            </View>
          </Pressable>
        )}

        {/* AI Settings */}
        <View className="mb-6">
          <Text className="text-xl font-bold text-darkText mb-4">AI Settings</Text>

          {/* Language Settings */}
          <Pressable
            onPress={() => setShowLanguages(!showLanguages)}
            className="mb-4"
          >
            <View className="flex-row items-center justify-between py-4 border-b border-gray-200">
              <View className="flex-row items-center flex-1">
                <Ionicons name="language-outline" size={22} color="#2C5F5F" />
                <View className="ml-3 flex-1">
                  <Text className="text-base font-medium text-darkText">Languages</Text>
                  <Text className="text-sm text-lightText mt-0.5">
                    {getCurrentLanguageName(inputLanguage)} → {getCurrentLanguageName(outputLanguage)}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={showLanguages ? "chevron-up" : "chevron-down"}
                size={20}
                color="#6B6B6B"
              />
            </View>
          </Pressable>

          {showLanguages && (
            <Animated.View entering={FadeIn.duration(300)} className="mb-4 px-2">
              <Text className="text-sm font-semibold text-lightText mb-3">Input Language</Text>
              <View className="flex-row flex-wrap mb-4">
                {LANGUAGES.map((lang) => (
                  <Pressable
                    key={`input-${lang.code}`}
                    onPress={() => handleSelectLanguage("input", lang.code)}
                    className={`px-4 py-2 rounded-full mr-2 mb-2 ${
                      inputLanguage === lang.code
                        ? "bg-primary"
                        : "bg-card border border-gray-200"
                    }`}
                  >
                    <Text
                      className={`text-sm font-medium ${
                        inputLanguage === lang.code ? "text-white" : "text-darkText"
                      }`}
                    >
                      {lang.name}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text className="text-sm font-semibold text-lightText mb-3">Output Language</Text>
              <View className="flex-row flex-wrap">
                {LANGUAGES.map((lang) => (
                  <Pressable
                    key={`output-${lang.code}`}
                    onPress={() => handleSelectLanguage("output", lang.code)}
                    className={`px-4 py-2 rounded-full mr-2 mb-2 ${
                      outputLanguage === lang.code
                        ? "bg-primary"
                        : "bg-card border border-gray-200"
                    }`}
                  >
                    <Text
                      className={`text-sm font-medium ${
                        outputLanguage === lang.code ? "text-white" : "text-darkText"
                      }`}
                    >
                      {lang.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          )}

          {/* Writing Style */}
          <Pressable
            onPress={() => setShowWritingStyle(!showWritingStyle)}
            className="mb-4"
          >
            <View className="flex-row items-center justify-between py-4 border-b border-gray-200">
              <View className="flex-row items-center flex-1">
                <Ionicons name="create-outline" size={22} color="#2C5F5F" />
                <View className="ml-3 flex-1">
                  <Text className="text-base font-medium text-darkText">Writing Style</Text>
                  <Text className="text-sm text-lightText mt-0.5 capitalize">
                    {writingStyle}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={showWritingStyle ? "chevron-up" : "chevron-down"}
                size={20}
                color="#6B6B6B"
              />
            </View>
          </Pressable>

          {showWritingStyle && (
            <Animated.View entering={FadeIn.duration(300)} className="mb-4 px-2">
              {WRITING_STYLES.map((style) => (
                <Pressable
                  key={style.value}
                  onPress={() => handleSelectWritingStyle(style.value)}
                  className={`p-4 rounded-2xl mb-2 ${
                    writingStyle === style.value
                      ? "bg-primary/10 border border-primary"
                      : "bg-card border border-gray-200"
                  }`}
                >
                  <Text
                    className={`text-base font-semibold mb-1 ${
                      writingStyle === style.value ? "text-primary" : "text-darkText"
                    }`}
                  >
                    {style.label}
                  </Text>
                  <Text className="text-sm text-lightText">{style.description}</Text>
                </Pressable>
              ))}
            </Animated.View>
          )}

          {/* Rewrite Level */}
          <Pressable
            onPress={() => setShowRewriteLevel(!showRewriteLevel)}
            className="mb-4"
          >
            <View className="flex-row items-center justify-between py-4 border-b border-gray-200">
              <View className="flex-row items-center flex-1">
                <Ionicons name="options-outline" size={22} color="#2C5F5F" />
                <View className="ml-3 flex-1">
                  <Text className="text-base font-medium text-darkText">Rewrite Level</Text>
                  <Text className="text-sm text-lightText mt-0.5 capitalize">
                    {rewriteLevel}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={showRewriteLevel ? "chevron-up" : "chevron-down"}
                size={20}
                color="#6B6B6B"
              />
            </View>
          </Pressable>

          {showRewriteLevel && (
            <Animated.View entering={FadeIn.duration(300)} className="mb-4 px-2">
              {REWRITE_LEVELS.map((level) => (
                <Pressable
                  key={level.value}
                  onPress={() => handleSelectRewriteLevel(level.value)}
                  className={`p-4 rounded-2xl mb-2 ${
                    rewriteLevel === level.value
                      ? "bg-primary/10 border border-primary"
                      : "bg-card border border-gray-200"
                  }`}
                >
                  <Text
                    className={`text-base font-semibold mb-1 ${
                      rewriteLevel === level.value ? "text-primary" : "text-darkText"
                    }`}
                  >
                    {level.label}
                  </Text>
                  <Text className="text-sm text-lightText">{level.description}</Text>
                </Pressable>
              ))}
            </Animated.View>
          )}
        </View>

        {/* Folders */}
        <View className="mb-6">
          <Pressable
            onPress={() => setShowFolders(!showFolders)}
            className="flex-row items-center justify-between py-4 border-b border-gray-200 mb-4"
          >
            <View className="flex-row items-center">
              <Ionicons name="folder-outline" size={24} color="#2C5F5F" />
              <Text className="text-xl font-bold text-darkText ml-3">
                Folders
              </Text>
            </View>
            <Ionicons
              name={showFolders ? "chevron-up" : "chevron-down"}
              size={20}
              color="#6B6B6B"
            />
          </Pressable>

          {showFolders && (
            <Animated.View entering={FadeIn.duration(300)} className="mb-4">
              {folders.map((folder) => (
                <View
                  key={folder.id}
                  className="flex-row items-center justify-between p-4 bg-card rounded-2xl mb-2 border border-gray-200"
                >
                  <View className="flex-row items-center flex-1">
                    <View
                      className="w-10 h-10 rounded-full items-center justify-center"
                      style={{ backgroundColor: folder.color }}
                    >
                      <Ionicons name="folder" size={20} color="white" />
                    </View>
                    <Text className="text-base font-medium text-darkText ml-3">
                      {folder.name}
                    </Text>
                  </View>
                  <Pressable onPress={() => handleDeleteFolder(folder.id)}>
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                  </Pressable>
                </View>
              ))}

              {showAddFolder ? (
                <Animated.View
                  entering={FadeIn.duration(300)}
                  className="bg-card rounded-2xl p-4 border border-primary"
                >
                  <TextInput
                    className="text-base text-darkText mb-3"
                    placeholder="Folder name"
                    placeholderTextColor="#9CA3AF"
                    value={newFolderName}
                    onChangeText={setNewFolderName}
                    autoFocus
                  />
                  <Text className="text-sm font-medium text-lightText mb-2">Color</Text>
                  <View className="flex-row flex-wrap mb-3">
                    {FOLDER_COLORS.map((color) => (
                      <Pressable
                        key={color}
                        onPress={() => {
                          setSelectedColor(color);
                          Haptics.selectionAsync();
                        }}
                        className="mr-2 mb-2"
                      >
                        <View
                          className={`w-10 h-10 rounded-full ${
                            selectedColor === color ? "border-2 border-darkText" : ""
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      </Pressable>
                    ))}
                  </View>
                  <View className="flex-row space-x-2">
                    <Pressable
                      onPress={handleAddFolder}
                      disabled={!newFolderName.trim()}
                      className={`flex-1 py-3 rounded-2xl mr-2 ${
                        newFolderName.trim() ? "bg-primary" : "bg-gray-200"
                      }`}
                    >
                      <Text
                        className={`text-center font-semibold ${
                          newFolderName.trim() ? "text-white" : "text-gray-400"
                        }`}
                      >
                        Add
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setShowAddFolder(false);
                        setNewFolderName("");
                        setSelectedColor(FOLDER_COLORS[0]);
                      }}
                      className="flex-1 py-3 rounded-2xl bg-gray-200 ml-2"
                    >
                      <Text className="text-center font-semibold text-darkText">
                        Cancel
                      </Text>
                    </Pressable>
                  </View>
                </Animated.View>
              ) : (
                <Pressable
                  onPress={() => setShowAddFolder(true)}
                  className="py-4 rounded-2xl bg-card border border-dashed border-primary/50 items-center"
                >
                  <Ionicons name="add-circle-outline" size={24} color="#2C5F5F" />
                  <Text className="text-base font-medium text-primary mt-1">
                    Add Folder
                  </Text>
                </Pressable>
              )}
            </Animated.View>
          )}
        </View>

        {/* Notifications */}
        <View className="mb-6">
          <Text className="text-xl font-bold text-darkText mb-4">Notifications</Text>

          {/* Notification Toggle */}
          <View className="bg-card rounded-2xl p-4 mb-2 border border-gray-200">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                <Ionicons name="notifications-outline" size={22} color="#2C5F5F" />
                <View className="ml-3 flex-1">
                  <Text className="text-base text-darkText">Daily Reminders</Text>
                  <Text className="text-xs text-lightText">Get reminded to dump your thoughts</Text>
                </View>
              </View>
              <Switch
                value={notificationEnabled}
                onValueChange={handleNotificationToggle}
                trackColor={{ false: "#D1D5DB", true: "#2C5F5F" }}
                thumbColor="white"
              />
            </View>
          </View>

          {notificationEnabled && (
            <Animated.View entering={FadeIn.duration(200)}>
              <View className="bg-card rounded-2xl p-4 border border-gray-200">
                <View className="flex-row items-center">
                  <Ionicons name="time-outline" size={22} color="#2C5F5F" />
                  <View className="ml-3 flex-1">
                    <Text className="text-base text-darkText">Reminder Schedule</Text>
                    <Text className="text-xs text-lightText">Morning at 9:00 AM, Evening at 9:00 PM</Text>
                  </View>
                  <Ionicons name="checkmark-circle" size={22} color="#22C55E" />
                </View>
              </View>
            </Animated.View>
          )}
        </View>

        {/* Privacy & Security */}
        <View className="mb-6">
          <Text className="text-xl font-bold text-darkText mb-4">Privacy & Security</Text>

          {/* Face ID - Coming Soon */}
          <View className="bg-card rounded-2xl p-4 mb-2 border border-gray-200 opacity-60">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                <Ionicons name="finger-print-outline" size={22} color="#2C5F5F" />
                <View className="ml-3">
                  <Text className="text-base text-darkText">Face ID Lock</Text>
                  <Text className="text-xs text-lightText">Coming soon</Text>
                </View>
              </View>
              <View className="bg-gray-200 px-2 py-1 rounded-full">
                <Text className="text-xs text-lightText font-medium">SOON</Text>
              </View>
            </View>
          </View>

          {/* iCloud Backup - Coming Soon */}
          <View className="bg-card rounded-2xl p-4 border border-gray-200 opacity-60">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                <Ionicons name="cloud-outline" size={22} color="#2C5F5F" />
                <View className="ml-3">
                  <Text className="text-base text-darkText">iCloud Backup</Text>
                  <Text className="text-xs text-lightText">Coming soon</Text>
                </View>
              </View>
              <View className="bg-gray-200 px-2 py-1 rounded-full">
                <Text className="text-xs text-lightText font-medium">SOON</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Data & Export */}
        <View className="mb-6">
          <Text className="text-xl font-bold text-darkText mb-4">Data</Text>

          {/* Export Dumps */}
          <Pressable
            onPress={handleExportDumps}
            disabled={isExporting || dumps.length === 0}
            className={`bg-card rounded-2xl p-4 border border-gray-200 ${dumps.length === 0 ? "opacity-50" : ""}`}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                <Ionicons name="download-outline" size={22} color="#2C5F5F" />
                <View className="ml-3">
                  <Text className="text-base text-darkText">Export Thoughts</Text>
                  <Text className="text-xs text-lightText">
                    {dumps.length === 0
                      ? "No thoughts to export"
                      : `Download ${dumps.length} thought${dumps.length === 1 ? "" : "s"} as text file`}
                  </Text>
                </View>
              </View>
              {isExporting ? (
                <ActivityIndicator size="small" color="#2C5F5F" />
              ) : showExportSuccess ? (
                <Ionicons name="checkmark-circle" size={22} color="#22C55E" />
              ) : (
                <Ionicons name="chevron-forward" size={20} color="#6B6B6B" />
              )}
            </View>
          </Pressable>
        </View>

        {/* Bottom Padding */}
        <View style={{ height: insets.bottom + 40 }} />
      </ScrollView>

      {/* Paywall */}
      <PaywallScreen
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
        trigger="general"
      />
    </View>
  );
}
