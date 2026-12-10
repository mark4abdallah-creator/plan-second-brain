import React from "react";
import { Text, View } from "react-native";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
export function SectionTitle({ title, trailing }: { title:string; trailing?:string }) {
 const { colors } = usePlanTheme();
 return <View style={{ flexDirection:"row", alignItems:"center", justifyContent:"space-between", marginBottom:14, marginTop:26 }}><Text style={{ color:colors.text, fontSize:18, fontWeight:"700", letterSpacing:-0.3 }}>{title}</Text>{trailing ? <Text style={{ color:colors.muted, fontSize:12 }}>{trailing}</Text> : null}</View>;
}