import React, { useCallback, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { SectionTitle } from "@/src/components/SectionTitle";
import { Surface } from "@/src/components/Surface";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
import { listPlanItems, localDayKey, PlanItem, setPlanItemStatus } from "@/src/lib/items";
import { Alert, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";

function ItemLine({ item, colors, onComplete, busy }: { item: PlanItem; colors: ReturnType<typeof usePlanTheme>["colors"]; onComplete: (item: PlanItem) => void; busy: boolean }) {
  const detail = item.data.starts
    ? new Date(item.data.starts).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : item.data.deadline
      ? "Deadline"
      : item.category;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      {item.category === "task" || item.category === "reminder" || item.category === "habit" ? (
        <Pressable onPress={() => onComplete(item)} disabled={busy || (item.category === "habit" && Array.isArray(item.data.completions) && item.data.completions.some((value) => typeof value === "string" && value.slice(0, 10) === localDayKey(new Date(), typeof item.data.zone === "string" ? item.data.zone : undefined)))} accessibilityRole="checkbox" accessibilityLabel={"Complete " + item.title} style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
          {busy ? <ActivityIndicator size="small" color={colors.accent} /> : item.category === "habit" && Array.isArray(item.data.completions) && item.data.completions.some((value) => typeof value === "string" && value.slice(0, 10) === new Date().toISOString().slice(0, 10)) ? <Ionicons name="checkmark-circle" size={21} color={colors.accent} /> : <Ionicons name="ellipse-outline" size={15} color={colors.muted} />}
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontWeight: "600", fontSize: 14 }}>{item.title}</Text>
        <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{detail}</Text>
      </View>
    </View>
  );
}

export default function TodayScreen() {
  const { colors } = usePlanTheme();
  const [items, setItems] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const date = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      listPlanItems()
        .then((result) => { if (active) { setItems(result); setError(""); } })
        .catch(() => { if (active) setError("Your saved items could not be loaded."); })
        .finally(() => { if (active) setLoading(false); });
      return () => { active = false; };
    }, []),
  );

  const todayKey = new Date().toDateString();
  const tasks = items.filter((item) => ["task", "reminder"].includes(item.category) && item.data.starts && new Date(item.data.starts).getTime() <= new Date().setHours(23, 59, 59, 999)).slice(0, 5);
  const events = items.filter((item) => ["event", "date"].includes(item.category) && item.data.starts && new Date(item.data.starts).toDateString() === todayKey).slice(0, 5);
  const habits = items.filter((item) => item.category === "habit").slice(0, 5);
  const complete = async (item: PlanItem) => {
    if (busy) return;
    setBusy(item.id);
    try {
      const updated = await setPlanItemStatus(item.id, "done");
      setItems((current) => item.category === "habit"
        ? current.map((entry) => entry.id === item.id ? updated : entry)
        : current.filter((entry) => entry.id !== item.id));
    } catch (e) {
      Alert.alert("Could not complete task", e instanceof Error ? e.message : "Try again.");
    } finally { setBusy(null); }
  };

  return (
    <Screen>
      <Text style={{ color: colors.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1.5 }}>{date.toUpperCase()}</Text>
      <Text style={{ color: colors.text, fontSize: 31, lineHeight: 37, fontWeight: "700", letterSpacing: -1.1, marginTop: 12, maxWidth: 300 }}>Make room for what matters.</Text>
      <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 8 }}>Your day, brought together in one calm place.</Text>

      {loading && <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />}
      {!!error && <Text style={{ color: colors.danger, marginTop: 18 }}>{error}</Text>}

      <SectionTitle title="Your focus" trailing="Tasks & reminders" />
      <Surface>
        {tasks.length ? tasks.map((item) => <ItemLine key={item.id} item={item} colors={colors} onComplete={complete} busy={busy === item.id} />) : (
          <Text style={{ color: colors.muted, lineHeight: 21, paddingVertical: 5 }}>Nothing urgent here. Capture a task in AI Chat whenever it comes to mind.</Text>
        )}
      </Surface>

      <SectionTitle title="Coming up" />
      <Surface>
        {events.length ? events.map((item) => <ItemLine key={item.id} item={item} colors={colors} onComplete={complete} busy={busy === item.id} />) : (
          <Text style={{ color: colors.muted, lineHeight: 21 }}>Your events and important dates will appear here.</Text>
        )}
      </Surface>

      <SectionTitle title="Habits" />
      <Surface>
        {habits.length ? habits.map((item) => <ItemLine key={item.id} item={item} colors={colors} onComplete={complete} busy={busy === item.id} />) : (
          <Text style={{ color: colors.muted, lineHeight: 21 }}>Your routines and progress will live here.</Text>
        )}
      </Surface>
    </Screen>
  );
}
