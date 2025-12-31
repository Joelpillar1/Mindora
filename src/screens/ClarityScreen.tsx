import React, { useEffect, useState, useRef } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, TextInput, Keyboard, Dimensions } from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { useDumpStore } from "../state/dumpStore";
import { useSettingsStore, FREE_RECORDING_LIMIT_SECONDS, PRO_RECORDING_LIMIT_SECONDS } from "../state/settingsStore";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn, FadeInDown, FadeInUp, FadeInRight, useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSpring, withDelay, Easing, interpolate, SlideInRight } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { transcribeAudio } from "../api/transcribe-audio";
import { ContentFormat, WritingStyle, RewriteLevel } from "../types/dump";
import SharePreviewModal from "../components/SharePreviewModal";
import PaywallScreen from "./PaywallScreen";
import { format } from "date-fns";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Sound effect for copy
const copySoundFile = require("../../assets/blip.m4a");

const FORMATS: { id: ContentFormat; name: string; icon: string }[] = [
  { id: "list", name: "List", icon: "list" },
  { id: "post", name: "Post", icon: "create-outline" },
  { id: "advert", name: "Ad Copy", icon: "megaphone-outline" },
  { id: "blog", name: "Blog", icon: "reader-outline" },
  { id: "twitter", name: "Twitter", icon: "logo-twitter" },
  { id: "linkedin", name: "LinkedIn", icon: "logo-linkedin" },
  { id: "newsletter", name: "Email", icon: "mail-outline" },
  { id: "podcast", name: "Podcast", icon: "mic-outline" },
  { id: "youtube", name: "YouTube", icon: "logo-youtube" },
  { id: "instagram", name: "Instagram", icon: "logo-instagram" },
  { id: "article", name: "Article", icon: "document-text-outline" },
  { id: "press-release", name: "Press", icon: "newspaper-outline" },
];

const STYLES: { id: WritingStyle; name: string; desc: string }[] = [
  { id: "casual", name: "Casual", desc: "Friendly and conversational" },
  { id: "professional", name: "Professional", desc: "Formal and polished" },
  { id: "creative", name: "Creative", desc: "Expressive and artistic" },
  { id: "concise", name: "Concise", desc: "Short and to the point" },
  { id: "detailed", name: "Detailed", desc: "Thorough and comprehensive" },
];

const LEVELS: { id: RewriteLevel; name: string; desc: string }[] = [
  { id: "minimal", name: "Light", desc: "Minor polish and cleanup" },
  { id: "moderate", name: "Medium", desc: "Improve clarity and flow" },
  { id: "extensive", name: "Full", desc: "Complete transformation" },
];

