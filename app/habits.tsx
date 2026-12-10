import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/src/components/Screen";
import { Surface } from "@/src/components/Surface";
import { SectionTitle } from "@/src/components/SectionTitle";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
import { listPlanItems, PlanItem } from "@/src/lib/items";
import { getHabitSummary, habitPeriodLabel, recordHabitProgress } from "@/src/lib/habits";

function HabitCard({ item, colors, onChanged }: { item: PlanItem; colors: ReturnType<typeof usePlanTheme>["colors"]; onChanged: (item: PlanItem) => void }) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const habit = item.data.habit!;
  const summary = getHabitSummary(item);
  if (!summary) return null;
  const measurable = !["completion", "sessions"].includes(habit.measurement);
  const log = async () => {
    if (busy) return;
    const value = measurable ? Number(amount.replace(",", ".")) : undefined;
    if (measurable && (!amount.trim() || !Number.isFinite(value) || value! < 0)) {
      Alert.alert("Check the amount", "Enter a valid number to record your progress.");
      return;
    }
    setBusy(true);
    try {
      const updated = await recordHabitProgress(item, value);
      onChanged(updated);
      setAmount("");
    } catch (error) {
      Alert.alert("Could not update habit", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };
  const percent = Math.min(100, Math.round((summary.current / summary.target) * 100));
  return (
    <Surface style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colors.accentSoft }}>
          <Ionicons name={habit.frequency === "daily" ? "sunny-outline" : "repeat-outline"} size={19} color={colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: "700" }}>{item.title}</Text>
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>
            {habit.target} {habit.unit || habit.measurement} {habit.frequency === "daily" ? "per day" : "per week"}
          </Text>
        </View>
        {summary.complete ? <Ionicons name="checkmark-circle" size={22} color={colors.accent} /> : null}
      </View>
      <View style={{ height: 7, borderRadius: 4, backgroundColor: colors.surfaceAlt, marginTop: 16, overflow: "hidden" }}>
        <View style={{ height: 7, width: (percent + "%") as `${number}%`, backgroundColor: colors.accent, borderRadius: 4 }} />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 7 }}>
        <Text style={{ color: colors.text, fontSize: 12, fontWeight: "600" }}>
          {summary.current} / {summary.target} {habit.unit || ""}
        </Text>
        <Text style={{ color: colors.muted, fontSize: 11 }}>{habitPeriodLabel(item, summary)}</Text>
      </View>
      {measurable ? (
        <View style={{ flexDirection: "row", gap: 8, marginTop: 13, alignItems: "center" }}>
          <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={"Enter " + (habit.unit || "amount")} placeholderTextColor={colors.muted} style={{ flex: 1, color: colors.text, backgroundColor: colors.surfaceAlt, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: colors.border }} />
          <Pressable onPress={log} disabled={busy} style={{ backgroundColor: colors.accent, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 11 }}>
            {busy ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 12 }}>Save</Text>}
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={log} disabled={busy || (habit.frequency === "daily" && summary.complete) || (habit.strictLimit && summary.complete)} style={{ marginTop: 13, borderRadius: 10, paddingVertical: 11, alignItems: "center", backgroundColor: summary.complete ? colors.accentSoft : colors.accent }}>
          {busy ? <ActivityIndicator color={summary.complete ? colors.accent : "#FFFFFF"} size="small" /> : <Text style={{ color: summary.complete ? colors.accent : "#FFFFFF", fontWeight: "700", fontSize: 12 }}>{habit.frequency === "daily" ? summary.complete ? "Completed today" : "Mark complete" : "Log session"}</Text>}
        </Pressable>
      )}
    </Surface>
  );
}

export default function HabitsScreen() {
  const { colors } = usePlanTheme();
  const [items, setItems] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    listPlanItems("habit")
      .then((result) => { if (active) { setItems(result.filter((item) => !!item.data.habit)); setError(""); } })
      .catch(() => { if (active) setError("Habits could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));
  const daily = items.filter((item) => item.data.habit?.frequency === "daily");
  const weekly = items.filter((item) => item.data.habit?.frequency !== "daily");
  const changed = (updated: PlanItem) => setItems((current) => current.map((item) => item.id === updated.id ? updated : item));
  return (
    <Screen>
      <Text style={{ color: colors.text, fontSize: 30, fontWeight: "700", letterSpacing: -0.8 }}>Habits</Text>
      <Text style={{ color: colors.muted, marginTop: 6 }}>Build consistency at your own pace.</Text>
      {loading ? <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} /> : error ? <Text style={{ color: colors.danger, marginTop: 20 }}>{error}</Text> : (
        <>
          <SectionTitle title="Daily habits" trailing={daily.length ? String(daily.length) : undefined} />
          {daily.length ? daily.map((item) => <HabitCard key={item.id} item={item} colors={colors} onChanged={changed} />) : <Surface><Text style={{ color: colors.muted }}>No daily habits yet. Tell Plan what you want to practise every day in AI Chat.</Text></Surface>}
          <SectionTitle title="Weekly habits" trailing={weekly.length ? String(weekly.length) : undefined} />
          {weekly.length ? weekly.map((item) => <HabitCard key={item.id} item={item} colors={colors} onChanged={changed} />) : <Surface><Text style={{ color: colors.muted }}>No weekly targets yet. For example, tell Plan: "I want to go to the gym twice a week."</Text></Surface>}
        </>
      )}
    </Screen>
  );
}
