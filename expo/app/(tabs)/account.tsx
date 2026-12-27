import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { deleteAccount } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { signOut, useSession } from "@/lib/supabase-auth";
import { useTabScreenPadding } from "@/lib/tab-screen";
import { space } from "@/lib/theme";

export default function Account() {
  const router = useRouter();
  const padding = useTabScreenPadding();
  const { session, loading } = useSession();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const remove = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await deleteAccount();
      await signOut();
      setConfirming(false);
    } catch {
      setProblem("Your account couldn't be deleted. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, gap: space.group, ...padding }}
    >
      <Text accessibilityRole="header" className="text-[34px] font-bold leading-[41px] text-foreground">
        Account
      </Text>

      {loading ? (
        <View className="gap-stack" accessibilityLabel="Loading your account">
          <View className="h-[16px] w-3/5 rounded-full bg-muted" />
          <View className="h-[44px] rounded-control bg-muted" />
        </View>
      ) : session ? (
        <View className="gap-item">
          <View className="gap-inline">
            <Text className="text-[13px] text-muted-foreground">Signed in as</Text>
            <Text className="text-[17px] font-semibold text-foreground">{session.user.email ?? "Your account"}</Text>
          </View>
          <Text className="text-[15px] text-muted-foreground">
            Your meals and goals are the same here and on the NutriMind website.
          </Text>
          <Button onPress={() => router.push("/goals")}>Your goals</Button>
          <Button variant="tinted" onPress={() => void signOut()}>
            Sign out
          </Button>
        </View>
      ) : (
        <View className="gap-item">
          <Text className="text-[17px] leading-[22px] text-muted-foreground">
            Sign in to keep the same meals and goals here and on the NutriMind website, analyse meal photos and ask
            the coach. Meals you already logged on this phone move to your account.
          </Text>
          <Button onPress={() => router.push("/sign-in")}>Sign in or create an account</Button>
        </View>
      )}

      <Pressable
        accessibilityRole="link"
        className="min-h-[44px] justify-center active:opacity-60"
        onPress={() => router.push("/privacy")}
      >
        <Text className="text-[17px] text-primary">Privacy</Text>
      </Pressable>

      {session ? (
        confirming ? (
          <View className="gap-item">
            <Text className="text-[15px] text-foreground">
              This deletes your account with its meals, goals, recipes and photos, here and on the website. It cannot
              be undone.
            </Text>
            {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              className="min-h-[44px] items-center justify-center rounded-control bg-destructive px-4 active:opacity-80"
              onPress={remove}
            >
              <Text className="font-semibold text-destructive-foreground">
                {busy ? "Deleting…" : "Delete forever"}
              </Text>
            </Pressable>
            <Button variant="ghost" onPress={() => setConfirming(false)}>
              Cancel
            </Button>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            className="min-h-[44px] justify-center active:opacity-60"
            onPress={() => setConfirming(true)}
          >
            <Text className="text-[17px] text-destructive">Delete account</Text>
          </Pressable>
        )
      ) : null}
    </ScrollView>
  );
}
