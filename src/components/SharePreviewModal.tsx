import React, { useState, useRef, useEffect } from "react";
import { View, Text, Pressable, ScrollView, ActivityIndicator, Dimensions, Share } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export type CardStyle = "classic" | "minimal" | "gradient" | "dark" | "paper" | "neon";

interface SharePreviewModalProps {
  visible: boolean;
  onClose: () => void;
  heading?: string;
  text: string;
  mood?: string;
  date: string;
  label?: string;
}

interface StyleConfig {
  id: CardStyle;
  name: string;
  preview: string[];
  textColor: string;
  subTextColor: string;
  bgType: "solid" | "gradient";
}

const CARD_STYLES: StyleConfig[] = [
  {
    id: "classic",
    name: "Classic",
    preview: ["#2C5F5F", "#1A4040"],
    textColor: "#FFFFFF",
    subTextColor: "rgba(255, 255, 255, 0.6)",
    bgType: "gradient",
  },
  {
    id: "minimal",
    name: "Minimal",
    preview: ["#FFFFFF", "#F8F8F8"],
    textColor: "#1A1A1A",
    subTextColor: "#6B6B6B",
    bgType: "solid",
  },
  {
    id: "gradient",
    name: "Sunset",
    preview: ["#FF6B6B", "#FFA500"],
    textColor: "#FFFFFF",
    subTextColor: "rgba(255, 255, 255, 0.8)",
    bgType: "gradient",
  },
  {
    id: "dark",
    name: "Midnight",
    preview: ["#1A1A2E", "#16213E"],
    textColor: "#FFFFFF",
    subTextColor: "rgba(255, 255, 255, 0.6)",
    bgType: "gradient",
  },
  {
    id: "paper",
    name: "Paper",
    preview: ["#F5F1E8", "#EDE9E0"],
    textColor: "#2C2C2C",
    subTextColor: "#6B6B6B",
    bgType: "solid",
  },
  {
    id: "neon",
    name: "Aurora",
    preview: ["#0F2027", "#203A43", "#2C5364"],
    textColor: "#00D9FF",
    subTextColor: "rgba(0, 217, 255, 0.6)",
    bgType: "gradient",
  },
];

