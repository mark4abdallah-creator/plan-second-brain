import React from "react";
import { Text, View } from "react-native";
import { Screen } from "@/src/components/Screen";
import { Surface } from "@/src/components/Surface";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
export default function CalendarScreen() {
 const { colors } = usePlanTheme(); const now=new Date();
 const month=new Intl.DateTimeFormat(undefined,{month:"long",year:"numeric"}).format(now);
 const first=new Date(now.getFullYear(),now.getMonth(),1).getDay(); const days=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();
 const cells=[...Array(first).fill(0),...Array.from({length:days},(_,i)=>i+1)];
 return <Screen><Text style={{ color:colors.text,fontSize:30,fontWeight:"700",letterSpacing:-0.8 }}>Calendar</Text><Text style={{ color:colors.muted,marginTop:6 }}>A clear view of your time.</Text>
  <Surface style={{ marginTop:24 }}><Text style={{ color:colors.text,fontSize:18,fontWeight:"700",marginBottom:20 }}>{month}</Text>
   <View style={{ flexDirection:"row",flexWrap:"wrap" }}>{["S","M","T","W","T","F","S"].map((d,i)=><Text key={i} style={{ width:"14.2857%",textAlign:"center",marginBottom:12,fontSize:12,fontWeight:"600",color:colors.muted }}>{d}</Text>)}{cells.map((d,i)=><View key={i} style={{ width:"14.2857%",aspectRatio:1,alignItems:"center",justifyContent:"center",borderRadius:30,backgroundColor:d===now.getDate()?colors.accent:"transparent" }}><Text style={{ color:d===now.getDate()?"#FFFFFF":colors.text,fontWeight:d===now.getDate()?"700":"400" }}>{d||""}</Text></View>)}</View>
  </Surface><Text style={{ color:colors.muted,fontSize:13,lineHeight:20,marginTop:18 }}>Calendar events, reminders and deadlines will appear here after calendar storage and sync are connected.</Text>
 </Screen>;
}