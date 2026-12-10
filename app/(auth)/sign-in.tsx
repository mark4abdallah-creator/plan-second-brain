import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { Screen } from "@/src/components/Screen";
import { useAuth } from "@/src/auth/AuthProvider";
import { usePlanTheme } from "@/src/theme/ThemeProvider";

export default function SignInScreen() {
  const { colors } = usePlanTheme();
  const { configured, signIn, signUp } = useAuth();
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    setNotice("");
    if (!email.trim() || !password) {
      setError("Enter your email address and password.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      if (creating) {
        const needsConfirmation = await signUp(email, password);
        if (needsConfirmation) {
          setNotice("Your account was created. Check your email to confirm your address, then sign in.");
        } else {
          router.replace("/(tabs)/today");
        }
      } else {
        await signIn(email, password);
        router.replace("/(tabs)/today");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Authentication failed. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scrollable={false} contentStyle={{ flex: 1, justifyContent: "center" }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}>
          <Text style={{ color: colors.accent, fontSize: 13, fontWeight: "700", letterSpacing: 2 }}>PLAN</Text>
          <Text style={{ color: colors.text, fontSize: 36, lineHeight: 42, fontWeight: "700", letterSpacing: -1.2, marginTop: 14 }}>
            Your life,{"\n"}in one place.
          </Text>
          <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 23, marginTop: 12, marginBottom: 30 }}>
            A calm second brain for everything you want to remember, organise and move forward.
          </Text>

          {!configured ? (
            <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border }}>
              <Text style={{ color: colors.text, fontWeight: "700" }}>Supabase configuration required</Text>
              <Text style={{ color: colors.muted, lineHeight: 21, marginTop: 8 }}>
                Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to your local .env file, then restart Expo.
              </Text>
            </View>
          ) : (
            <>
              <Text style={{ color: colors.text, fontWeight: "600", marginBottom: 8 }}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={colors.muted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="emailAddress"
                style={{ color: colors.text, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 14, marginBottom: 16 }}
              />
              <Text style={{ color: colors.text, fontWeight: "600", marginBottom: 8 }}>Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="At least 8 characters"
                placeholderTextColor={colors.muted}
                secureTextEntry
                textContentType={creating ? "newPassword" : "password"}
                autoCapitalize="none"
                style={{ color: colors.text, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 14 }}
              />

              {!!error && <Text accessibilityRole="alert" style={{ color: colors.danger, lineHeight: 20, marginTop: 12 }}>{error}</Text>}
              {!!notice && <Text style={{ color: colors.accent, lineHeight: 20, marginTop: 12 }}>{notice}</Text>}

              <Pressable
                onPress={submit}
                disabled={busy}
                style={{ backgroundColor: colors.accent, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingVertical: 15, marginTop: 22, opacity: busy ? 0.65 : 1 }}
              >
                {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 15 }}>{creating ? "Create account" : "Sign in"}</Text>}
              </Pressable>
              <Pressable onPress={() => { setCreating(!creating); setError(""); setNotice(""); }} style={{ alignItems: "center", paddingVertical: 18 }}>
                <Text style={{ color: colors.muted }}>
                  {creating ? "Already have an account? " : "New to Plan? "}
                  <Text style={{ color: colors.accent, fontWeight: "700" }}>{creating ? "Sign in" : "Create an account"}</Text>
                </Text>
              </Pressable>
              <Text style={{ color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 4 }}>
                Your account and saved information are private to you.
              </Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
