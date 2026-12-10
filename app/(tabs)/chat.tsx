import React, { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/src/components/Screen";
import { useAuth } from "@/src/auth/AuthProvider";
import { listLocalMessages, saveLocalMessage, LocalMessage } from "@/src/lib/localStore";
import { organiseMessage } from "@/src/lib/planAI";
import { usePlanTheme } from "@/src/theme/ThemeProvider";

const CONSENT_KEY_PREFIX = "plan.aiConsent.v1.";

export default function ChatScreen() {
  const { colors } = usePlanTheme();
  const { session } = useAuth();
  const [message, setMessage] = useState("");
  const [items, setItems] = useState<LocalMessage[]>([]);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiConsent, setAiConsent] = useState(false);
  const [consentReady, setConsentReady] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const ownerId = session?.user.id;
  const consentKey = ownerId ? CONSENT_KEY_PREFIX + ownerId : null;

  useEffect(() => {
    if (!ownerId) return;
    let active = true;
    setReady(false);
    setConsentReady(false);
    setItems([]);
    setAiConsent(false);
    Promise.all([
      listLocalMessages(ownerId),
      consentKey ? AsyncStorage.getItem(consentKey) : Promise.resolve(null),
    ])
      .then(([messages, consent]) => {
        if (!active) return;
        setItems(messages);
        setAiConsent(consent === "accepted");
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) {
          setReady(true);
          setConsentReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, [ownerId, consentKey]);

  const enableAI = async () => {
    if (!consentKey) return;
    await AsyncStorage.setItem(consentKey, "accepted");
    setAiConsent(true);
  };

  const send = async () => {
    const value = message.trim();
    if (!value || saving || !ownerId || !aiConsent) return;
    setSaving(true);
    setMessage("");

    try {
      const userMessage = await saveLocalMessage(value, "user", ownerId);
      setItems((previous) => [...previous, userMessage]);

      try {
        const result = await organiseMessage(value);
        let replyText = result.text;
        if (result.proposals?.length) {
          const proposed = result.proposals
            .map((proposal) => "• " + proposal.title)
            .join("\n");
          replyText = "I prepared changes for your review:\n" + proposed + "\n\nNothing has been changed yet.";
        }
        const assistantMessage = await saveLocalMessage(replyText, "assistant", ownerId);
        setItems((previous) => [...previous, assistantMessage]);
      } catch (error) {
        const reason = error instanceof Error ? error.message : "Please try again.";
        const assistantMessage = await saveLocalMessage(
          "I couldn't organise that message. It is still saved on this device. " + reason,
          "assistant",
          ownerId,
        );
        setItems((previous) => [...previous, assistantMessage]);
      }
    } catch {
      setMessage(value);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen scrollable={false} contentStyle={{ flex: 1 }}>
      <Text style={{ color: colors.text, fontSize: 30, fontWeight: "700", letterSpacing: -0.8 }}>AI Chat</Text>
      <Text style={{ color: colors.muted, marginTop: 6, lineHeight: 21 }}>
        Capture anything. Plan will work out where it belongs.
      </Text>

      {consentReady && !aiConsent && (
        <View style={{ backgroundColor: colors.accentSoft, borderRadius: 16, padding: 14, marginTop: 18 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="shield-checkmark-outline" size={18} color={colors.accent} />
            <Text style={{ color: colors.text, fontWeight: "700", flex: 1 }}>Enable AI organisation</Text>
          </View>
          <Text style={{ color: colors.text, fontSize: 12, lineHeight: 18, marginTop: 8 }}>
            Messages you send will be processed by AI through Plan's secure server. Do not enter passwords or authentication codes. Saved health, finance, journal and document records are excluded from AI memory search.
          </Text>
          <Pressable onPress={enableAI} style={{ backgroundColor: colors.accent, borderRadius: 11, paddingVertical: 11, alignItems: "center", marginTop: 12 }}>
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Enable AI organisation</Text>
          </Pressable>
        </View>
      )}

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1, marginTop: 18 }}
        contentContainerStyle={{ gap: 12, paddingBottom: 16 }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {!ready ? (
          <ActivityIndicator color={colors.accent} />
        ) : items.length === 0 ? (
          <Text style={{ color: colors.muted, textAlign: "center", marginTop: 70, lineHeight: 22 }}>
            What would you like Plan to remember?
          </Text>
        ) : (
          items.map((item) => {
            const isUser = item.role === "user";
            return (
              <View
                key={item.id}
                style={{
                  alignSelf: isUser ? "flex-end" : "flex-start",
                  maxWidth: "90%",
                  padding: 14,
                  borderRadius: 17,
                  borderBottomRightRadius: isUser ? 5 : 17,
                  borderBottomLeftRadius: isUser ? 17 : 5,
                  backgroundColor: isUser ? colors.accentSoft : colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ color: colors.text, lineHeight: 21 }}>{item.content}</Text>
                <Text style={{ color: colors.muted, fontSize: 10, marginTop: 8 }}>
                  {isUser ? "You" : "Plan"} · {new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </Text>
              </View>
            );
          })
        )}
        {saving && <View style={{ alignSelf: "flex-start", padding: 12 }}><ActivityIndicator color={colors.accent} /></View>}
      </ScrollView>

      <View style={{ flexDirection: "row", alignItems: "flex-end", borderWidth: 1, borderRadius: 22, padding: 8, marginTop: 10, backgroundColor: colors.surface, borderColor: colors.border }}>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder={aiConsent ? "Tell Plan anything…" : "Enable AI organisation to start…"}
          placeholderTextColor={colors.muted}
          multiline
          editable={aiConsent && !saving}
          style={{ flex: 1, minHeight: 42, maxHeight: 120, paddingHorizontal: 10, paddingTop: 10, color: colors.text }}
        />
        <Pressable
          onPress={send}
          disabled={saving || !message.trim() || !aiConsent}
          accessibilityLabel="Send message to Plan"
          style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent, opacity: saving || !message.trim() || !aiConsent ? 0.45 : 1 }}
        >
          {saving ? <ActivityIndicator color="#FFFFFF" /> : <Ionicons name="arrow-up" size={20} color="#FFFFFF" />}
        </Pressable>
      </View>
      <Text style={{ color: colors.muted, fontSize: 10, textAlign: "center", marginTop: 8 }}>
        Chat history is stored on this device. Organised items are saved to your private Plan account.
      </Text>
    </Screen>
  );
}
