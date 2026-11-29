export const Colors = {
  // Surfaces
  background: "#0B0C16",
  surface: "#171927",
  surfaceElevated: "#202337",
  surfaceTranslucent: "rgba(37, 38, 52, 0.68)",
  tabBar: "#11121E",

  // Borders
  border: "#393B50",
  borderStrong: "#47485D",

  // Text
  text: "#FFFFFF",
  textSoft: "#D1D0DF",
  textSecondary: "#B4B4C5",
  textMuted: "#85859B",
  textOnLight: "#151322",
  icon: "#A5A5BC",

  // Brand
  primary: "#9747F5",
  primaryLight: "#BD91FF",
  primaryDark: "#6634E5",

  // Selected state of segmented controls / chips
  selected: "#F0ECFF",

  // Status
  success: "#16D69A",
  danger: "#FF626B",

  // Category palette
  orange: "#F5A623",
  blue: "#4295F5",
  teal: "#24C9A0",
  purple: "#A855F7",
  lavender: "#C4B5FD",
  indigo: "#818CF8",
  rose: "#FB7185",
  yellow: "#FACC15",

  progressTrack: "#424354",
} as const;

/** Gradient stops for `expo-linear-gradient`. */
export const Gradients = {
  primary: ["#BA80FF", "#9747F5", "#6634E5"],
  accent: ["#A855F7", "#6835DB"],
  screen: ["#0B0D17", "#101221", "#090B16"],
} as const;