// Individual styled card component
const StyledShareCard = React.forwardRef<View, {
  style: CardStyle;
  heading?: string;
  text: string;
  mood?: string;
  date: string;
  label?: string;
  isPreview?: boolean;
}>(({ style, heading, text, mood, date, label, isPreview = false }, ref) => {
  const config = CARD_STYLES.find(s => s.id === style) || CARD_STYLES[0];
  const textLength = text.length;

  const getCardWidth = () => {
    if (isPreview) return SCREEN_WIDTH - 80;
    if (textLength > 500) return 800;
    if (textLength > 300) return 600;
    return 380;
  };

  const getTextFontSize = () => {
    if (isPreview) {
      if (textLength < 100) return 20;
      if (textLength < 200) return 18;
      return 16;
    }
    if (textLength < 50) return 36;
    if (textLength < 100) return 32;
    if (textLength < 150) return 28;
    if (textLength < 200) return 26;
    if (textLength < 300) return 24;
    if (textLength < 500) return 22;
    return 20;
  };

  const getHeadingFontSize = () => {
    if (isPreview) return 22;
    if (textLength < 100) return 40;
    if (textLength < 300) return 36;
    return 32;
  };

  const cardWidth = getCardWidth();
  const textFontSize = getTextFontSize();
  const headingFontSize = getHeadingFontSize();
  const padding = isPreview ? 20 : (textLength > 300 ? 48 : 32);
  const lineHeight = Math.round(textFontSize * 1.6);

  const displayText = isPreview && text.length > 150 ? text.slice(0, 150) + "..." : text;

  const getBorderStyle = () => {
    if (style === "minimal") {
      return { borderWidth: 1, borderColor: "#E5E5E5" };
    }
    if (style === "paper") {
      return { borderWidth: 1, borderColor: "#D4D0C8" };
    }
    return {};
  };

  const getAccentColor = () => {
    switch (style) {
      case "classic": return "#F5F1E8";
      case "minimal": return "#2C5F5F";
      case "gradient": return "#FFFFFF";
      case "dark": return "#6C63FF";
      case "paper": return "#2C5F5F";
      case "neon": return "#00D9FF";
      default: return "#F5F1E8";
    }
  };

  const renderBackground = () => {
    if (config.bgType === "gradient" || config.preview.length > 1) {
      return (
        <LinearGradient
          colors={config.preview as [string, string, ...string[]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
        />
      );
    }
    return null;
  };

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[
        {
          width: cardWidth,
          backgroundColor: config.preview[0],
          borderRadius: isPreview ? 20 : 32,
          overflow: "hidden",
        },
        getBorderStyle(),
      ]}
    >
      {renderBackground()}

      {/* Subtle overlay for depth */}
      {style !== "minimal" && style !== "paper" && (
        <LinearGradient
          colors={["rgba(255, 255, 255, 0.1)", "transparent"]}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: isPreview ? 80 : 200,
          }}
        />
      )}

      <View style={{ padding }}>
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: isPreview ? 12 : 24,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View
              style={{
                width: isPreview ? 6 : 8,
                height: isPreview ? 6 : 8,
                borderRadius: 4,
                backgroundColor: getAccentColor(),
                marginRight: isPreview ? 8 : 12,
              }}
            />
            <Text
              style={{
                fontSize: isPreview ? 12 : 13,
                fontWeight: "500",
                color: config.subTextColor,
                letterSpacing: 1.5,
                textTransform: "uppercase",
              }}
            >
              {label || "Brain Dump"}
            </Text>
          </View>
          {mood && (
            <Text style={{ fontSize: isPreview ? 22 : 28 }}>{mood}</Text>
          )}
        </View>

        {/* Heading */}
        {heading && (
          <Text
            style={{
              fontSize: headingFontSize,
              fontWeight: "700",
              color: config.textColor,
              marginBottom: isPreview ? 10 : 20,
              lineHeight: Math.round(headingFontSize * 1.3),
              letterSpacing: -0.5,
            }}
            numberOfLines={isPreview ? 2 : undefined}
          >
            {heading}
          </Text>
        )}

        {/* Main text */}
        <Text
          style={{
            fontSize: textFontSize,
            fontWeight: "400",
            color: style === "neon" ? "rgba(255, 255, 255, 0.9)" : config.textColor,
            opacity: style === "neon" ? 1 : 0.9,
            lineHeight,
            marginBottom: isPreview ? 16 : 32,
          }}
          numberOfLines={isPreview ? 4 : undefined}
        >
          {displayText}
        </Text>

        {/* Divider */}
        <View
          style={{
            height: 1,
            backgroundColor: style === "minimal" || style === "paper"
              ? "rgba(0, 0, 0, 0.1)"
              : "rgba(255, 255, 255, 0.2)",
            marginBottom: isPreview ? 12 : 24,
          }}
        />

        {/* Footer */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View
              style={{
                width: isPreview ? 28 : 40,
                height: isPreview ? 28 : 40,
                borderRadius: isPreview ? 8 : 12,
                backgroundColor: style === "minimal" || style === "paper"
                  ? "rgba(44, 95, 95, 0.1)"
                  : "rgba(255, 255, 255, 0.15)",
                alignItems: "center",
                justifyContent: "center",
                marginRight: isPreview ? 8 : 12,
              }}
            >
              <Ionicons
                name="flash"
                size={isPreview ? 14 : 20}
                color={getAccentColor()}
              />
            </View>
            <View>
              <Text
                style={{
                  fontSize: isPreview ? 14 : 16,
                  fontWeight: "600",
                  color: config.textColor,
                  letterSpacing: -0.3,
                }}
              >
                Mindora
              </Text>
              {!isPreview && (
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "400",
                    color: config.subTextColor,
                  }}
                >
                  Clear your mind
                </Text>
              )}
            </View>
          </View>
          <Text
            style={{
              fontSize: isPreview ? 12 : 14,
              fontWeight: "500",
              color: config.subTextColor,
            }}
          >
            {date}
          </Text>
        </View>
      </View>
    </View>
  );
});

StyledShareCard.displayName = "StyledShareCard";

