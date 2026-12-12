/**
 * Brand palette. Lemon, charcoal and electric lavender appear together on
 * every screen. Lemon only ever sits on charcoal (or carries charcoal text):
 * lemon text on white is unreadable.
 */
export const Brand = {
  lemon: "#FFF21A",
  charcoal: "#171717",
  lavender: "#A66BFF",
} as const;

export const Colors = {
  // Surfaces
  background: "#F6F5FA",
  surface: "#FFFFFF",
  surfaceElevated: "#F1F0F4",
  /** Fill of text fields and other inset controls. */
  surfaceTranslucent: "#F6F5FA",
  tabBar: "#FFFFFF",

  // Borders
  border: "#ECEBF0",
  borderStrong: "#E0DFE6",

  // Text
  text: Brand.charcoal,
  textSoft: "#33323B",
  textSecondary: "#4B4A55",
  textMuted: "#6C6B76",
  textOnLight: Brand.charcoal,
  icon: "#6C6B76",

  // Brand
  lemon: Brand.lemon,
  charcoal: Brand.charcoal,
  /** Electric lavender as a fill (bars, tiles, rings). */
  primary: Brand.lavender,
  /** Lavender for text and icons on white: darker, so it stays readable. */
  primaryLight: "#7B3FE4",
  primaryDark: "#6229C7",
  /** Pale lavender behind lavender text, e.g. badges. */
  primaryTint: "#F1E8FF",

  // Text and icons on a charcoal surface
  onCharcoal: "#FFFFFF",
  onCharcoalMuted: "#C9C8D0",
  /** Red that stays readable on charcoal (an overspent limit). */
  dangerOnCharcoal: "#FF8A9A",
  charcoalTrack: "#34343C",

  /** Text on a coloured fill such as the red delete button. */
  onColor: "#FFFFFF",

  // Selected state of segmented controls / chips
  selected: Brand.charcoal,

  // Status
  success: "#0B7A52",
  danger: "#C2253D",
  /** Pale red behind red icons. */
  dangerTint: "#FFE8EB",

  // Category palette
  orange: "#F59E0B",
  blue: "#3B82F6",
  teal: "#0E9F77",
  purple: "#9333EA",
  lavender: "#A78BFA",
  indigo: "#4F5BD5",
  rose: "#E11D48",
  yellow: "#CA8A04",

  progressTrack: "#ECEBF0",

  /** Track of a switch that is off: dark enough (3.4:1) for the white thumb to show on white. */
  switchTrackOff: "#8C8B96",

  /** Inside of the launch-animation wallet, a step lighter than its charcoal pocket. */
  walletInner: "#2B2B33",

  /** Dimmed backdrop behind dialogs and bottom sheets. */
  overlay: "rgba(23, 23, 23, 0.45)",
} as const;

/** Gradient stops for `expo-linear-gradient`. */
export const Gradients = {
  /** Soft lavender wash behind the top of each main screen. */
  header: ["#BE94FF", "#E6D6FF", "#F6F5FA"],
  /** Monthly limit progress: lavender into lemon. */
  limit: [Brand.lavender, Brand.lemon],
} as const;
