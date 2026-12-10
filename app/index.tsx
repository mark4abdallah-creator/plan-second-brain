import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "@/src/auth/AuthProvider";
import { usePlanTheme } from "@/src/theme/ThemeProvider";

export default function Index() {
  const { session, loading } = useAuth();
  const { colors } = usePlanTheme();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.accent} />
        <Text style={{ color: colors.muted, marginTop: 12 }}>Opening Plan…</Text>
      </View>
    );
  }

  return <Redirect href={session ? "/(tabs)/today" : "/(auth)/sign-in"} />;
}
