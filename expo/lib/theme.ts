import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// NutriMind's idea: the day read like a nutrition label — heavy figures, name left, amount right, green for what is done.
export const palette = {
  light: {
    background: "#ffffff",
    foreground: "#0b1220",
    card: "#f3f6f4",
    cardForeground: "#0b1220",
    primary: "#2e7d32",
    primaryForeground: "#ffffff",
    secondary: "#e8edea",
    secondaryForeground: "#0b1220",
    muted: "#e8edea",
    mutedForeground: "#55606e",
    destructive: "#c62828",
    destructiveForeground: "#ffffff",
    border: "#e3e8e5",
    input: "#edf1ee",
  },
  dark: {
    background: "#0b1220",
    foreground: "#f1f5f9",
    card: "#111827",
    cardForeground: "#f1f5f9",
    primary: "#4caf50",
    primaryForeground: "#06210a",
    secondary: "#1b2536",
    secondaryForeground: "#f1f5f9",
    muted: "#1b2536",
    mutedForeground: "#9aa7bd",
    destructive: "#ff6b5e",
    destructiveForeground: "#1a0503",
    border: "#232e42",
    input: "#1b2536",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