export default function ClarityScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { dumpId } = route.params as { dumpId: string };

  // Core states
  const [isLoading, setIsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState("");
  const [editedHeading, setEditedHeading] = useState("");
  const [copied, setCopied] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showRewrite, setShowRewrite] = useState(false);
  const [showOriginalTranscript, setShowOriginalTranscript] = useState(false);
  const [transcriptCopied, setTranscriptCopied] = useState(false);

  // Rewrite states
  const [selectedStyle, setSelectedStyle] = useState<WritingStyle>("casual");
  const [selectedLevel, setSelectedLevel] = useState<RewriteLevel>("moderate");
  const [isRewriting, setIsRewriting] = useState(false);

  // Transform states
  const [selectedFormat, setSelectedFormat] = useState<ContentFormat | null>(null);
  const [isTransforming, setIsTransforming] = useState(false);
  const [transformResult, setTransformResult] = useState<string | null>(null);
  const [transformCopied, setTransformCopied] = useState(false);
  const [showTransformShare, setShowTransformShare] = useState(false);

  // Paywall states
  const [showPaywall, setShowPaywall] = useState(false);
  const [paywallTrigger, setPaywallTrigger] = useState<"transform" | "rewrite" | "recording" | "insights" | "general">("general");

  // Recording states
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Audio playback
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  // Store
  const dump = useDumpStore((s) => s.getDumpById(dumpId));
  const generateAIClarity = useDumpStore((s) => s.generateAIClarity);
  const updateDump = useDumpStore((s) => s.updateDump);
  const deleteDump = useDumpStore((s) => s.deleteDump);
  const formatAndStructureText = useDumpStore((s) => s.formatAndStructureText);
  const generateHeading = useDumpStore((s) => s.generateHeading);
  const transformToContent = useDumpStore((s) => s.transformToContent);
  const rewriteInStyle = useDumpStore((s) => s.rewriteInStyle);
  const userTier = useSettingsStore((s) => s.userTier);
  const canUseTransform = useSettingsStore((s) => s.canUseTransform);
  const canUseRewrite = useSettingsStore((s) => s.canUseRewrite);
  const incrementTransformUsage = useSettingsStore((s) => s.incrementTransformUsage);
  const getTransformsRemaining = useSettingsStore((s) => s.getTransformsRemaining);

  // Recording time limits: 2 min free, 20 min pro
  const maxRecordingTime = userTier === "pro" ? PRO_RECORDING_LIMIT_SECONDS : FREE_RECORDING_LIMIT_SECONDS;

  // Animations
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(1);

  useEffect(() => {
    if (isRecording && !isPaused) {
      pulseScale.value = withRepeat(
        withTiming(1.3, { duration: 800, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
      pulseOpacity.value = withRepeat(
        withTiming(0.4, { duration: 800, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else {
      pulseScale.value = withSpring(1);
      pulseOpacity.value = withSpring(1);
    }
  }, [isRecording, isPaused]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  // Load clarity on mount
  useEffect(() => {
    if (dump && !dump.aiSummary && !dump.aiSuggestion) {
      loadClarity();
    }
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      sound?.unloadAsync();
      recordingRef.current?.stopAndUnloadAsync().catch(() => {});
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [sound]);

  const loadClarity = async () => {
    setIsLoading(true);
    try {
      await generateAIClarity(dumpId);
    } catch (e) {
      console.error(e);
    }
    setIsLoading(false);
  };

  // Play copy sound effect
  const playCopySound = async () => {
    try {
      const { sound } = await Audio.Sound.createAsync(copySoundFile);
      await sound.playAsync();
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync();
        }
      });
    } catch (e) {
      // Silently fail if sound can't play
    }
  };

  // Copy handler
  const handleCopy = async () => {
    if (!dump) return;
    const text = dump.heading ? `${dump.heading}\n\n${dump.text}` : dump.text;
    await Clipboard.setStringAsync(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    playCopySound();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Edit handlers
  const startEdit = () => {
    if (!dump) return;
    setEditedHeading(dump.heading || "");
    setEditedText(dump.text);
    setIsEditing(true);
    Haptics.selectionAsync();
  };

  const cancelEdit = () => {
    setIsEditing(false);
    Keyboard.dismiss();
  };

  const saveEdit = () => {
    if (!dump || !editedText.trim()) return;
    updateDump(dumpId, {
      heading: editedHeading.trim() || undefined,
      text: editedText.trim(),
    });
    setIsEditing(false);
    Keyboard.dismiss();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  // Delete handler
  const handleDelete = () => {
    deleteDump(dumpId);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    navigation.goBack();
  };

  // Audio playback
  const togglePlayback = async () => {
    if (!dump?.voiceUrl) return;

    try {
      if (sound) {
        if (isPlaying) {
          await sound.pauseAsync();
          setIsPlaying(false);
        } else {
          await sound.playAsync();
          setIsPlaying(true);
        }
        return;
      }

      const fileInfo = await FileSystem.getInfoAsync(dump.voiceUrl);
      if (!fileInfo.exists) {
        updateDump(dumpId, { voiceUrl: undefined });
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: dump.voiceUrl },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded) {
            setDuration(status.durationMillis || 0);
            setPlaybackProgress(status.positionMillis || 0);
            if (status.didJustFinish) {
              setIsPlaying(false);
              setPlaybackProgress(0);
            }
          }
        }
      );

      setSound(newSound);
      setIsPlaying(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (e) {
      setIsPlaying(false);
      setSound(null);
    }
  };

  // Download/share audio
  const downloadAudio = async () => {
    if (!dump?.voiceUrl) return;

    try {
      const fileInfo = await FileSystem.getInfoAsync(dump.voiceUrl);
      if (!fileInfo.exists) {
        return;
      }

      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        return;
      }

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      // Share the audio file
      await Sharing.shareAsync(dump.voiceUrl, {
        mimeType: "audio/m4a",
        dialogTitle: "Save Voice Note",
        UTI: "public.audio",
      });
    } catch (e) {
      console.error("Error sharing audio:", e);
    }
  };

  // Rewrite handler - Pro only feature
  const handleRewrite = async () => {
    if (!dump) return;

    // Check if user can use rewrite (Pro only)
    if (!canUseRewrite()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setPaywallTrigger("rewrite");
      setShowPaywall(true);
      setShowRewrite(false);
      return;
    }

    setIsRewriting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const result = await rewriteInStyle(dump.text, selectedStyle, selectedLevel);
      updateDump(dumpId, {
        text: result,
        aiSummary: undefined,
        aiSuggestion: undefined,
      });
      await generateAIClarity(dumpId);
      setShowRewrite(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      console.error(e);
    }
    setIsRewriting(false);
  };

  // Transform handler
  const handleTransform = async (format: ContentFormat) => {
    if (!dump) return;

    // Check if user can use transform (free tier limit)
    if (!canUseTransform()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setPaywallTrigger("transform");
      setShowPaywall(true);
      return;
    }

    // Increment usage before starting
    if (!incrementTransformUsage()) {
      setPaywallTrigger("transform");
      setShowPaywall(true);
      return;
    }

    setSelectedFormat(format);
    setIsTransforming(true);
    setTransformResult(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const result = await transformToContent(dump.text, format);
      setTransformResult(result);
    } catch (e) {
      setTransformResult("Something went wrong. Please try again.");
    }
    setIsTransforming(false);
  };

  const copyTransform = async () => {
    if (!transformResult) return;
    await Clipboard.setStringAsync(transformResult);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    playCopySound();
    setTransformCopied(true);
    setTimeout(() => setTransformCopied(false), 2000);
  };

  // Recording handlers - Pro only feature (append to note)
  const startRecording = async () => {
    // Append recording is Pro only feature
    if (userTier !== "pro") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setPaywallTrigger("recording");
      setShowPaywall(true);
      return;
    }

    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== "granted") return;

      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);

      recordingRef.current = recording;
      setIsRecording(true);
      setIsPaused(false);
      setRecordingTime(0);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      timerRef.current = setInterval(() => {
        setRecordingTime((t) => {
          if (t >= maxRecordingTime - 1) {
            finishRecording();
            return t;
          }
          return t + 1;
        });
      }, 1000);
    } catch (e) {
      console.error(e);
    }
  };

  const pauseRecording = async () => {
    if (!recordingRef.current) return;
    if (isPaused) {
      await recordingRef.current.startAsync();
      timerRef.current = setInterval(() => {
        setRecordingTime((t) => {
          if (t >= maxRecordingTime - 1) {
            finishRecording();
            return t;
          }
          return t + 1;
        });
      }, 1000);
    } else {
      await recordingRef.current.pauseAsync();
      if (timerRef.current) clearInterval(timerRef.current);
    }
    setIsPaused(!isPaused);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const cancelRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    await recordingRef.current?.stopAndUnloadAsync().catch(() => {});
    recordingRef.current = null;
    setIsRecording(false);
    setIsPaused(false);
    setRecordingTime(0);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  };

  const finishRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRecording(false);
    setIsPaused(false);
    setRecordingTime(0);

    const recording = recordingRef.current;
    if (!recording || !dump) return;

    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    recordingRef.current = null;

    if (!uri) return;

    setIsProcessing(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    try {
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      const transcribed = await transcribeAudio(uri);
      const formatted = await formatAndStructureText(transcribed);
      const combined = `${dump.text}\n\n${formatted}`;
      const newHeading = await generateHeading(combined);

      updateDump(dumpId, {
        text: combined,
        rawTranscript: dump.rawTranscript ? `${dump.rawTranscript}\n\n${transcribed}` : transcribed,
        heading: newHeading,
        aiSummary: undefined,
        aiSuggestion: undefined,
      });

      await generateAIClarity(dumpId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      console.error(e);
    }
    setIsProcessing(false);
  };

  const uploadAudio = async () => {
    // Audio upload is Pro only feature
    if (userTier !== "pro") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setPaywallTrigger("recording");
      setShowPaywall(true);
      return;
    }

    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ["audio/*"], copyToCacheDirectory: true });
      if (result.canceled || !result.assets?.[0]?.uri || !dump) return;

      setIsProcessing(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const transcribed = await transcribeAudio(result.assets[0].uri);
      const formatted = await formatAndStructureText(transcribed);
      const combined = `${dump.text}\n\n${formatted}`;
      const newHeading = await generateHeading(combined);

      updateDump(dumpId, {
        text: combined,
        rawTranscript: dump.rawTranscript ? `${dump.rawTranscript}\n\n${transcribed}` : transcribed,
        heading: newHeading,
        aiSummary: undefined,
        aiSuggestion: undefined,
      });

      await generateAIClarity(dumpId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      console.error(e);
    }
    setIsProcessing(false);
  };

  const formatDuration = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
  };

  const formatRecTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  if (!dump) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <Text className="text-lightText text-base">Not found</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        {/* Header Section */}
        <Animated.View entering={FadeIn.duration(400)} className="px-6 pt-4 pb-6">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              {dump.mood && (
                <View className="w-12 h-12 rounded-2xl bg-primary/10 items-center justify-center mr-3">
                  <Text className="text-2xl">{dump.mood}</Text>
                </View>
              )}
              {dump.category && (
                <View
                  className="px-4 py-2 rounded-full"
                  style={{
                    backgroundColor: "rgba(44, 95, 95, 0.08)",
                    borderWidth: 1,
                    borderColor: "rgba(44, 95, 95, 0.15)",
                  }}
                >
                  <Text className="text-xs text-primary font-semibold tracking-wider uppercase">
                    {dump.category}
                  </Text>
                </View>
              )}
            </View>
            <View className="items-end">
              <Text className="text-[11px] text-lightText font-medium tracking-wide">
                {format(new Date(dump.createdAt), "MMM d, yyyy")}
              </Text>
              <Text className="text-[10px] text-lightText/50 mt-0.5">
                {format(new Date(dump.createdAt), "h:mm a")}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Main Content */}
        <Animated.View entering={FadeIn.duration(600)} className="px-6">
          {isEditing ? (
            <>
              <TextInput
                value={editedHeading}
                onChangeText={setEditedHeading}
                placeholder="Title"
                placeholderTextColor="#9CA3AF"
                className="text-2xl font-semibold text-darkText mb-4 tracking-tight"
                style={{ lineHeight: 32 }}
              />
              <TextInput
                value={editedText}
                onChangeText={setEditedText}
                placeholder="Your thought..."
                placeholderTextColor="#9CA3AF"
                multiline
                textAlignVertical="top"
                className="text-lg text-darkText leading-7 min-h-[120px]"
              />
              <View className="flex-row justify-end mt-6 pt-4 border-t border-primary/10">
                <Pressable onPress={cancelEdit} className="px-5 py-2.5 mr-3">
                  <Text className="text-base text-lightText font-medium">Cancel</Text>
                </Pressable>
                <Pressable onPress={saveEdit} className="px-6 py-2.5 bg-primary rounded-full">
                  <Text className="text-base text-white font-semibold">Save</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              {/* Voice Player */}
              {dump.voiceUrl && (
                <Animated.View entering={FadeInDown.delay(100).duration(500)}>
                  <View
                    className="flex-row items-center mb-6 p-4 rounded-2xl"
                    style={{
                      backgroundColor: "rgba(44, 95, 95, 0.08)",
                      borderWidth: 1,
                      borderColor: "rgba(44, 95, 95, 0.12)",
                    }}
                  >
                    <Pressable
                      onPress={togglePlayback}
                      className="w-12 h-12 rounded-full bg-primary items-center justify-center"
                    >
                      <Ionicons name={isPlaying ? "pause" : "play"} size={22} color="white" style={{ marginLeft: isPlaying ? 0 : 2 }} />
                    </Pressable>
                    <Pressable onPress={togglePlayback} className="flex-1 mx-4">
                      <Text className="text-xs text-primary font-semibold mb-2 tracking-wide">VOICE NOTE</Text>
                      <View className="h-1.5 bg-primary/20 rounded-full overflow-hidden">
                        <View
                          className="h-full bg-primary rounded-full"
                          style={{ width: duration > 0 ? `${(playbackProgress / duration) * 100}%` : "0%" }}
                        />
                      </View>
                    </Pressable>
                    <Text className="text-sm text-primary font-medium tabular-nums mr-3">
                      {formatDuration(duration)}
                    </Text>
                    <Pressable
                      onPress={downloadAudio}
                      className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center"
                    >
                      <Ionicons name="download-outline" size={20} color="#2C5F5F" />
                    </Pressable>
                  </View>
                </Animated.View>
              )}

              {/* Original Transcript - Above the thought */}
              {dump.rawTranscript && (
                <Animated.View entering={FadeInDown.delay(150).duration(500)} className="mb-6">
                  <Pressable
                    onPress={() => {
                      setShowOriginalTranscript(!showOriginalTranscript);
                      Haptics.selectionAsync();
                    }}
                    className="flex-row items-center justify-between py-3 px-4 rounded-xl"
                    style={{
                      backgroundColor: "rgba(156, 163, 175, 0.08)",
                      borderWidth: 1,
                      borderColor: "rgba(156, 163, 175, 0.15)",
                    }}
                  >
                    <View className="flex-row items-center">
                      <View className="w-8 h-8 rounded-full bg-lightText/10 items-center justify-center mr-3">
                        <Ionicons name="mic-outline" size={16} color="#9CA3AF" />
                      </View>
                      <View>
                        <Text className="text-xs text-lightText font-semibold tracking-wide uppercase">
                          Original Transcript
                        </Text>
                        <Text className="text-[11px] text-lightText/60 mt-0.5">
                          {showOriginalTranscript ? "Tap to collapse" : "Tap to expand"}
                        </Text>
                      </View>
                    </View>
                    <Ionicons
                      name={showOriginalTranscript ? "chevron-up" : "chevron-down"}
                      size={20}
                      color="#9CA3AF"
                    />
                  </Pressable>
                  {showOriginalTranscript && (
                    <Animated.View
                      entering={FadeIn.duration(200)}
                      className="mt-3 p-4 rounded-xl"
                      style={{
                        backgroundColor: "rgba(156, 163, 175, 0.05)",
                      }}
                    >
                      <Text className="text-sm text-lightText leading-6 italic">
                        {dump.rawTranscript}
                      </Text>
                      <Pressable
                        onPress={async () => {
                          if (dump.rawTranscript) {
                            await Clipboard.setStringAsync(dump.rawTranscript);
                            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                            playCopySound();
                            setTranscriptCopied(true);
                            setTimeout(() => setTranscriptCopied(false), 2000);
                          }
                        }}
                        className="flex-row items-center self-end mt-3 py-2 px-3 rounded-full"
                        style={{ backgroundColor: "rgba(156, 163, 175, 0.1)" }}
                      >
                        <Ionicons
                          name={transcriptCopied ? "checkmark" : "copy-outline"}
                          size={14}
                          color={transcriptCopied ? "#2C5F5F" : "#9CA3AF"}
                        />
                        <Text className={`text-xs ml-1.5 font-medium ${transcriptCopied ? "text-primary" : "text-lightText"}`}>
                          {transcriptCopied ? "Copied" : "Copy transcript"}
                        </Text>
                      </Pressable>
                    </Animated.View>
                  )}
                </Animated.View>
              )}

              {/* Main Thought Content */}
              <Animated.View entering={FadeInDown.delay(200).duration(500)}>
                {dump.heading && dump.heading.trim() !== "" && dump.heading.replace(/^["']|["']$/g, "").trim() !== "" && (
                  <Text className="text-[28px] font-bold text-darkText mb-5 tracking-tight leading-tight">
                    {dump.heading.replace(/^["']|["']$/g, "").trim()}
                  </Text>
                )}
                <Text className="text-[17px] text-darkText leading-8" style={{ letterSpacing: 0.2 }}>
                  {dump.text}
                </Text>
              </Animated.View>
            </>
          )}
        </Animated.View>

        {/* Insight Section */}
        <Animated.View entering={FadeInDown.delay(300).duration(600)} className="px-6 mt-10">
          <View className="flex-row items-center justify-between mb-5">
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center mr-3">
                <Ionicons name="sparkles" size={16} color="#2C5F5F" />
              </View>
              <Text className="text-sm text-darkText font-semibold tracking-wide">Insight</Text>
            </View>
            <Pressable
              onPress={loadClarity}
              disabled={isLoading}
              className="flex-row items-center py-2 px-3 rounded-full"
              style={{
                backgroundColor: "rgba(44, 95, 95, 0.08)",
              }}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#2C5F5F" />
              ) : (
                <>
                  <Ionicons name="refresh" size={14} color="#2C5F5F" />
                  <Text className="text-xs text-primary font-medium ml-1.5">Refresh</Text>
                </>
              )}
            </Pressable>
          </View>

          {isLoading ? (
            <View className="py-12 items-center">
              <View className="w-12 h-12 rounded-full bg-primary/10 items-center justify-center mb-4">
                <ActivityIndicator size="small" color="#2C5F5F" />
              </View>
              <Text className="text-sm text-lightText">Analyzing your thought...</Text>
            </View>
          ) : (
            <>
              <Text className="text-[15px] text-darkText leading-7" style={{ letterSpacing: 0.1 }}>
                {dump.aiSummary || "Tap refresh to generate insight."}
              </Text>
              {dump.aiSuggestion && (
                <View
                  className="mt-5 p-4 rounded-2xl"
                  style={{
                    backgroundColor: "rgba(44, 95, 95, 0.06)",
                    borderLeftWidth: 3,
                    borderLeftColor: "#2C5F5F",
                  }}
                >
                  <View className="flex-row items-center mb-2">
                    <Ionicons name="bulb-outline" size={14} color="#2C5F5F" />
                    <Text className="text-xs text-primary font-semibold ml-1.5 tracking-wide">SUGGESTION</Text>
                  </View>
                  <Text className="text-sm text-darkText leading-6">{dump.aiSuggestion}</Text>
                </View>
              )}
            </>
          )}
        </Animated.View>

        {/* Divider */}
        <View className="mx-6 my-8 h-px bg-primary/10" />

        {/* Transform Section */}
        <Animated.View entering={FadeInDown.delay(400).duration(600)} className="px-6">
          <View className="flex-row items-center justify-between mb-5">
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center mr-3">
                <Ionicons name="color-wand-outline" size={16} color="#2C5F5F" />
              </View>
              <View>
                <Text className="text-sm text-darkText font-semibold tracking-wide">Transform</Text>
                {userTier === "free" && (
                  <Text className="text-[10px] text-lightText mt-0.5">
                    {getTransformsRemaining()} of 3 left this month
                  </Text>
                )}
              </View>
            </View>
            {transformResult ? (
              <Pressable
                onPress={() => { setTransformResult(null); setSelectedFormat(null); }}
                className="py-2 px-3 rounded-full"
                style={{ backgroundColor: "rgba(156, 163, 175, 0.1)" }}
              >
                <Text className="text-xs text-lightText font-medium">Clear</Text>
              </Pressable>
            ) : userTier === "free" ? (
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setPaywallTrigger("transform");
                  setShowPaywall(true);
                }}
                className="flex-row items-center py-1.5 px-3 rounded-full"
                style={{ backgroundColor: "rgba(44, 95, 95, 0.1)" }}
              >
                <Ionicons name="diamond" size={12} color="#2C5F5F" />
                <Text className="text-[11px] text-primary font-semibold ml-1">Unlimited</Text>
              </Pressable>
            ) : null}
          </View>

          {isTransforming ? (
            <View className="py-12 items-center">
              <View className="w-12 h-12 rounded-full bg-primary/10 items-center justify-center mb-4">
                <ActivityIndicator size="small" color="#2C5F5F" />
              </View>
              <Text className="text-sm text-lightText">
                Creating {FORMATS.find(f => f.id === selectedFormat)?.name}...
              </Text>
            </View>
          ) : transformResult ? (
            <>
              <View
                className="rounded-2xl p-5 mb-4"
                style={{
                  backgroundColor: "rgba(44, 95, 95, 0.04)",
                  borderWidth: 1,
                  borderColor: "rgba(44, 95, 95, 0.1)",
                  maxHeight: 240,
                }}
              >
                <ScrollView showsVerticalScrollIndicator={false}>
                  <Text className="text-[15px] text-darkText leading-7">{transformResult}</Text>
                </ScrollView>
              </View>
              <View className="flex-row">
                <Pressable
                  onPress={copyTransform}
                  className="flex-1 py-4 rounded-2xl items-center mr-2"
                  style={{
                    backgroundColor: "#2C5F5F",
                  }}
                >
                  <View className="flex-row items-center">
                    <Ionicons name={transformCopied ? "checkmark" : "copy-outline"} size={18} color="#fff" />
                    <Text className="text-base text-white font-semibold ml-2">{transformCopied ? "Copied" : "Copy"}</Text>
                  </View>
                </Pressable>
                <Pressable
                  onPress={() => setShowTransformShare(true)}
                  className="flex-1 py-4 rounded-2xl items-center ml-2"
                  style={{
                    backgroundColor: "rgba(44, 95, 95, 0.1)",
                  }}
                >
                  <View className="flex-row items-center">
                    <Ionicons name="share-outline" size={18} color="#2C5F5F" />
                    <Text className="text-base text-primary font-semibold ml-2">Share</Text>
                  </View>
                </Pressable>
              </View>
            </>
          ) : (
            <View className="flex-row flex-wrap -mx-1.5">
              {FORMATS.map((f, index) => (
                <Animated.View
                  key={f.id}
                  entering={FadeInDown.delay(450 + index * 30).duration(400)}
                  className="w-1/4 p-1.5"
                >
                  <Pressable
                    onPress={() => handleTransform(f.id)}
                    className="py-4 rounded-2xl items-center"
                    style={{
                      backgroundColor: "rgba(44, 95, 95, 0.06)",
                      borderWidth: 1,
                      borderColor: "rgba(44, 95, 95, 0.08)",
                    }}
                  >
                    <Ionicons name={f.icon as any} size={22} color="#2C5F5F" />
                    <Text className="text-[11px] text-darkText mt-2 font-medium">{f.name}</Text>
                  </Pressable>
                </Animated.View>
              ))}
            </View>
          )}
        </Animated.View>

      </ScrollView>

      {/* Premium Floating Action Bar */}
      {!isEditing && !isRecording && !isProcessing && (
        <View
          className="absolute left-0 right-0 items-center"
          style={{ bottom: insets.bottom + 16 }}
        >
          <Animated.View
            entering={FadeInUp.delay(300).duration(500).springify()}
            className="flex-row items-center rounded-full overflow-hidden"
            style={{
              shadowColor: "#2C5F5F",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.3,
              shadowRadius: 24,
              elevation: 12,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 8,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: "rgba(44, 95, 95, 0.85)",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.15)",
              }}
            >
              {/* Record */}
              <Animated.View entering={FadeInRight.delay(350).duration(400)}>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    startRecording();
                  }}
                  className="items-center justify-center mx-1"
                  style={{ width: 48, height: 48 }}
                >
                  <View className="w-10 h-10 rounded-full bg-white/20 items-center justify-center">
                    <Ionicons name="mic" size={20} color="#fff" />
                  </View>
                </Pressable>
              </Animated.View>

              {/* Upload */}
              <Animated.View entering={FadeInRight.delay(420).duration(400)}>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    uploadAudio();
                  }}
                  className="items-center justify-center mx-1"
                  style={{ width: 48, height: 48 }}
                >
                  <View className="w-10 h-10 rounded-full bg-white/10 items-center justify-center">
                    <Ionicons name="cloud-upload-outline" size={20} color="rgba(255,255,255,0.9)" />
                  </View>
                </Pressable>
              </Animated.View>

              {/* Divider */}
              <View className="w-px h-6 bg-white/20 mx-2" />

              {/* Edit */}
              <Animated.View entering={FadeInRight.delay(490).duration(400)}>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    startEdit();
                  }}
                  className="items-center justify-center mx-1"
                  style={{ width: 48, height: 48 }}
                >
                  <View className="w-10 h-10 rounded-full bg-white/10 items-center justify-center">
                    <Ionicons name="pencil-outline" size={18} color="rgba(255,255,255,0.9)" />
                  </View>
                </Pressable>
              </Animated.View>

              {/* Copy */}
              <Animated.View entering={FadeInRight.delay(560).duration(400)}>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    handleCopy();
                  }}
                  className="items-center justify-center mx-1"
                  style={{ width: 48, height: 48 }}
                >
                  <View className={`w-10 h-10 rounded-full items-center justify-center ${copied ? "bg-white/30" : "bg-white/10"}`}>
                    <Ionicons name={copied ? "checkmark" : "copy-outline"} size={18} color="#fff" />
                  </View>
                </Pressable>
              </Animated.View>

              {/* Rewrite */}
              <Animated.View entering={FadeInRight.delay(630).duration(400)}>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowRewrite(true);
                  }}
                  className="items-center justify-center mx-1"
                  style={{ width: 48, height: 48 }}
                >
                  <View className="w-10 h-10 rounded-full bg-white/20 items-center justify-center">
                    <Ionicons name="sparkles" size={18} color="#fff" />
                  </View>
                </Pressable>
              </Animated.View>

              {/* Divider */}
              <View className="w-px h-6 bg-white/20 mx-2" />

              {/* Delete */}
              <Animated.View entering={FadeInRight.delay(700).duration(400)}>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setShowDelete(true);
                  }}
                  className="items-center justify-center mx-1"
                  style={{ width: 48, height: 48 }}
                >
                  <View className="w-10 h-10 rounded-full bg-red-500/30 items-center justify-center">
                    <Ionicons name="trash-outline" size={18} color="#FCA5A5" />
                  </View>
                </Pressable>
              </Animated.View>
            </View>
          </Animated.View>
        </View>
      )}

      {/* Recording Overlay */}
      {isRecording && (
        <View
          className="absolute left-0 right-0 items-center"
          style={{ bottom: insets.bottom + 16 }}
        >
          <Animated.View
            entering={FadeInUp.duration(300)}
            className="rounded-full overflow-hidden"
            style={{
              shadowColor: "#2C5F5F",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.3,
              shadowRadius: 24,
              elevation: 12,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderRadius: 999,
                backgroundColor: "rgba(44, 95, 95, 0.9)",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.15)",
              }}
            >
              {/* Pulse indicator */}
              <Animated.View style={pulseStyle}>
                <View className={`w-3 h-3 rounded-full ${isPaused ? "bg-yellow-400" : "bg-red-400"}`} />
              </Animated.View>

              {/* Time */}
              <Text className="text-white text-lg font-medium mx-4 tabular-nums" style={{ minWidth: 48 }}>
                {formatRecTime(recordingTime)}
              </Text>

              {/* Cancel */}
              <Pressable
                onPress={cancelRecording}
                className="w-10 h-10 rounded-full bg-white/15 items-center justify-center mr-2"
              >
                <Ionicons name="close" size={22} color="#fff" />
              </Pressable>

              {/* Pause/Resume */}
              <Pressable
                onPress={pauseRecording}
                className={`w-10 h-10 rounded-full items-center justify-center mr-2 ${isPaused ? "bg-white/30" : "bg-yellow-500/80"}`}
              >
                <Ionicons name={isPaused ? "play" : "pause"} size={20} color="white" style={{ marginLeft: isPaused ? 2 : 0 }} />
              </Pressable>

              {/* Finish */}
              <Pressable
                onPress={finishRecording}
                className="w-10 h-10 rounded-full bg-green-500/80 items-center justify-center"
              >
                <Ionicons name="checkmark" size={22} color="white" />
              </Pressable>
            </View>
          </Animated.View>
        </View>
      )}

      {/* Processing Overlay */}
      {isProcessing && (
        <View
          className="absolute left-0 right-0 items-center"
          style={{ bottom: insets.bottom + 16 }}
        >
          <Animated.View
            entering={FadeInUp.duration(300)}
            className="rounded-full overflow-hidden"
            style={{
              shadowColor: "#2C5F5F",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.3,
              shadowRadius: 24,
              elevation: 12,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 20,
                paddingVertical: 14,
                borderRadius: 999,
                backgroundColor: "rgba(44, 95, 95, 0.9)",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.15)",
              }}
            >
              <ActivityIndicator size="small" color="#fff" />
              <Text className="text-white text-sm font-medium ml-3">Processing audio...</Text>
            </View>
          </Animated.View>
        </View>
      )}

      {/* Delete Modal */}
      {showDelete && (
        <Pressable onPress={() => setShowDelete(false)} className="absolute inset-0 bg-black/40">
          <Animated.View
            entering={FadeInUp.duration(300)}
            className="absolute bottom-0 left-0 right-0 bg-card rounded-t-[32px]"
            style={{ paddingBottom: insets.bottom + 20 }}
          >
            <Pressable onPress={(e) => e.stopPropagation()}>
              <View className="w-9 h-1 bg-primary/20 rounded-full self-center mt-3" />
              <View className="px-6 pt-8 items-center">
                <View className="w-16 h-16 rounded-full bg-red-50 items-center justify-center mb-4">
                  <Ionicons name="trash-outline" size={28} color="#EF4444" />
                </View>
                <Text className="text-xl font-semibold text-darkText mb-2">Delete this thought?</Text>
                <Text className="text-sm text-lightText text-center mb-8">This cannot be undone.</Text>
                <View className="flex-row w-full">
                  <Pressable onPress={() => setShowDelete(false)} className="flex-1 py-4 rounded-xl bg-background mr-2">
                    <Text className="text-base text-darkText font-semibold text-center">Cancel</Text>
                  </Pressable>
                  <Pressable onPress={handleDelete} className="flex-1 py-4 rounded-xl bg-red-500 ml-2">
                    <Text className="text-base text-white font-semibold text-center">Delete</Text>
                  </Pressable>
                </View>
              </View>
            </Pressable>
          </Animated.View>
        </Pressable>
      )}

      {/* Rewrite Modal */}
      {showRewrite && (
        <Pressable onPress={() => !isRewriting && setShowRewrite(false)} className="absolute inset-0 bg-black/50">
          <Animated.View
            entering={FadeInUp.duration(300)}
            className="absolute bottom-0 left-0 right-0 bg-card rounded-t-[32px]"
            style={{ paddingBottom: insets.bottom + 20 }}
          >
            <Pressable onPress={(e) => e.stopPropagation()}>
              <View className="w-9 h-1 bg-primary/20 rounded-full self-center mt-3" />

              {isRewriting ? (
                <View className="px-6 py-16 items-center">
                  <View className="w-16 h-16 rounded-full bg-primary/10 items-center justify-center mb-4">
                    <ActivityIndicator size="large" color="#2C5F5F" />
                  </View>
                  <Text className="text-xl font-semibold text-darkText mb-2">Rewriting...</Text>
                  <Text className="text-sm text-lightText text-center">
                    Transforming your thought with {selectedStyle} style
                  </Text>
                </View>
              ) : (
                <View className="px-6 pt-6">
                  {/* Header */}
                  <View className="flex-row items-center justify-between mb-6">
                    <View>
                      <Text className="text-xl font-semibold text-darkText">Rewrite</Text>
                      <Text className="text-sm text-lightText mt-1">Transform your writing style</Text>
                    </View>
                    <Pressable
                      onPress={() => setShowRewrite(false)}
                      className="w-8 h-8 rounded-full bg-background items-center justify-center"
                    >
                      <Ionicons name="close" size={18} color="#6B6B6B" />
                    </Pressable>
                  </View>

                  {/* Style Selection */}
                  <Text className="text-xs text-lightText font-semibold tracking-widest uppercase mb-3">Style</Text>
                  <View className="mb-6">
                    {STYLES.map((s, i) => (
                      <Pressable
                        key={s.id}
                        onPress={() => {
                          setSelectedStyle(s.id);
                          Haptics.selectionAsync();
                        }}
                        className={`flex-row items-center p-4 rounded-xl mb-2 ${
                          selectedStyle === s.id ? "bg-primary/10 border border-primary" : "bg-background"
                        }`}
                      >
                        <View className={`w-5 h-5 rounded-full border-2 mr-3 items-center justify-center ${
                          selectedStyle === s.id ? "border-primary bg-primary" : "border-lightText"
                        }`}>
                          {selectedStyle === s.id && (
                            <Ionicons name="checkmark" size={12} color="white" />
                          )}
                        </View>
                        <View className="flex-1">
                          <Text className={`text-base font-medium ${selectedStyle === s.id ? "text-primary" : "text-darkText"}`}>
                            {s.name}
                          </Text>
                          <Text className="text-xs text-lightText mt-0.5">{s.desc}</Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>

                  {/* Level Selection */}
                  <Text className="text-xs text-lightText font-semibold tracking-widest uppercase mb-3">Intensity</Text>
                  <View className="flex-row bg-background rounded-xl p-1 mb-6">
                    {LEVELS.map((l) => (
                      <Pressable
                        key={l.id}
                        onPress={() => {
                          setSelectedLevel(l.id);
                          Haptics.selectionAsync();
                        }}
                        className={`flex-1 py-3 rounded-lg items-center justify-center ${
                          selectedLevel === l.id ? "bg-card" : ""
                        }`}
                      >
                        <Text className={`text-sm font-semibold text-center ${selectedLevel === l.id ? "text-primary" : "text-lightText"}`}>
                          {l.name}
                        </Text>
                        <Text className={`text-[10px] mt-0.5 text-center ${selectedLevel === l.id ? "text-primary/70" : "text-lightText/70"}`}>
                          {l.desc}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  {/* Apply Button */}
                  <Pressable
                    onPress={handleRewrite}
                    className="bg-primary py-4 rounded-xl items-center"
                  >
                    <Text className="text-base text-white font-semibold">Apply Rewrite</Text>
                  </Pressable>
                </View>
              )}
            </Pressable>
          </Animated.View>
        </Pressable>
      )}

      {/* Share Modals */}
      {dump && (
        <SharePreviewModal
          visible={showShare}
          onClose={() => setShowShare(false)}
          heading={dump.heading}
          text={dump.text}
          mood={dump.mood}
          date={format(new Date(dump.createdAt), "MMM d, yyyy")}
        />
      )}

      {transformResult && (
        <SharePreviewModal
          visible={showTransformShare}
          onClose={() => setShowTransformShare(false)}
          heading={FORMATS.find(f => f.id === selectedFormat)?.name}
          text={transformResult}
          date={format(new Date(), "MMM d, yyyy")}
          label={FORMATS.find(f => f.id === selectedFormat)?.name}
        />
      )}

      {/* Paywall */}
      <PaywallScreen
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
        trigger={paywallTrigger}
      />
    </View>
  );
}
