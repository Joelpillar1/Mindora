import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Configure notification handling
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Notification messages by type
const NOTIFICATION_MESSAGES = {
  streakReminder: [
    { title: "Keep your streak alive!", body: "You haven't dumped today. 30 seconds to keep the streak going!" },
    { title: "Don't break your streak!", body: "Quick brain dump before bed? Your streak is waiting." },
    { title: "Streak at risk!", body: "One quick thought to maintain your streak. Let's go!" },
  ],
  streakAtRisk: [
    { title: "Your streak is at risk!", body: "You have until midnight to keep your {streak} day streak alive!" },
    { title: "Quick! Save your streak!", body: "Don't lose your {streak} day progress. Dump now!" },
  ],
  morning: [
    { title: "Good morning!", body: "What's on your mind as you start your day?" },
    { title: "Rise and dump!", body: "Clear your mind before the day begins." },
    { title: "Morning clarity", body: "Start fresh with a quick brain dump." },
  ],
  evening: [
    { title: "Time to decompress", body: "What's been on your mind today?" },
    { title: "Evening reflection", body: "Let it all out before bed." },
    { title: "Clear your mind", body: "Dump your thoughts for a peaceful night." },
  ],
  milestone: [
    { title: "You're amazing!", body: "You're {daysAway} days from your next milestone!" },
    { title: "Keep it up!", body: "Almost at {milestone} days! Don't stop now!" },
  ],
  winback: [
    { title: "We miss you!", body: "It's been a while. Ready to clear your mind?" },
    { title: "Come back!", body: "Your thoughts are waiting to be organized." },
    { title: "Brain feeling cluttered?", body: "A quick dump might help. We're here when you're ready." },
  ],
};

export interface NotificationConfig {
  enabled: boolean;
  morningTime?: string; // HH:MM
  eveningTime?: string; // HH:MM
  streakReminders: boolean;
}

class NotificationService {
  private static instance: NotificationService;

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  async requestPermissions(): Promise<boolean> {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      return false;
    }

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#2C5F5F",
      });
    }

    return true;
  }

  async scheduleStreakReminder(currentStreak: number, hour: number = 20): Promise<string | null> {
    try {
      const messages = NOTIFICATION_MESSAGES.streakReminder;
      const message = messages[Math.floor(Math.random() * messages.length)];

      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: message.title,
          body: message.body,
          data: { type: "streak_reminder", streak: currentStreak },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute: 0,
        },
      });

      return id;
    } catch (error) {
      console.error("Error scheduling streak reminder:", error);
      return null;
    }
  }

  async scheduleStreakAtRiskNotification(currentStreak: number): Promise<string | null> {
    try {
      const messages = NOTIFICATION_MESSAGES.streakAtRisk;
      const message = messages[Math.floor(Math.random() * messages.length)];

      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: message.title,
          body: message.body.replace("{streak}", currentStreak.toString()),
          data: { type: "streak_at_risk", streak: currentStreak },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 22,
          minute: 0,
        },
      });

      return id;
    } catch (error) {
      console.error("Error scheduling streak at risk notification:", error);
      return null;
    }
  }

  async scheduleMorningReminder(hour: number = 9, minute: number = 0): Promise<string | null> {
    try {
      const messages = NOTIFICATION_MESSAGES.morning;
      const message = messages[Math.floor(Math.random() * messages.length)];

      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: message.title,
          body: message.body,
          data: { type: "morning_reminder" },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
        },
      });

      return id;
    } catch (error) {
      console.error("Error scheduling morning reminder:", error);
      return null;
    }
  }

  async scheduleEveningReminder(hour: number = 21, minute: number = 0): Promise<string | null> {
    try {
      const messages = NOTIFICATION_MESSAGES.evening;
      const message = messages[Math.floor(Math.random() * messages.length)];

      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: message.title,
          body: message.body,
          data: { type: "evening_reminder" },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
        },
      });

      return id;
    } catch (error) {
      console.error("Error scheduling evening reminder:", error);
      return null;
    }
  }

  async scheduleMilestoneReminder(currentStreak: number, nextMilestone: number): Promise<string | null> {
    try {
      const daysAway = nextMilestone - currentStreak;
      if (daysAway <= 0 || daysAway > 7) return null;

      const messages = NOTIFICATION_MESSAGES.milestone;
      const message = messages[Math.floor(Math.random() * messages.length)];

      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: message.title,
          body: message.body
            .replace("{daysAway}", daysAway.toString())
            .replace("{milestone}", nextMilestone.toString()),
          data: { type: "milestone_reminder", milestone: nextMilestone },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 12,
          minute: 0,
        },
      });

      return id;
    } catch (error) {
      console.error("Error scheduling milestone reminder:", error);
      return null;
    }
  }

  async sendImmediateNotification(title: string, body: string, data?: Record<string, unknown>): Promise<string | null> {
    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: true,
        },
        trigger: null, // Immediate
      });

      return id;
    } catch (error) {
      console.error("Error sending immediate notification:", error);
      return null;
    }
  }

  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  async cancelNotification(id: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(id);
  }

  async getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    return await Notifications.getAllScheduledNotificationsAsync();
  }

  async setupNotifications(config: NotificationConfig, currentStreak: number, nextMilestone?: number): Promise<void> {
    // Cancel all existing
    await this.cancelAllNotifications();

    if (!config.enabled) return;

    const hasPermission = await this.requestPermissions();
    if (!hasPermission) return;

    // Schedule morning reminder
    if (config.morningTime) {
      const [hour, minute] = config.morningTime.split(":").map(Number);
      await this.scheduleMorningReminder(hour, minute);
    }

    // Schedule evening reminder
    if (config.eveningTime) {
      const [hour, minute] = config.eveningTime.split(":").map(Number);
      await this.scheduleEveningReminder(hour, minute);
    }

    // Schedule streak reminders
    if (config.streakReminders && currentStreak > 0) {
      await this.scheduleStreakReminder(currentStreak);
      await this.scheduleStreakAtRiskNotification(currentStreak);
    }

    // Schedule milestone reminder if close
    if (nextMilestone) {
      await this.scheduleMilestoneReminder(currentStreak, nextMilestone);
    }
  }

  // Save notification IDs for later cancellation
  async saveNotificationIds(ids: string[]): Promise<void> {
    await AsyncStorage.setItem("notification_ids", JSON.stringify(ids));
  }

  async getSavedNotificationIds(): Promise<string[]> {
    const ids = await AsyncStorage.getItem("notification_ids");
    return ids ? JSON.parse(ids) : [];
  }
}

export const notificationService = NotificationService.getInstance();
export default notificationService;
