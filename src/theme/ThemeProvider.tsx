import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { palettes, ThemeMode } from "./palette";
type ThemeContextValue = { mode: ThemeMode; colors: typeof palettes.light; setMode: (mode: ThemeMode) => void };
const ThemeContext = createContext<ThemeContextValue | null>(null);
export function ThemeProvider({ children }: React.PropsWithChildren) {
 const system = useColorScheme();
 const [mode, setModeState] = useState<ThemeMode>(system === "dark" ? "dark" : "light");
 useEffect(() => { AsyncStorage.getItem("plan.theme").then(saved => { if (saved === "light" || saved === "dark") setModeState(saved); }).catch(() => undefined); }, []);
 const setMode = (next: ThemeMode) => { setModeState(next); AsyncStorage.setItem("plan.theme", next).catch(() => undefined); };
 const value = useMemo(() => ({ mode, colors: palettes[mode], setMode }), [mode]);
 return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function usePlanTheme() { const value = useContext(ThemeContext); if (!value) throw new Error("usePlanTheme must be used inside ThemeProvider"); return value; }