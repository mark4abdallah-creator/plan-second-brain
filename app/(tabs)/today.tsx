import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/src/components/Screen";
import { SectionTitle } from "@/src/components/SectionTitle";
import { Surface } from "@/src/components/Surface";
import { usePlanTheme } from "@/src/theme/ThemeProvider";
import { listPlanItems, localDayKey, PlanItem, setPlanItemStatus } from "@/src/lib/items";
import { getHabitSummary, recordHabitProgress } from "@/src/lib/habits";

const dateLabel = (value: string) => new Date(value).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const eventLabel = (item: PlanItem) => item.data.allDay ? new Date(item.data.starts!).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) + " · All day" : dateLabel(item.data.starts!);
const dueDate = (item: PlanItem) => item.data.deadlineDate || (item.data.deadline && item.data.starts ? localDayKey(new Date(item.data.starts), typeof item.data.zone === "string" ? item.data.zone : undefined) : undefined);

function Row({ title, detail, colors, onPress, trailing }: { title: string; detail?: string; colors: ReturnType<typeof usePlanTheme>["colors"]; onPress?: () => void; trailing?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 13, fontWeight: "600" }}>{title}</Text>
        {!!detail && <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{detail}</Text>}
      </View>
      {trailing}
      {onPress ? <Ionicons name="chevron-forward" size={16} color={colors.muted} /> : null}
    </Pressable>
  );
}

