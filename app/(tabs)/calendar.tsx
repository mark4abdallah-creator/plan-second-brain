import React, { useCallback, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { Surface } from "@/src/components/Surface";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
import { listPlanItems, PlanItem } from "@/src/lib/items";

export default function CalendarScreen() {
  const { colors } = usePlanTheme();
  const now = new Date();
  const [events, setEvents] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const month = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(now);
  const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const cells = [...Array(first).fill(0), ...Array.from({ length: days }, (_, i) => i + 1)];
  const eventDays = new Set(
    events
      .filter((event) => event.data.starts)
      .map((event) => new Date(event.data.starts as string))
      .filter((date) => date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear())
      .map((date) => date.getDate()),
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      listPlanItems("event")
        .then((result) => { if (active) { setEvents(result); setError(""); } })
        .catch(() => { if (active) setError("Calendar events could not be loaded."); })
        .finally(() => { if (active) setLoading(false); });
      return () => { active = false; };
    }, []),
  );

  const monthEvents = events.filter((event) => {
    if (!event.data.starts) return false;
    const date = new Date(event.data.starts);
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  });
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
  const upcomingDeadlines = events
    .filter((event) => event.data.deadline && event.data.starts && Date.parse(event.data.starts) > monthEnd)
    .sort((a, b) => Date.parse(a.data.starts!) - Date.parse(b.data.starts!))
    .slice(0, 8);

  return (
    <Screen>
      <Text style={{ color: colors.text, fontSize: 30, fontWeight: "700", letterSpacing: -0.8 }}>Calendar</Text>
      <Text style={{ color: colors.muted, marginTop: 6 }}>A clear view of your time.</Text>
      <Surface style={{ marginTop: 24 }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: "700", marginBottom: 20 }}>{month}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
            <Text key={index} style={{ width: "14.2857%", textAlign: "center", marginBottom: 12, fontSize: 12, fontWeight: "600", color: colors.muted }}>{day}</Text>
          ))}
          {cells.map((day, index) => (
            <View key={index} style={{ width: "14.2857%", aspectRatio: 1, alignItems: "center", justifyContent: "center" }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: day === now.getDate() ? colors.accent : "transparent" }}>
                <Text style={{ color: day === now.getDate() ? "#FFFFFF" : colors.text, fontWeight: day === now.getDate() ? "700" : "400" }}>{day || ""}</Text>
              </View>
              {eventDays.has(day) && <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.accent, position: "absolute", bottom: 1 }} />}
            </View>
          ))}
        </View>
      </Surface>

      <Text style={{ color: colors.text, fontSize: 18, fontWeight: "700", marginTop: 26, marginBottom: 12 }}>This month</Text>
      {loading ? <ActivityIndicator color={colors.accent} /> : error ? (
        <Text style={{ color: colors.danger }}>{error}</Text>
      ) : monthEvents.length ? (
        <Surface>
          {monthEvents.map((event) => (
            <View key={event.id} style={{ paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                <Text style={{ color: colors.text, fontWeight: "600", flex: 1 }}>{event.title}</Text>
                {!!event.data.deadline && <Text style={{ color: colors.accent, fontSize: 10, fontWeight: "700" }}>{event.data.deadlineType === "shopping" ? "SHOPPING DEADLINE" : "DEADLINE"}</Text>}
              </View>
              <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{event.data.allDay ? "All day · " : ""}{new Date(event.data.starts as string).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}{event.data.allDay ? "" : " · " + new Date(event.data.starts as string).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Text>
            </View>
          ))}
        </Surface>
      ) : (
        <Text style={{ color: colors.muted, lineHeight: 21 }}>No events this month. Add an event in AI Chat and it will appear here.</Text>
      )}

      {upcomingDeadlines.length > 0 && (
        <>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: "700", marginTop: 26, marginBottom: 12 }}>Upcoming deadlines</Text>
          <Surface>
            {upcomingDeadlines.map((event) => (
              <View key={event.id} style={{ paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <Text style={{ color: colors.text, fontWeight: "600" }}>{event.title}</Text>
                <Text style={{ color: colors.accent, fontSize: 10, fontWeight: "700", marginTop: 4 }}>{event.data.deadlineType === "shopping" ? "SHOPPING DEADLINE" : "DEADLINE"} · {new Date(event.data.starts as string).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}</Text>
              </View>
            ))}
          </Surface>
        </>
      )}
    </Screen>
  );
}
