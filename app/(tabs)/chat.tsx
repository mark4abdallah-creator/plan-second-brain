import React, { useEffect, useState } from "react";
import { Alert, ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/src/components/Screen";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
import { listLocalMessages, saveLocalMessage, LocalMessage } from "@/src/lib/localStore";
export default function ChatScreen() {
 const { colors }=usePlanTheme();
 const [message,setMessage]=useState("");
 const [items,setItems]=useState<LocalMessage[]>([]);
 const [ready,setReady]=useState(false);
 const [saving,setSaving]=useState(false);
 useEffect(()=>{listLocalMessages().then(setItems).catch(()=>Alert.alert("Storage unavailable","Your local messages could not be loaded.")).finally(()=>setReady(true));},[]);
 const send=async()=>{
  const value=message.trim(); if(!value||saving) return;
  setSaving(true);
  try { const saved=await saveLocalMessage(value); setItems(prev=>[saved,...prev]); setMessage(""); }
  catch { Alert.alert("Not saved","Plan could not save this message on your device. Please try again."); }
  finally { setSaving(false); }
 };
 return <Screen contentStyle={{flex:1}}>
  <Text style={{color:colors.text,fontSize:30,fontWeight:"700",letterSpacing:-0.8}}>AI Chat</Text>
  <Text style={{color:colors.muted,marginTop:6,lineHeight:21}}>A place to think out loud. Your organiser will turn messages into structured memories.</Text>
  <View style={{flexDirection:"row",alignItems:"center",gap:10,backgroundColor:colors.accentSoft,borderRadius:14,padding:12,marginTop:22}}>
   <Ionicons name="sparkles" size={18} color={colors.accent}/><Text style={{color:colors.text,flex:1,fontSize:12,lineHeight:18}}>Messages are saved privately on this device. AI organisation and cloud sync are not connected yet.</Text>
  </View>
  <View style={{minHeight:280,marginTop:28,gap:12}}>
   {!ready ? <ActivityIndicator color={colors.accent}/> : items.length===0 ? <Text style={{color:colors.muted,textAlign:"center",marginTop:45}}>What would you like Plan to remember?</Text> : items.map(item=><View key={item.id} style={{alignSelf:"flex-end",maxWidth:"90%",padding:14,borderRadius:16,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface}}>
    <Text style={{color:colors.text,lineHeight:21}}>{item.content}</Text><Text style={{color:colors.muted,fontSize:10,marginTop:8}}>Saved on this device · not synced</Text>
   </View>)}
  </View>
  <View style={{flexDirection:"row",alignItems:"flex-end",borderWidth:1,borderRadius:22,padding:8,marginTop:16,backgroundColor:colors.surface,borderColor:colors.border}}>
   <TextInput value={message} onChangeText={setMessage} placeholder="Tell Plan anything…" placeholderTextColor={colors.muted} multiline style={{flex:1,minHeight:42,maxHeight:120,paddingHorizontal:10,paddingTop:10,color:colors.text}}/>
   <Pressable onPress={send} disabled={saving||!message.trim()} accessibilityLabel="Save message on this device" style={{width:40,height:40,borderRadius:20,alignItems:"center",justifyContent:"center",backgroundColor:colors.accent,opacity:saving||!message.trim()?0.55:1}}>
    {saving?<ActivityIndicator color="#FFFFFF"/>:<Ionicons name="arrow-up" size={20} color="#FFFFFF"/>}
   </Pressable>
  </View>
 </Screen>;
}