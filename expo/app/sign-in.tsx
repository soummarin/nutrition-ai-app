import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { signIn, signUp } from "@/lib/supabase-auth";
import { leave } from "@/lib/leave";
import { space } from "@/lib/theme";
import { supabase } from "@/integrations/supabase/client";

export default function SignIn() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  const submit = async () => {
    const address = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(address)) return setProblem("Enter your email address.");
    if (password.length < 8 && mode === "up") return setProblem("Choose a password of at least 8 characters.");
    if (!password) return setProblem("Enter your password.");
    setBusy(true);
    setProblem(null);
    try {
      if (mode === "in") {
        await signIn(address, password);
      } else {
        await signUp(address, password);
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          setConfirm(true);
          return;
        }
      }
      success();
      leave(router);
    } catch {
      setProblem(
        mode === "in"
          ? "That email and password don't match an account. Check them and try again."
          : "The account couldn't be created. That email may already have one.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.inset }}
      >
        {confirm ? (
          <View className="gap-item">
            <Text accessibilityRole="header" className="text-[22px] font-bold text-foreground">
              Check your email
            </Text>
            <Text className="text-[17px] leading-[22px] text-muted-foreground">
              We sent a confirmation link to {email.trim()}. Open it, then sign in here.
            </Text>
            <Button
              onPress={() => {
                setConfirm(false);
                setMode("in");
              }}
            >
              Sign in
            </Button>
          </View>
        ) : (
          <>
            <Text className="text-[17px] leading-[22px] text-muted-foreground">
              {mode === "in"
                ? "Use your NutriMind account to keep the same meals and goals here and on the website."
                : "One account keeps your meals and goals on this phone and on the website."}
            </Text>
            <Input
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                setProblem(null);
              }}
              placeholder="Email"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              accessibilityLabel="Email"
            />
            <Input
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                setProblem(null);
              }}
              placeholder="Password"
              secureTextEntry
              textContentType={mode === "in" ? "password" : "newPassword"}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              accessibilityLabel="Password"
              onSubmitEditing={submit}
            />
            {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
            <Button disabled={busy} className={busy ? "opacity-60" : undefined} onPress={submit}>
              {busy ? "One moment…" : mode === "in" ? "Sign in" : "Create account"}
            </Button>
            <Pressable
              accessibilityRole="button"
              className="min-h-[44px] items-center justify-center active:opacity-60"
              onPress={() => {
                setMode(mode === "in" ? "up" : "in");
                setProblem(null);
              }}
            >
              <Text className="text-[17px] text-primary">
                {mode === "in" ? "Create an account" : "I already have an account"}
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
