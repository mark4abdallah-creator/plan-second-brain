import React, { useCallback, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { Surface } from "@/src/components/Surface";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
import { listPlanItems, PlanItem } from "@/src/lib/items";

const categoryMap: Record<string, string[]> = {
  task: ["task", "reminder"],
  event: ["event", "date"],
  idea: ["idea", "project"],
  habit: ["habit"],
  note: ["note", "journal", "document"],
  shopping: ["shopping", "wishlist"],
  goal: ["goal"],
  project: ["project"],
  finance: ["finance"],
  travel: ["travel", "date"],
  entertainment: ["entertainment"],
  health: ["health"],
  home: ["home", "inventory"],
  document: ["document"],
};

const titles: Record<string, string> = {
  task: "Tasks & reminders",
  event: "Calendar & appointments",
  idea: "Ideas & projects",
  habit: "Habits & routines",
  note: "Notes & knowledge",
  shopping: "Shopping lists",
  goal: "Goals & ambitions",
  project: "Work & career",
  finance: "Finances & expenses",
  travel: "Travel & important dates",
  entertainment: "Books & recommendations",
  health: "Health & fitness",
  home: "Home responsibilities",
  document: "Documents & passwords",
};

export default function CategoryScreen() {
  const { category: routeCategory } = useLocalSearchParams<{ category: string }>();
  const { colors } = usePlanTheme();
  const [items, setItems] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const key = Array.isArray(routeCategory) ? routeCategory[0] : routeCategory;
  const categories = categoryMap[key] || [key];

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      Promise.all(categories.map((category) => listPlanItems(category)))
        .then((results) => {
          if (active) {
            setItems(results.flat().sort((a, b) => b.updated.localeCompare(a.updated)));
            setError("");
          }
        })
        .catch(() => { if (active) setError("These saved items could not be loaded."); })
        .finally(() => { if (active) setLoading(false); });
      return () => { active = false; };
    }, [key]),
  );

  return (
    <Screen>
      <Text style={{ color: colors.text, fontSize: 28, fontWeight: "700", letterSpacing: -0.7 }}>
        {titles[key] || "My Life"}
      </Text>
      <Text style={{ color: colors.muted, marginTop: 6, marginBottom: 22 }}>
        Saved information, organised in one place.
      </Text>
      {loading ? <ActivityIndicator color={colors.accent} /> : error ? (
        <Text style={{ color: colors.danger }}>{error}</Text>
      ) : items.length ? (
        <Surface>
          {items.map((item) => (
            <View key={item.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <Text style={{ color: colors.text, fontWeight: "600" }}>{item.title}</Text>
              <Text style={{ color: colors.muted, fontSize: 11, marginTop: 5 }}>
                {item.category} · Updated {new Date(item.updated).toLocaleDateString()}
              </Text>
              {!!item.data.body && <Text style={{ color: colors.muted, lineHeight: 20, marginTop: 7 }}>{item.data.body}</Text>}
            </View>
          ))}
        </Surface>
      ) : (
        <Surface>
          <Text style={{ color: colors.muted, lineHeight: 21 }}>
            Nothing saved here yet. Tell Plan what you want to remember in AI Chat.
          </Text>
          {key === "document" && (
            <Text style={{ color: colors.muted, lineHeight: 19, marginTop: 10, fontSize: 12 }}>
              Store document references and notes here. Keep passwords, recovery phrases and authentication codes in your device password manager; Plan does not store them.
            </Text>
          )}
        </Surface>
      )}
    </Screen>
  );
}
