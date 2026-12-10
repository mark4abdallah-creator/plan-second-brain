import React, { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/src/components/Screen";
import { useAuth } from "@/src/auth/AuthProvider";
import {
  listLocalMessages,
  saveLocalMessage,
  updateLocalMessageMetadata,
  LocalMessage,
} from "@/src/lib/localStore";
import {
  approveOrganiseAction,
  organiseMessage,
  OrganiseAction,
} from "@/src/lib/planAI";
import { usePlanTheme } from "@/src/theme/ThemeProvider";

const CONSENT_KEY_PREFIX = "plan.aiConsent.v1.";

type ProposalMetadata = {
  source: string;
  proposals: OrganiseAction[];
};

function readProposalMetadata(value: string | null): ProposalMetadata | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as ProposalMetadata;
    return parsed && typeof parsed.source === "string" && Array.isArray(parsed.proposals)
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export default function ChatScreen() {
  const { colors } = usePlanTheme();
  const { session } = useAuth();
  const [message, setMessage] = useState("");
  const [items, setItems] = useState<LocalMessage[]>([]);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [approving, setApproving] = useState<string | null>(null);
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
        const metadata: ProposalMetadata = {
          source: result.source,
          proposals: result.proposals || [],
        };
        if (metadata.proposals.length) {
          replyText = "I prepared changes for your review. Nothing has been changed yet.";
        }
        const assistantMessage = await saveLocalMessage(
          replyText,
          "assistant",
          ownerId,
          metadata.proposals.length ? metadata : null,
        );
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
      Alert.alert("Not saved", "Plan could not save this message on your device. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const approve = async (messageId: number, metadata: ProposalMetadata, action: OrganiseAction) => {
    if (approving || !ownerId) return;
    setApproving(action.id);
    try {
      const result = await approveOrganiseAction(metadata.source, action.id);
      const nextMetadata: ProposalMetadata = {
        source: metadata.source,
        proposals: result.proposals || [],
      };
      await updateLocalMessageMetadata(messageId, nextMetadata.proposals.length ? nextMetadata : null);
      setItems((previous) =>
        previous.map((item) =>
          item.id === messageId
            ? { ...item, metadata: nextMetadata.proposals.length ? JSON.stringify(nextMetadata) : null }
            : item,
        ),
      );
      const confirmation = await saveLocalMessage(
        result.text === "Already saved" ? "This change was already saved." : "Saved: " + action.title,
        "assistant",
        ownerId,
      );
      setItems((previous) => [...previous, confirmation]);
    } catch (error) {
      Alert.alert(
        "Could not approve change",
        error instanceof Error ? error.message : "Refresh the item and review the proposal again.",
      );
    } finally {
      setApproving(null);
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
            const proposalData = readProposalMetadata(item.metadata);
            return (
              <View
                key={item.id}
                style={{
                  alignSelf: isUser ? "flex-end" : "flex-start",
                  maxWidth: "94%",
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
                {proposalData?.proposals.map((proposal) => (
                  <View key={proposal.id} style={{ marginTop: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt }}>
                    <Text style={{ color: colors.text, fontWeight: "700" }}>{proposal.title}</Text>
                    <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>
                      {proposal.type} · {proposal.category} · {Math.round(proposal.confidence * 100)}% confidence
                    </Text>
                    <Pressable
                      onPress={() => approve(item.id, proposalData, proposal)}
                      disabled={approving !== null}
                      style={{ backgroundColor: colors.accent, borderRadius: 10, paddingVertical: 10, alignItems: "center", marginTop: 10, opacity: approving && approving !== proposal.id ? 0.5 : 1 }}
                    >
                      {approving === proposal.id ? <ActivityIndicator color="#FFFFFF" /> : (
                        <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Approve and save</Text>
                      )}
                    </Pressable>
                  </View>
                ))}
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
          editable={aiConsent && !saving && !approving}
          style={{ flex: 1, minHeight: 42, maxHeight: 120, paddingHorizontal: 10, paddingTop: 10, color: colors.text }}
        />
        <Pressable
          onPress={send}
          disabled={saving || !!approving || !message.trim() || !aiConsent}
          accessibilityLabel="Send message to Plan"
          style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent, opacity: saving || !!approving || !message.trim() || !aiConsent ? 0.45 : 1 }}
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
