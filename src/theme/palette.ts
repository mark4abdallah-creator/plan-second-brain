export const palettes = {
  light: {
    background: "#F6F5F1",
    surface: "#FFFFFF",
    surfaceAlt: "#EFEEE8",
    text: "#20231F",
    muted: "#858980",
    border: "#E7E6DF",
    accent: "#557B68",
    accentSoft: "#E5EEE8",
    danger: "#B85F55",
  },
  dark: {
    background: "#171A18",
    surface: "#222724",
    surfaceAlt: "#2B322E",
    text: "#F1F3EF",
    muted: "#A0AAA2",
    border: "#343D37",
    accent: "#9CC6AA",
    accentSoft: "#293D31",
    danger: "#E28D82",
  },
};

export type ThemeMode = "system" | "light" | "dark";
export type BackgroundChoice = "warm" | "white" | "sage" | "lavender" | "rose";

export const backgroundChoices: Record<
  BackgroundChoice,
  { label: string; light: string; dark: string; swatch: string }
> = {
  warm: { label: "Warm", light: "#F6F5F1", dark: "#171A18", swatch: "#F6F5F1" },
  white: { label: "White", light: "#FFFFFF", dark: "#141716", swatch: "#FFFFFF" },
  sage: { label: "Sage", light: "#EDF3EE", dark: "#17211B", swatch: "#DCE9DF" },
  lavender: { label: "Lavender", light: "#F1EFF8", dark: "#1D1A27", swatch: "#E6E0F2" },
  rose: { label: "Rose", light: "#F8EFEE", dark: "#261B1C", swatch: "#F1DEDC" },
};
