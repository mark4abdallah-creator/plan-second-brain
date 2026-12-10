import React from "react";
import { Text, View } from "react-native";
import { Screen } from "@/src/components/Screen";
import { SectionTitle } from "@/src/components/SectionTitle";
import { Surface } from "@/src/components/Surface";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
export default function TodayScreen() {
 const { colors } = usePlanTheme();
 const date = new Intl.DateTimeFormat(undefined,{weekday:"long",month:"long",day:"numeric"}).format(new Date());
 return <Screen>
  <Text style={{ color:colors.muted,fontSize:10,fontWeight:"700",letterSpacing:1.5 }}>{date.toUpperCase()}</Text>
  <Text style={{ color:colors.text,fontSize:31,lineHeight:37,fontWeight:"700",letterSpacing:-1.1,marginTop:12,maxWidth:300 }}>Make room for what matters.</Text>
  <Text style={{ color:colors.muted,fontSize:14,lineHeight:21,marginTop:8 }}>Your day, brought together in one calm place.</Text>
  <SectionTitle title="Your focus" trailing="Today" />
  <Surface><View style={{ paddingVertical:5 }}><Text style={{ color:colors.text,fontSize:15,fontWeight:"600" }}>A clear start</Text><Text style={{ color:colors.muted,marginTop:6,lineHeight:20 }}>Capture a thought in AI Chat. Plan will organise it into your life.</Text></View></Surface>
  <SectionTitle title="Coming up" /><Surface><Text style={{ color:colors.muted,lineHeight:21 }}>Your events and reminders will appear here once you add them.</Text></Surface>
  <SectionTitle title="Habits" /><Surface><Text style={{ color:colors.muted,lineHeight:21 }}>Your daily routines will live here, with progress and streaks.</Text></Surface>
 </Screen>;
}