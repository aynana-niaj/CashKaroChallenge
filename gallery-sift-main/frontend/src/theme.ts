// Design tokens for Sift. Dark only: calmer at night and lighter on OLED batteries.
// Keys match the "color" block of /app/design_guidelines.json, plus a few app extras.

import { useMemo } from "react";
import { Appearance, StyleSheet } from "react-native";

export type ColorScheme = "light" | "dark";

const dark = {
  surface: "#0F0F0F",
  onSurface: "#FCFBFB",
  surfaceSecondary: "#1A1A1A",
  onSurfaceSecondary: "#FCFBFB",
  surfaceTertiary: "#282828",
  onSurfaceTertiary: "#E7E7E7",
  surfaceInverse: "#E7E7E7",
  onSurfaceInverse: "#232124",
  muted: "#D5D5D5",

  brand: "#FF6200",
  onBrand: "#FCFBFB",
  brandPrimary: "#EB5439",
  onBrandPrimary: "#FCFBFB",
  brandSecondary: "#7E32D0",
  onBrandSecondary: "#FCFBFB",
  brandTertiary: "#207509",
  onBrandTertiary: "#FCFBFB",

  success: "#14B024",
  onSuccess: "#FCFBFB",
  warning: "#FFF9CE",
  onWarning: "#956A13",
  error: "#FFE9E9",
  onError: "#CA0000",
  info: "#282828",
  onInfo: "#FCFBFB",

  border: "#333134",
  borderStrong: "#646264",
  divider: "#232323",

  // App extras
  canvas: "#000000",
  tabBar: "#000000",
  tabSelected: "#282828",
  track: "#3A383B",
  progress: "#FB7C64",
  coral: "#FF6151",
  deleteStart: "#FF6151",
  deleteEnd: "#EB5439",
  keepStart: "#591FDB",
  keepEnd: "#7E32D0",
  keepText: "#B58CFF",
  greenStart: "#207509",
  greenEnd: "#4B9641",
  streakFill: "rgba(255,98,0,0.22)",
  streakStrokeStart: "#FC7D66",
  streakStrokeEnd: "#ED583E",
  deleteGlow: "rgba(235,84,57,0.75)",
  keepGlow: "rgba(126,50,208,0.75)",
  scrim: "rgba(0,0,0,0.65)",
  scrimSoft: "rgba(0,0,0,0.35)",
  glass: "rgba(28,28,30,0.72)",
  transparent: "transparent",
};

export type ThemeColors = typeof dark;

export const defaultScheme = "dark" satisfies ColorScheme;

export const themes: { light: ThemeColors; dark?: ThemeColors } = { light: dark, dark };

export const colors = dark;

export const fonts = {
  regular: "Geist-Regular",
  medium: "Geist-Medium",
  semibold: "Geist-SemiBold",
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };
export const textSize = { sm: 12, base: 14, lg: 16, xl: 20, xxl: 24, display: 32 };

export function setColorScheme(scheme: ColorScheme | null) {
  Appearance.setColorScheme?.(scheme ?? "unspecified");
}

setColorScheme?.("dark");

export function useTheme(): { scheme: ColorScheme; colors: ThemeColors } {
  return { scheme: "dark", colors: dark };
}

export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  factory: (colors: ThemeColors) => T & StyleSheet.NamedStyles<any>,
): () => T {
  return function useStyles(): T {
    const { colors: c } = useTheme();
    return useMemo(() => StyleSheet.create(factory(c)), [c]);
  };
}
