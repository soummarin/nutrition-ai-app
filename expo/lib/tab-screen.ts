import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";

import { space } from "./theme";

/** Top and bottom padding for a tab screen's scroll content: iPhone's tab bar insets it itself. */
export function useTabScreenPadding(): { paddingTop: number; paddingBottom: number } {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return {
    paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
    // Android's add button floats over the bottom corner.
    paddingBottom: clearance + (Platform.OS === "android" ? 88 : space.group),
  };
}
