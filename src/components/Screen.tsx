import React from "react";
import { ScrollView, View, ViewStyle } from "react-native";
import { usePlanTheme } from "@/src/theme/ThemeProvider";

export function Screen({
  children,
  contentStyle,
  scrollable = true,
}: React.PropsWithChildren<{ contentStyle?: ViewStyle; scrollable?: boolean }>) {
  const { colors } = usePlanTheme();
  const baseStyle = {
    flex: 1 as const,
    backgroundColor: colors.background,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 36,
  };

  if (!scrollable) {
    return <View style={[baseStyle, contentStyle]}>{children}</View>;
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[baseStyle, contentStyle]}
      keyboardShouldPersistTaps="handled"
    >
      <View>{children}</View>
    </ScrollView>
  );
}
