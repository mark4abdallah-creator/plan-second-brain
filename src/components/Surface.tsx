import React from "react";
import { View, ViewStyle } from "react-native";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
export function Surface({ children, style }: React.PropsWithChildren<{ style?:ViewStyle }>) {
 const { colors } = usePlanTheme();
 return <View style={[{ backgroundColor:colors.surface, borderColor:colors.border, borderWidth:1, borderRadius:18, padding:16 },style]}>{children}</View>;
}