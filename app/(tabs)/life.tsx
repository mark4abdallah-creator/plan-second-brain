import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/src/components/Screen";
import { Surface } from "@/src/components/Surface";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
const groups=[["checkmark-circle-outline","Tasks & reminders"],["calendar-outline","Calendar & appointments"],["bulb-outline","Ideas & projects"],["repeat-outline","Habits & routines"],["document-text-outline","Notes & knowledge"],["basket-outline","Shopping lists"],["flag-outline","Goals & ambitions"],["briefcase-outline","Work & career"],["wallet-outline","Finances & expenses"],["airplane-outline","Travel & important dates"],["book-outline","Books & recommendations"],["fitness-outline","Health & fitness"],["home-outline","Home responsibilities"]] as const;
export default function LifeScreen() {
 const { colors,mode,setMode }=usePlanTheme();
 return <Screen><Text style={{ color:colors.text,fontSize:30,fontWeight:"700",letterSpacing:-0.8 }}>My Life</Text><Text style={{ color:colors.muted,marginTop:6,marginBottom:22 }}>Everything you want to keep organised.</Text>
  <Surface style={{ padding:0,overflow:"hidden" }}>{groups.map(([icon,label],index)=><View key={label} style={{ flexDirection:"row",alignItems:"center",gap:13,paddingHorizontal:16,paddingVertical:15,borderBottomColor:colors.border,borderBottomWidth:index===groups.length-1?0:0.5 }}><Ionicons name={icon} size={19} color={colors.accent}/><Text style={{ color:colors.text,flex:1,fontWeight:"500" }}>{label}</Text><Ionicons name="chevron-forward" size={17} color={colors.muted}/></View>)}</Surface>
  <Text style={{ color:colors.text,fontSize:18,fontWeight:"700",marginTop:28,marginBottom:12 }}>Appearance</Text>
  <Surface style={{ flexDirection:"row",gap:10 }}>{(["light","dark"] as const).map(value=><Pressable key={value} onPress={()=>setMode(value)} style={{ flex:1,alignItems:"center",paddingVertical:13,borderRadius:12,borderWidth:1,borderColor:mode===value?colors.accent:colors.border,backgroundColor:mode===value?colors.accentSoft:colors.surfaceAlt }}><Text style={{ color:colors.text,fontWeight:"600",textTransform:"capitalize" }}>{value} mode</Text></Pressable>)}</Surface>
 </Screen>;
}