export default function SharePreviewModal({
  visible,
  onClose,
  heading,
  text,
  mood,
  date,
  label,
}: SharePreviewModalProps) {
  const insets = useSafeAreaInsets();
  const [selectedStyle, setSelectedStyle] = useState<CardStyle>("classic");
  const [isSharing, setIsSharing] = useState(false);
  const cardRef = useRef<View>(null);

  if (!visible) return null;

  const handleShareAsText = async () => {
    try {
      onClose();
      await new Promise(resolve => setTimeout(resolve, 100));

      const shareText = heading ? `${heading}\n\n${text}` : text;
      await Share.share({ message: shareText });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Error sharing as text:", error);
    }
  };

  const handleShareAsImage = async () => {
    if (!cardRef.current) return;

    try {
      setIsSharing(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      await new Promise(resolve => setTimeout(resolve, 300));

      const uri = await captureRef(cardRef, {
        format: "png",
        quality: 1,
        result: "tmpfile",
      });

      setIsSharing(false);
      onClose();

      await new Promise(resolve => setTimeout(resolve, 100));

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri, {
          mimeType: "image/png",
          dialogTitle: "Share your thought",
          UTI: "public.png",
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.error("Error sharing as image:", error);
      setIsSharing(false);
    }
  };

  return (
    <Pressable
      className="absolute inset-0 bg-black/70"
      onPress={onClose}
    >
      <Animated.View
        entering={FadeIn.duration(200)}
        className="flex-1 justify-end"
      >
        <Pressable onPress={(e) => e.stopPropagation()}>
          <Animated.View
            entering={FadeInDown.duration(300)}
            className="bg-white rounded-t-3xl"
            style={{ paddingBottom: insets.bottom + 20, maxHeight: "90%" }}
          >
            {/* Handle bar */}
            <View className="w-10 h-1 bg-gray-300 rounded-full self-center mt-3 mb-2" />

            {/* Header */}
            <View className="flex-row items-center justify-between px-6 py-4 border-b border-gray-100">
              <View>
                <Text className="text-xl font-bold text-darkText">Share</Text>
                <Text className="text-sm text-lightText">Choose a style for your card</Text>
              </View>
              <Pressable
                onPress={onClose}
                className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#6B6B6B" />
              </Pressable>
            </View>

            {/* Preview Card */}
            <View className="items-center py-6 px-6">
              <StyledShareCard
                style={selectedStyle}
                heading={heading}
                text={text}
                mood={mood}
                date={date}
                label={label}
                isPreview={true}
              />
            </View>

            {/* Style Selector */}
            <View className="px-6 mb-4">
              <Text className="text-sm font-semibold text-darkText mb-3">Card Style</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingRight: 12 }}
              >
                {CARD_STYLES.map((style) => {
                  const isSelected = selectedStyle === style.id;
                  return (
                    <Pressable
                      key={style.id}
                      onPress={() => {
                        setSelectedStyle(style.id);
                        Haptics.selectionAsync();
                      }}
                      className="mr-3"
                    >
                      <View
                        className={`rounded-2xl overflow-hidden ${isSelected ? "border-2 border-primary" : "border border-gray-200"}`}
                        style={{ width: 64, height: 64 }}
                      >
                        <LinearGradient
                          colors={style.preview as [string, string, ...string[]]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
                        >
                          {isSelected && (
                            <View className="w-6 h-6 rounded-full bg-white items-center justify-center">
                              <Ionicons name="checkmark" size={16} color="#2C5F5F" />
                            </View>
                          )}
                        </LinearGradient>
                      </View>
                      <Text
                        className={`text-xs text-center mt-1.5 ${isSelected ? "text-primary font-semibold" : "text-lightText"}`}
                      >
                        {style.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Action Buttons */}
            <View className="px-6 flex-row" style={{ gap: 12 }}>
              <Pressable
                onPress={handleShareAsText}
                className="flex-1 py-4 rounded-2xl bg-gray-100 flex-row items-center justify-center"
              >
                <Ionicons name="text" size={20} color="#1A1A1A" />
                <Text className="text-base font-semibold text-darkText ml-2">Text</Text>
              </Pressable>

              <Pressable
                onPress={handleShareAsImage}
                disabled={isSharing}
                className="flex-1 py-4 rounded-2xl bg-primary flex-row items-center justify-center"
              >
                {isSharing ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Ionicons name="image" size={20} color="white" />
                    <Text className="text-base font-semibold text-white ml-2">Image</Text>
                  </>
                )}
              </Pressable>
            </View>
          </Animated.View>
        </Pressable>
      </Animated.View>

      {/* Hidden full-size card for capture */}
      <View
        style={{
          position: "absolute",
          top: -3000,
          left: 0,
        }}
      >
        <StyledShareCard
          ref={cardRef}
          style={selectedStyle}
          heading={heading}
          text={text}
          mood={mood}
          date={date}
          label={label}
          isPreview={false}
        />
      </View>
    </Pressable>
  );
}

export { StyledShareCard, CARD_STYLES };
