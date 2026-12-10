import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/src/components/Screen";
import { Surface } from "@/src/components/Surface";
import { useAuth } from "@/src/auth/AuthProvider";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
import { BackgroundChoice, backgroundChoices, ThemeMode } from "@/src/theme/palette";
import { getCategoryCounts } from "@/src/lib/items";

const groups = [
  ["checkmark-circle-outline", "Tasks & reminders", "task", ["task", "reminder"]],
  ["calendar-outline", "Calendar & appointments", "event", ["event", "date"]],
  ["bulb-outline", "Ideas", "idea", ["idea"]],
  ["repeat-outline", "Habits & routines", "habit", ["habit"]],
  ["document-text-outline", "Notes & knowledge", "note", ["note", "journal"]],
  ["basket-outline", "Shopping lists", "shopping", ["shopping", "wishlist"]],
  ["flag-outline", "Goals & ambitions", "goal", ["goal"]],
  ["briefcase-outline", "Projects & work", "project", ["project"]],
  ["wallet-outline", "Finances & expenses", "finance", ["finance"]],
  ["airplane-outline", "Travel & important dates", "travel", ["travel"]],
  ["book-outline", "Books & recommendations", "entertainment", ["entertainment"]],
  ["fitness-outline", "Health & fitness", "health", ["health"]],
  ["home-outline", "Home responsibilities", "home", ["home", "inventory"]],
  ["folder-outline", "Documents", "document", ["document"]],
] as const;

export default function LifeScreen() {
  const { colors, mode, setMode, backgroundChoice, setBackgroundChoice } = usePlanTheme();
  const { signOut } = useAuth();
  const [counts, setCounts] = useState<Record<string, { active: number; done: number; archived: number }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    getCategoryCounts()
      .then((value) => { if (active) { setCounts(value); setError(""); } })
      .catch(() => { if (active) setError("Categories could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));

  const visible = groups.filter(([, , , keys]) => keys.some((key) => (counts[key]?.active || 0) > 0));
  const completedCount = Object.values(counts).reduce((sum, value) => sum + value.done, 0);
  const archivedCount = Object.values(counts).reduce((sum, value) => sum + value.archived, 0);

  return (
    <Screen>
      <Text style={{ color: colors.text, fontSize: 30, fontWeight: "700", letterSpacing: -0.8 }}>My Life</Text>
      <Text style={{ color: colors.muted, marginTop: 6, marginBottom: 22 }}>Everything you want to keep organised.</Text>

      <Pressable onPress={() => router.push("/habits")} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 15, marginBottom: 18, borderRadius: 16, backgroundColor: colors.accentSoft }}>
        <Ionicons name="repeat-outline" size={21} color={colors.accent} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>Habit tracker</Text>
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>Daily routines and weekly targets</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>

      {loading ? <ActivityIndicator color={colors.accent} /> : error ? (
        <Text style={{ color: colors.danger }}>{error}</Text>
      ) : visible.length ? (
        <Surface style={{ padding: 0, overflow: "hidden" }}>
          {visible.map(([icon, label, category, keys], index) => {
            const count = keys.reduce((sum, key) => sum + (counts[key]?.active || 0), 0);
            return (
              <Pressable key={category} onPress={() => router.push({ pathname: "/category/[category]", params: { category } })}
                style={{ flexDirection: "row", alignItems: "center", gap: 13, paddingHorizontal: 16, paddingVertical: 15, borderBottomColor: colors.border, borderBottomWidth: index === visible.length - 1 ? 0 : 0.5 }}>
                <Ionicons name={icon} size={19} color={colors.accent} />
                <Text style={{ color: colors.text, flex: 1, fontWeight: "500" }}>{label}</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginRight: 4 }}>{count}</Text>
                <Ionicons name="chevron-forward" size={17} color={colors.muted} />
              </Pressable>
            );
          })}
        </Surface>
      ) : (
        <Surface><Text style={{ color: colors.muted, lineHeight: 21 }}>Your saved categories will appear here automatically as you add information in AI Chat.</Text></Surface>
      )}

      {completedCount > 0 && (
        <Pressable onPress={() => router.push({ pathname: "/category/[category]", params: { category: "history" } })}
          style={{ flexDirection: "row", alignItems: "center", paddingVertical: 16, gap: 10 }}>
          <Ionicons name="time-outline" size={19} color={colors.muted} />
          <Text style={{ color: colors.text, flex: 1, fontWeight: "600" }}>Completed history</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{completedCount}</Text>
          <Ionicons name="chevron-forward" size={17} color={colors.muted} />
        </Pressable>
      )}

      {archivedCount > 0 && (
        <Pressable onPress={() => router.push({ pathname: "/category/[category]", params: { category: "archived-history" } })}
          style={{ flexDirection: "row", alignItems: "center", paddingVertical: 16, gap: 10 }}>
          <Ionicons name="archive-outline" size={19} color={colors.muted} />
          <Text style={{ color: colors.text, flex: 1, fontWeight: "600" }}>Archived items</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{archivedCount}</Text>
          <Ionicons name="chevron-forward" size={17} color={colors.muted} />
        </Pressable>
      )}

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
