import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/src/components/Screen";
import { Surface } from "@/src/components/Surface";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
import { ItemStatus, listPlanItems, localDayKey, PlanItem, setPlanItemStatus } from "@/src/lib/items";

const categoryMap: Record<string, string[]> = {
  task: ["task", "reminder"], event: ["event", "date"], idea: ["idea"],
  habit: ["habit"], note: ["note", "journal"], shopping: ["shopping", "wishlist"],
  goal: ["goal"], project: ["project"], finance: ["finance"], travel: ["travel"],
  entertainment: ["entertainment"], health: ["health"], home: ["home", "inventory"],
  document: ["document"],
};
const titles: Record<string, string> = {
  task: "Tasks & reminders", event: "Calendar & appointments", idea: "Ideas & projects",
  habit: "Habits & routines", note: "Notes & knowledge", shopping: "Shopping lists",
  goal: "Goals & ambitions", project: "Work & career", finance: "Finances & expenses",
  travel: "Travel", entertainment: "Books & recommendations", health: "Health & fitness",
  home: "Home responsibilities", document: "Documents", history: "Completed history", "archived-history": "Archived items",
};

export default function CategoryScreen() {
  const { category: routeCategory } = useLocalSearchParams<{ category: string }>();
  const { colors } = usePlanTheme();
  const [items, setItems] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<ItemStatus>("active");
  const [busy, setBusy] = useState<string | null>(null);
  const key = Array.isArray(routeCategory) ? routeCategory[0] : routeCategory;
  const categories = key === "history" || key === "archived-history" ? undefined : (categoryMap[key] || [key]);

  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    const requests = categories
      ? categories.map((category) => listPlanItems(category, [status]))
      : [listPlanItems(undefined, [key === "archived-history" ? "archived" : "done"])];
    Promise.all(requests)
      .then((results) => {
        if (active) {
          setItems(results.flat().sort((a, b) => b.updated.localeCompare(a.updated)));
          setError("");
        }
      })
      .catch(() => { if (active) setError("These saved items could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [key, status]);

  useFocusEffect(load);

  const changeStatus = async (item: PlanItem, next: "done" | "active" | "archived") => {
    if (busy) return;
    setBusy(item.id);
    try {
      const updated = await setPlanItemStatus(item.id, next);
      setItems((current) => current
        .map((entry) => entry.id === item.id ? updated : entry)
        .filter((entry) => next === "done" ? entry.category === "habit" && entry.id === item.id : entry.id !== item.id));
    } catch (e) {
      Alert.alert("Could not update item", e instanceof Error ? e.message : "Try again.");
    } finally { setBusy(null); }
  };

  const groupedItems = items.reduce<Record<string, PlanItem[]>>((groups, item) => {
    const list = item.data.list || item.category;
    (groups[list] ||= []).push(item);
    return groups;
  }, {});

  return (
    <Screen>
      <Text style={{ color: colors.text, fontSize: 28, fontWeight: "700", letterSpacing: -0.7 }}>{titles[key] || "My Life"}</Text>
      <Text style={{ color: colors.muted, marginTop: 6, marginBottom: 18 }}>Manage active items and keep your history.</Text>
      {key !== "history" && key !== "archived-history" && (
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 18 }}>
          {(["active", "done", "archived"] as ItemStatus[]).map((value) => (
            <Pressable key={value} onPress={() => setStatus(value)} style={{ flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: "center", backgroundColor: status === value ? colors.accentSoft : colors.surface, borderWidth: 1, borderColor: status === value ? colors.accent : colors.border }}>
              <Text style={{ color: colors.text, fontWeight: "600", fontSize: 12 }}>{value === "done" ? "Completed" : value[0].toUpperCase() + value.slice(1)}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {loading ? <ActivityIndicator color={colors.accent} /> : error ? (
        <Text style={{ color: colors.danger }}>{error}</Text>
      ) : items.length ? (
        <Surface>
          {Object.entries(groupedItems).map(([listName, listItems]) => (
            <View key={listName}>
              <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 13, paddingTop: 10, paddingBottom: 4 }}>{listName} · {listItems.length}</Text>
              {listItems.map((item) => {
                const todayKey = localDayKey(new Date(), typeof item.data.zone === "string" ? item.data.zone : undefined);
                const habitDoneToday = item.category === "habit" && Array.isArray(item.data.completions) && item.data.completions.some((value) => typeof value === "string" && value.slice(0, 10) === todayKey);
                const checked = item.status === "done" || habitDoneToday;
                return (
            <View key={item.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Pressable
                  onPress={() => changeStatus(item, checked && item.category !== "habit" ? "active" : "done")}
                  disabled={busy === item.id || (item.category === "habit" && habitDoneToday)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: checked ? colors.accent : colors.border, backgroundColor: checked ? colors.accent : "transparent", alignItems: "center", justifyContent: "center" }}
                >
                  {busy === item.id ? <ActivityIndicator color={colors.accent} size="small" /> : checked ? <Ionicons name="checkmark" size={17} color="#FFFFFF" /> : <Ionicons name="ellipse-outline" size={15} color={colors.muted} />}
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: "600", textDecorationLine: item.status === "done" ? "line-through" : "none" }}>{item.title}</Text>
                  <Text style={{ color: colors.muted, fontSize: 11, marginTop: 5 }}>
                    {item.category}{item.data.list ? " · " + item.data.list : ""}{item.data.group ? " · " + item.data.group : ""}{item.data.deadlineDate ? " · Due " + new Date(item.data.deadlineDate + "T12:00:00").toLocaleDateString() : ""}{item.data.purchasePriority ? " · " + item.data.purchasePriority : ""}
                  </Text>
                </View>
                {item.status !== "active" && (
                  <Pressable onPress={() => changeStatus(item, "active")} accessibilityLabel="Restore item" style={{ padding: 7 }}>
                    <Ionicons name="refresh-outline" size={19} color={colors.accent} />
                  </Pressable>
                )}
              </View>
              {!!item.data.body && <Text style={{ color: colors.muted, lineHeight: 20, marginTop: 7, marginLeft: 38 }}>{item.data.body}</Text>}
              {!!item.data.completedAt && <Text style={{ color: colors.muted, fontSize: 10, marginTop: 5, marginLeft: 38 }}>Completed {new Date(item.data.completedAt).toLocaleString()}</Text>}
              {item.category === "habit" && Array.isArray(item.data.completions) && item.data.completions.length > 0 && (
                <Text style={{ color: colors.muted, fontSize: 10, marginTop: 5, marginLeft: 38 }}>{item.data.completions.length} completed occurrences</Text>
              )}
            </View>
                );
              })}
            </View>
          ))}
        </Surface>
      ) : (
        <Surface><Text style={{ color: colors.muted, lineHeight: 21 }}>{status === "active" ? "Nothing active here yet. Tell Plan what you want to organise in AI Chat." : "No items in this view."}</Text></Surface>
      )}
    </Screen>
  );
}
