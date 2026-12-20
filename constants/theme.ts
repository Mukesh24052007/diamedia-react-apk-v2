import type { ViewStyle } from "react-native";

/**
 * DiaMedia Design System Tokens
 * Mirrored from diamedia-next-web-v2 (tailwind.config.ts & src/app/globals.css).
 * Organized following react_native-recurrly/constants/theme.ts.
 *
 * Use NativeWind `className` utilities for layout and colors whenever possible.
 * Import these tokens for JS-only props (icons, StatusBar, gradients, shadows,
 * Reanimated timings, and StyleSheet styles).
 */
export const colors = {
  "primary-fixed": "#fcdeba",
  "on-error-container": "#93000a",
  "ink-text": "#0A0A0A",
  "surface-container-high": "#e8e8e7",
  "error-container": "#ffdad6",
  "on-tertiary-fixed-variant": "#474747",
  "tertiary-container": "#757474",
  "surface-bright": "#f9f9f8",
  "primary-fixed-dim": "#dfc29f",
  "secondary-container": "#dddddc",
  tertiary: "#5c5c5c",
  outline: "#7f756b",
  "surface-container-lowest": "#ffffff",
  "on-secondary-container": "#606160",
  "on-background": "#1a1c1c",
  "active-charcoal": "#2C2C2C",
  "ui-frame": "#E8E8E7",
  "paper-bg": "#FAFAF9",
  "on-secondary-fixed": "#1a1c1c",
  "leather-accent": "#8B7355",
  surface: "#f9f9f8",
  "surface-variant": "#e2e2e2",
  "on-tertiary": "#ffffff",
  "surface-container-low": "#f3f4f3",
  "on-tertiary-fixed": "#1b1c1c",
  "secondary-fixed": "#e4e2e1",
  "inverse-surface": "#2f3130",
  "on-surface-variant": "#4d453c",
  "on-surface": "#1a1c1c",
  "on-primary-fixed": "#281903",
  "on-error": "#ffffff",
  "on-tertiary-container": "#fffcfb",
  "inverse-primary": "#dfc29f",
  primary: "#715b3e",
  "on-secondary": "#ffffff",
  "inverse-on-surface": "#f1f1f0",
  error: "#ba1a1a",
  "secondary-fixed-dim": "#c6c6c6",
  "surface-container-highest": "#e2e2e2",
  "on-secondary-fixed-variant": "#454747",
  secondary: "#5d5f5e",
  "tertiary-fixed": "#e4e2e1",
  "on-primary-fixed-variant": "#574329",
  "on-primary-container": "#0a0400",
  "surface-container": "#eeeeed",
  "surface-tint": "#715b3e",
  "surface-dim": "#dadad9",
  background: "#f9f9f8",
  "outline-variant": "#d1c4b9",
  "on-primary": "#ffffff",
  "tertiary-fixed-dim": "#c8c6c5",
  "primary-container": "#8b7355",
  selectionBg: "#fcdeba",
  selectionText: "#281903",
  brassGold: "#d4af37",
} as const;

export const spacing = {
  unit: 4,
  marginMobile: 16,
  marginDesktop: 64,
  canvasMaxWidth: 1200,
  gutter: 24,
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  12: 48,
  18: 72,
} as const;

export const radii = {
  default: 2,
  lg: 4,
  xl: 8,
  full: 12,
} as const;

export const fonts = {
  // Newsreader (serif — headlines, display, diary script)
  headline: "Newsreader_400Regular",
  headlineItalic: "Newsreader_400Regular_Italic",
  headlineMedium: "Newsreader_500Medium",
  headlineSemiBold: "Newsreader_600SemiBold",
  headlineBold: "Newsreader_700Bold",
  // Libre Franklin (sans — body, labels, UI)
  bodyLight: "LibreFranklin_300Light",
  body: "LibreFranklin_400Regular",
  bodyMedium: "LibreFranklin_500Medium",
  bodySemiBold: "LibreFranklin_600SemiBold",
  bodyBold: "LibreFranklin_700Bold",
} as const;

export const components = {
  tabBar: {
    height: spacing[18],
    horizontalInset: spacing[5],
    radius: spacing[8],
    iconFrame: spacing[12],
    itemPaddingVertical: spacing[2],
  },
} as const;

export const gradients = {
  leather: ["#8B7355", "#715b3e"] as const,
  keyGlint: ["transparent", "rgba(255, 223, 140, 0.6)", "transparent"] as const,
} as const;

export const diaryPaper = {
  backgroundColor: colors["paper-bg"],
  dotColor: colors["ui-frame"],
  dotSpacing: 24,
  lineColor: colors["ui-frame"],
  lineHeight: 32,
} as const;

export const shadows: Record<"diaryCard" | "brassGlow", ViewStyle> = {
  diaryCard: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 3,
  },
  brassGlow: {
    shadowColor: "#d4af37",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 15,
    elevation: 6,
  },
};

export const animationTimings = {
  slideTransitionMs: 350,
  slideOffsetPx: 28,
  checkPopMs: 450,
  floatCycleMs: 6000,
  floatOffsetPx: 8,
  lockShakeMs: 450,
  keyGlintMs: 2000,
  brassGlowMs: 2500,
} as const;

export const theme = {
  colors,
  spacing,
  radii,
  fonts,
  components,
  gradients,
  diaryPaper,
  shadows,
  animationTimings,
} as const;
