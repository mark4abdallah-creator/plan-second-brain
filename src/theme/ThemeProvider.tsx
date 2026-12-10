import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import {
  BackgroundChoice,
  backgroundChoices,
  palettes,
  ThemeMode,
} from "./palette";

type ThemeColors = typeof palettes.light;
type ThemeContextValue = {
  mode: ThemeMode;
  resolvedMode: "light" | "dark";
  backgroundChoice: BackgroundChoice;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => void;
  setBackgroundChoice: (choice: BackgroundChoice) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: React.PropsWithChildren) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [backgroundChoice, setBackgroundChoiceState] =
    useState<BackgroundChoice>("warm");

  useEffect(() => {
    AsyncStorage.multiGet(["plan.theme", "plan.background"])
      .then(([savedMode, savedBackground]) => {
        if (
          savedMode?.[1] === "system" ||
          savedMode?.[1] === "light" ||
          savedMode?.[1] === "dark"
        ) {
          setModeState(savedMode[1]);
        }
        const choice = savedBackground?.[1] as BackgroundChoice | undefined;
        if (choice && choice in backgroundChoices) {
          setBackgroundChoiceState(choice);
        }
      })
      .catch(() => undefined);
  }, []);

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem("plan.theme", next).catch(() => undefined);
  };

  const setBackgroundChoice = (next: BackgroundChoice) => {
    setBackgroundChoiceState(next);
    AsyncStorage.setItem("plan.background", next).catch(() => undefined);
  };

  const resolvedMode: "light" | "dark" =
    mode === "system" ? (system === "dark" ? "dark" : "light") : mode;

  const colors = useMemo(
    () => ({
      ...palettes[resolvedMode],
      background: backgroundChoices[backgroundChoice][resolvedMode],
    }),
    [resolvedMode, backgroundChoice],
  );

  const value = useMemo(
    () => ({
      mode,
      resolvedMode,
      backgroundChoice,
      colors,
      setMode,
      setBackgroundChoice,
    }),
    [mode, resolvedMode, backgroundChoice, colors],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function usePlanTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("usePlanTheme must be used inside ThemeProvider");
  return value;
}
