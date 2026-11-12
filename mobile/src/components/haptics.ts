import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/** Haptics never get to block a tap: skipped on web, failures swallowed. */
function safe(fn: () => Promise<void>) {
  if (Platform.OS === "web") return;
  try {
    fn().catch(() => {});
  } catch {}
}

export const haptic = {
  tick: () => safe(() => Haptics.selectionAsync()),
  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
