import React from "react";
import { ScrollView, View, ViewStyle } from "react-native";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
export function Screen({ children, contentStyle }: React.PropsWithChildren<{ contentStyle?: ViewStyle }>) {
 const { colors } = usePlanTheme();
 return <ScrollView style={{ flex:1, backgroundColor:colors.background }} contentContainerStyle={[{ paddingHorizontal:22, paddingTop:24, paddingBottom:36 },contentStyle]} keyboardShouldPersistTaps="handled"><View>{children}</View></ScrollView>;
}