export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999,
} as const;

export const FontSize = {
  xxs: 10,
  xs: 11,
  sm: 12,
  md: 13,
  base: 15,
  lg: 16,
  xl: 20,
  xxl: 30,
  display: 33,
} as const;

/** Shared height for inputs, primary buttons and segmented controls. */
export const ControlHeight = 53;

/** Soft charcoal-tinted shadows for cards and floating buttons on the light theme. */
export const Shadow = {
  card: {
    shadowColor: "#171717",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  raised: {
    shadowColor: "#171717",
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;
