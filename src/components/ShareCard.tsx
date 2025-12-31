import React, { forwardRef } from "react";
import { View, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

interface ShareCardProps {
  heading?: string;
  text: string;
  mood?: string;
  date: string;
}

const ShareCard = forwardRef<View, ShareCardProps>(
  ({ heading, text, mood, date }, ref) => {
    // Dynamic sizing based on text length
    const textLength = text.length;

    // Determine card width based on text length
    const getCardWidth = () => {
      if (textLength > 500) return 800;
      if (textLength > 300) return 600;
      return 380;
    };

    // Dynamic font size - larger for short text, smaller for long text
    const getTextFontSize = () => {
      if (textLength < 50) return 36;
      if (textLength < 100) return 32;
      if (textLength < 150) return 28;
      if (textLength < 200) return 26;
      if (textLength < 300) return 24;
      if (textLength < 500) return 22;
      return 20;
    };

    // Dynamic line height based on font size
    const getLineHeight = () => {
      const fontSize = getTextFontSize();
      return Math.round(fontSize * 1.6);
    };

    // Dynamic heading size
    const getHeadingFontSize = () => {
      if (textLength < 100) return 40;
      if (textLength < 300) return 36;
      return 32;
    };

    const cardWidth = getCardWidth();
    const textFontSize = getTextFontSize();
    const lineHeight = getLineHeight();
    const headingFontSize = getHeadingFontSize();
    const isLongText = textLength > 300;

    return (
      <View
        ref={ref}
        collapsable={false}
        style={{
          width: cardWidth,
          backgroundColor: "#2C5F5F",
          borderRadius: 32,
          overflow: "hidden",
        }}
      >
        {/* Subtle gradient overlay at top */}
        <LinearGradient
          colors={["rgba(255, 255, 255, 0.1)", "transparent"]}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 200,
          }}
        />

        {/* Content */}
        <View style={{ padding: isLongText ? 48 : 32 }}>
          {/* Header with mood */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 24,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: "#F5F1E8",
                  marginRight: 12,
                }}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "500",
                  color: "rgba(255, 255, 255, 0.6)",
                  letterSpacing: 1.5,
                  textTransform: "uppercase",
                }}
              >
                Brain Dump
              </Text>
            </View>
            {mood && (
              <Text style={{ fontSize: 28 }}>{mood}</Text>
            )}
          </View>

          {/* Heading */}
          {heading && (
            <Text
              style={{
                fontSize: headingFontSize,
                fontWeight: "700",
                color: "#FFFFFF",
                marginBottom: 20,
                lineHeight: Math.round(headingFontSize * 1.3),
                letterSpacing: -0.5,
              }}
            >
              {heading}
            </Text>
          )}

          {/* Main thought text - no line limit, full content */}
          <Text
            style={{
              fontSize: textFontSize,
              fontWeight: "400",
              color: "rgba(255, 255, 255, 0.9)",
              lineHeight: lineHeight,
              marginBottom: 32,
            }}
          >
            {text}
          </Text>

          {/* Divider */}
          <View
            style={{
              height: 1,
              backgroundColor: "rgba(255, 255, 255, 0.2)",
              marginBottom: 24,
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
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: "rgba(255, 255, 255, 0.15)",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 12,
                }}
              >
                <Ionicons name="flash" size={20} color="#FFFFFF" />
              </View>
              <View>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: "#FFFFFF",
                    letterSpacing: -0.3,
                  }}
                >
                  Mindora
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "400",
                    color: "rgba(255, 255, 255, 0.5)",
                  }}
                >
                  Clear your mind
                </Text>
              </View>
            </View>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "500",
                color: "rgba(255, 255, 255, 0.5)",
              }}
            >
              {date}
            </Text>
          </View>
        </View>
      </View>
    );
  }
);

ShareCard.displayName = "ShareCard";

export default ShareCard;