export default function TodayScreen() {
  const { colors } = usePlanTheme();
  const [items, setItems] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const now = new Date();
  const todayKey = localDayKey(now);
  const date = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(now);
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    listPlanItems(undefined, ["active", "done"])
      .then((result) => { if (active) { setItems(result); setError(""); } })
      .catch(() => { if (active) setError("Your saved information could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));

  const active = useMemo(() => items.filter((item) => item.status === "active"), [items]);
  const dailyTasks = items.filter((item) => ["task", "reminder"].includes(item.category) && (item.data.starts || item.data.deadlineDate) && (item.data.deadlineDate ? item.data.deadlineDate <= todayKey : new Date(item.data.starts!).getTime() <= new Date().setHours(23, 59, 59, 999)));
  const tasks = dailyTasks.filter((item) => item.status === "active");
  const dailyHabits = active.filter((item) => item.category === "habit" && item.data.habit?.frequency === "daily");
  const weeklyHabits = active.filter((item) => item.category === "habit" && item.data.habit?.frequency !== "daily" && !!item.data.habit);
  const dailyDone = dailyHabits.filter((item) => getHabitSummary(item)?.complete).length + dailyTasks.filter((item) => item.status === "done").length;
  const dailyTotal = dailyHabits.length + dailyTasks.length;
  const upcomingEvents = active.filter((item) => item.category === "event" && item.data.starts && !item.data.deadline && Date.parse(item.data.starts) >= new Date().setHours(0, 0, 0, 0) && Date.parse(item.data.starts) <= Date.now() + 7 * 86400000).sort((a, b) => Date.parse(a.data.starts!) - Date.parse(b.data.starts!)).slice(0, 5);
  const shopping = items.filter((item) => item.category === "shopping");
  const shoppingGroups = Object.values(shopping.reduce<Record<string, { name: string; active: number; done: number }>>((acc, item) => {
    const name = item.data.list || "Shopping";
    acc[name] ||= { name, active: 0, done: 0 };
    if (item.status === "done") acc[name].done += 1;
    else if (item.status === "active") acc[name].active += 1;
    return acc;
  }, {})).filter((group) => group.active + group.done > 0).sort((a, b) => a.name.localeCompare(b.name));
  const shoppingDeadlines = active.filter((item) => item.category === "shopping" && item.data.deadlineDate).sort((a, b) => String(a.data.deadlineDate).localeCompare(String(b.data.deadlineDate))).slice(0, 3);
  const otherDeadlines = active.filter((item) => item.category !== "shopping" && (item.data.deadlineDate || (item.data.deadline && item.data.starts))).sort((a, b) => String(dueDate(a)).localeCompare(String(dueDate(b)))).slice(0, 5);
  const deadlineLabel = (item: PlanItem) => {
    const day = dueDate(item);
    if (!day) return "Deadline";
    if (day < todayKey) return "Overdue · " + day;
    const days = Math.round((Date.parse(day + "T00:00:00Z") - Date.parse(todayKey + "T00:00:00Z")) / 86400000);
    return days === 0 ? "Due today" : days <= 7 ? "Due in " + days + " days" : "Due " + day;
  };

  const completeTask = async (item: PlanItem) => {
    if (busy) return;
    setBusy(item.id);
    try {
      await setPlanItemStatus(item.id, "done");
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, status: "done" } : entry));
    } catch (e) {
      Alert.alert("Could not complete item", e instanceof Error ? e.message : "Try again.");
    } finally { setBusy(null); }
  };
  const logHabit = async (item: PlanItem) => {
    if (busy) return;
    setBusy(item.id);
    try {
      const updated = await recordHabitProgress(item);
      setItems((current) => current.map((entry) => entry.id === item.id ? updated : entry));
    } catch (e) {
      Alert.alert("Could not update habit", e instanceof Error ? e.message : "Try again.");
    } finally { setBusy(null); }
  };

  const overviewParts = [
    upcomingEvents.length ? upcomingEvents.length + " upcoming event" + (upcomingEvents.length === 1 ? "" : "s") : "",
    shoppingDeadlines.length ? shoppingDeadlines.length + " shopping deadline" + (shoppingDeadlines.length === 1 ? "" : "s") : "",
    weeklyHabits.some((item) => (getHabitSummary(item)?.remaining || 0) > 0) ? "weekly habits still in progress" : "",
  ].filter(Boolean);

  return (
    <Screen>
      <Text style={{ color: colors.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1.2 }}>{date.toUpperCase()}</Text>
      <Text style={{ color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: "700", letterSpacing: -0.8, marginTop: 10 }}>{greeting}.</Text>
      <Text style={{ color: colors.muted, fontSize: 14, marginTop: 5 }}>Here is what matters now.</Text>
      {loading ? <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} /> : error ? <Text style={{ color: colors.danger, marginTop: 18 }}>{error}</Text> : (
        <>
          {dailyTotal > 0 && <>
            <SectionTitle title="Today's progress" trailing={dailyDone + " of " + dailyTotal + " completed"} />
            <Surface>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surfaceAlt, overflow: "hidden" }}>
                <View style={{ width: (Math.round(dailyDone / dailyTotal * 100) + "%") as `${number}%`, height: 8, backgroundColor: colors.accent }} />
              </View>
              <Text style={{ color: colors.muted, fontSize: 11, marginTop: 9 }}>Counts only today's due tasks and daily habit targets.</Text>
            </Surface>
          </>}

          {tasks.length > 0 && <>
            <SectionTitle title="Tasks & reminders" trailing={String(tasks.length)} />
            <Surface>
              {tasks.slice(0, 5).map((item) => <Row key={item.id} title={item.title} detail={item.data.deadlineDate ? deadlineLabel(item) : item.data.starts ? dateLabel(item.data.starts) : "Due today"} colors={colors} onPress={() => router.push({ pathname: "/category/[category]", params: { category: item.category } })} trailing={<Pressable onPress={() => completeTask(item)} disabled={busy === item.id} hitSlop={8}><Ionicons name={busy === item.id ? "time-outline" : "checkmark-circle-outline"} size={21} color={colors.accent} /></Pressable>} />)}
            </Surface>
          </>}

          {upcomingEvents.length > 0 && <>
            <SectionTitle title="Upcoming events" trailing="Next 7 days" />
            <Surface>{upcomingEvents.map((item) => <Row key={item.id} title={item.title} detail={eventLabel(item)} colors={colors} onPress={() => router.push({ pathname: "/category/[category]", params: { category: "event" } })} />)}</Surface>
          </>}

          {shoppingGroups.length > 0 && <>
            <SectionTitle title="Shopping progress" trailing="Active lists" />
            <Surface>
              {shoppingGroups.slice(0, 5).map((group) => <Row key={group.name} title={group.name} detail={group.done + " of " + (group.done + group.active) + " purchased"} colors={colors} onPress={() => router.push({ pathname: "/category/[category]", params: { category: "shopping" } })} />)}
            </Surface>
          </>}

          {shoppingDeadlines.length > 0 && <>
            <SectionTitle title="Shopping deadlines" />
            <Surface>{shoppingDeadlines.map((item) => <Row key={item.id} title={item.title} detail={deadlineLabel(item)} colors={colors} onPress={() => router.push({ pathname: "/category/[category]", params: { category: "shopping" } })} trailing={<Ionicons name="time-outline" size={18} color={item.data.deadlineDate! < todayKey ? colors.danger : colors.accent} />} />)}</Surface>
          </>}

          {otherDeadlines.length > 0 && <>
            <SectionTitle title="Other deadlines" />
            <Surface>{otherDeadlines.map((item) => <Row key={item.id} title={item.title} detail={deadlineLabel(item)} colors={colors} onPress={() => router.push({ pathname: "/category/[category]", params: { category: item.category } })} />)}</Surface>
          </>}

          {(dailyHabits.length > 0 || weeklyHabits.length > 0) && <>
            <SectionTitle title="Habits" trailing="View all" />
            <Surface>
              {dailyHabits.map((item) => {
                const summary = getHabitSummary(item);
                return <Row key={item.id} title={item.title} detail={summary ? summary.current + " / " + summary.target + " " + (item.data.habit?.unit || "") + " today" : "Daily"} colors={colors} trailing={<Pressable onPress={() => item.data.habit && !["completion", "sessions"].includes(item.data.habit.measurement) ? router.push("/habits") : logHabit(item)} disabled={busy === item.id || !!summary?.complete} hitSlop={8}><Ionicons name={summary?.complete ? "checkmark-circle" : item.data.habit && !["completion", "sessions"].includes(item.data.habit.measurement) ? "create-outline" : "add-circle-outline"} size={22} color={colors.accent} /></Pressable>} />;
              })}
              {weeklyHabits.map((item) => {
                const summary = getHabitSummary(item);
                return <Row key={item.id} title={item.title} detail={summary ? summary.current + " of " + summary.target + " this week" : "Weekly"} colors={colors} trailing={<Pressable onPress={() => item.data.habit && !["completion", "sessions"].includes(item.data.habit.measurement) ? router.push("/habits") : logHabit(item)} disabled={busy === item.id || (!!item.data.habit?.strictLimit && !!summary?.complete)} hitSlop={8}><Ionicons name={item.data.habit && !["completion", "sessions"].includes(item.data.habit.measurement) ? "create-outline" : "add-circle-outline"} size={22} color={colors.accent} /></Pressable>} />;
              })}
              <Pressable onPress={() => router.push("/habits")} style={{ paddingTop: 13, alignItems: "center" }}><Text style={{ color: colors.accent, fontSize: 12, fontWeight: "700" }}>Open habit tracker</Text></Pressable>
            </Surface>
          </>}

          {overviewParts.length > 0 && <>
            <SectionTitle title="At a glance" />
            <Surface><Text style={{ color: colors.text, lineHeight: 21, fontSize: 13 }}>{overviewParts.join(" · ")}.</Text><Text style={{ color: colors.muted, fontSize: 10, marginTop: 6 }}>Based on your saved records. This is a data summary, not an AI-generated briefing.</Text></Surface>
          </>}

          {dailyTotal === 0 && upcomingEvents.length === 0 && shoppingGroups.length === 0 && shoppingDeadlines.length === 0 && otherDeadlines.length === 0 && dailyHabits.length === 0 && weeklyHabits.length === 0 && (
            <Surface style={{ marginTop: 24 }}><Text style={{ color: colors.text, fontWeight: "600" }}>Your overview is clear.</Text><Text style={{ color: colors.muted, lineHeight: 21, marginTop: 6 }}>Add tasks, events, shopping deadlines or habits in AI Chat and they will appear here when relevant.</Text></Surface>
          )}
        </>
      )}
    </Screen>
  );
}
