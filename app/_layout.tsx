import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ThemeProvider, usePlanTheme } from "@/src/theme/ThemeProvider";
function RootNavigator() {
  const { mode, colors } = usePlanTheme();
  return <><StatusBar style={mode === "dark" ? "light" : "dark"} /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} /></>;
}
export default function RootLayout() { return <ThemeProvider><RootNavigator /></ThemeProvider>; }