import React from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/src/components/Screen";
import { Surface } from "@/src/components/Surface";
import { useAuth } from "@/src/auth/AuthProvider";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
import { BackgroundChoice, backgroundChoices, ThemeMode } from "@/src/theme/palette";

const groups = [
  ["checkmark-circle-outline", "Tasks & reminders", "task"],
  ["calendar-outline", "Calendar & appointments", "event"],
  ["bulb-outline", "Ideas & projects", "idea"],
  ["repeat-outline", "Habits & routines", "habit"],
  ["document-text-outline", "Notes & knowledge", "note"],
  ["basket-outline", "Shopping lists", "shopping"],
  ["flag-outline", "Goals & ambitions", "goal"],
  ["briefcase-outline", "Work & career", "project"],
  ["wallet-outline", "Finances & expenses", "finance"],
  ["airplane-outline", "Travel & important dates", "travel"],
  ["book-outline", "Books & recommendations", "entertainment"],
  ["fitness-outline", "Health & fitness", "health"],
  ["home-outline", "Home responsibilities", "home"],
  ["folder-outline", "Documents & passwords", "document"],
] as const;

export default function LifeScreen() {
  const { colors, mode, setMode, backgroundChoice, setBackgroundChoice } = usePlanTheme();
  const { signOut } = useAuth();

  return (
    <Screen>
      <Text style={{ color: colors.text, fontSize: 30, fontWeight: "700", letterSpacing: -0.8 }}>My Life</Text>
      <Text style={{ color: colors.muted, marginTop: 6, marginBottom: 22 }}>Everything you want to keep organised.</Text>

      <Surface style={{ padding: 0, overflow: "hidden" }}>
        {groups.map(([icon, label, category], index) => (
          <Pressable
            key={label}
            onPress={() => router.push({ pathname: "/category/[category]", params: { category } })}
            style={{ flexDirection: "row", alignItems: "center", gap: 13, paddingHorizontal: 16, paddingVertical: 15, borderBottomColor: colors.border, borderBottomWidth: index === groups.length - 1 ? 0 : 0.5 }}
          >
            <Ionicons name={icon} size={19} color={colors.accent} />
            <Text style={{ color: colors.text, flex: 1, fontWeight: "500" }}>{label}</Text>
            <Ionicons name="chevron-forward" size={17} color={colors.muted} />
          </Pressable>
        ))}
      </Surface>

      <Text style={{ color: colors.text, fontSize: 18, fontWeight: "700", marginTop: 28, marginBottom: 12 }}>Appearance</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 10 }}>Theme</Text>
      <Surface style={{ flexDirection: "row", gap: 8, padding: 8 }}>
        {(["system", "light", "dark"] as ThemeMode[]).map((value) => (
          <Pressable key={value} onPress={() => setMode(value)} style={{ flex: 1, alignItems: "center", paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: mode === value ? colors.accent : colors.border, backgroundColor: mode === value ? colors.accentSoft : colors.surfaceAlt }}>
            <Text style={{ color: colors.text, fontWeight: "600", textTransform: "capitalize", fontSize: 12 }}>{value}</Text>
          </Pressable>
        ))}
      </Surface>

      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 18, marginBottom: 10 }}>Background colour</Text>
      <Surface style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 15 }}>
        {(Object.keys(backgroundChoices) as BackgroundChoice[]).map((choice) => (
          <Pressable key={choice} onPress={() => setBackgroundChoice(choice)} accessibilityLabel={backgroundChoices[choice].label + " background"} style={{ alignItems: "center", gap: 7 }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: backgroundChoices[choice].swatch, borderWidth: backgroundChoice === choice ? 3 : 1, borderColor: backgroundChoice === choice ? colors.accent : colors.border }} />
            <Text style={{ color: colors.muted, fontSize: 10 }}>{backgroundChoices[choice].label}</Text>
          </Pressable>
        ))}
      </Surface>

      <Pressable onPress={() => signOut().catch(() => undefined)} style={{ marginTop: 28, paddingVertical: 14, alignItems: "center" }}>
        <Text style={{ color: colors.danger, fontWeight: "600" }}>Sign out</Text>
      </Pressable>
    </Screen>
  );
}
