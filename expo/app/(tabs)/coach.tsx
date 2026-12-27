import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { FlatList, type FlatList as FlatListType, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ApiError, askCoach } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Message = { id: string; role: "user" | "assistant"; content: string };

const STARTERS = ["What should I eat for dinner tonight?", "Am I getting enough protein?", "Ideas for a high-fibre breakfast"];

function Bubble({ message }: { message: Message }) {
  const mine = message.role === "user";
  return (
    <View className={mine ? "items-end" : "items-start"}>
      <View className={`max-w-[86%] rounded-card px-4 py-3 ${mine ? "bg-primary" : "bg-secondary"}`}>
        <Text className={`text-[17px] leading-[22px] ${mine ? "text-primary-foreground" : "text-foreground"}`}>
          {message.content}
        </Text>
      </View>
    </View>
  );
}

export default function Coach() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const colors = useThemeColors();
  const { session, loading } = useSession();
  const list = useRef<FlatListType<Message>>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const ask = async (history: Message[]) => {
    setWaiting(true);
    setProblem(null);
    try {
      const { reply } = await askCoach({
        messages: history.slice(-30).map(({ role, content }) => ({ role, content })),
      });
      // The coach writes light Markdown; the bubbles show plain text.
      const plain = reply.replace(/\*\*(.+?)\*\*/g, "$1").replace(/(^|\s)\*(\S.*?)\*(?=\s|$)/g, "$1$2").replace(/^#+\s*/gm, "");
      setMessages([...history, { id: `${Date.now()}-a`, role: "assistant", content: plain }]);
    } catch (error) {
      setProblem(
        error instanceof ApiError && error.status === 429
          ? "You've reached today's limit of coach questions. It resets tomorrow."
          : "The coach couldn't answer. Check your connection.",
      );
    } finally {
      setWaiting(false);
    }
  };

  const send = (text: string) => {
    const content = text.trim();
    if (!content || waiting) return;
    const history: Message[] = [...messages, { id: `${Date.now()}-u`, role: "user", content: content.slice(0, 4000) }];
    setMessages(history);
    setDraft("");
    void ask(history);
  };

  const top = (Platform.OS === "ios" ? 0 : insets.top) + space.inset;
  const title = (
    <Text accessibilityRole="header" className="pb-item text-[34px] font-bold leading-[41px] text-foreground">
      Coach
    </Text>
  );

  if (!session) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: top + (Platform.OS === "ios" ? insets.top : 0) }}>
        <View style={{ ...readable, paddingHorizontal: space.margin, gap: space.item }}>
          {title}
          {loading ? (
            <View className="h-[16px] w-3/5 rounded-full bg-muted" accessibilityLabel="Loading" />
          ) : (
            <>
              <Text className="text-[17px] leading-[22px] text-muted-foreground">
                The coach answers from your goals and the meals you've logged, so it needs your account.
              </Text>
              <Button onPress={() => router.push("/sign-in")}>Sign in</Button>
            </>
          )}
        </View>
      </View>
    );
  }

  const footer = waiting ? (
    <View className="items-start pt-item" accessibilityLabel="The coach is writing">
      <View className="h-[44px] w-[96px] rounded-card bg-muted" />
    </View>
  ) : problem ? (
    <View className="items-start gap-stack pt-item">
      <Text className="text-[15px] text-muted-foreground">{problem}</Text>
      <Button variant="tinted" onPress={() => void ask(messages)}>
        Retry
      </Button>
    </View>
  ) : undefined;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="bg-background"
    >
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <Bubble message={item} />}
        ItemSeparatorComponent={Gap}
        ListHeaderComponent={title}
        ListFooterComponent={footer}
        ListEmptyComponent={
          <View className="gap-item">
            <Text className="text-[17px] leading-[22px] text-muted-foreground">
              Ask about your meals, your targets or what to eat next.
            </Text>
            {STARTERS.map((starter) => (
              <Pressable
                key={starter}
                accessibilityRole="button"
                className="min-h-[44px] justify-center rounded-control bg-secondary px-4 py-3 active:opacity-70"
                onPress={() => send(starter)}
              >
                <Text className="text-[17px] text-foreground">{starter}</Text>
              </Pressable>
            ))}
          </View>
        }
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: top, paddingBottom: space.inset }}
      />
      <View style={{ paddingHorizontal: space.margin, paddingTop: space.stack, paddingBottom: clearance + space.stack }}>
        <View className="flex-row items-end gap-stack" style={readable}>
          <Input
            className="flex-1"
            value={draft}
            onChangeText={setDraft}
            placeholder="Ask the coach"
            multiline
            maxLength={4000}
            accessibilityLabel="Message to the coach"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            disabled={!draft.trim() || waiting}
            className={`h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80 ${
              !draft.trim() || waiting ? "opacity-40" : ""
            }`}
            onPress={() => send(draft)}
          >
            <SymbolView {...symbolProps("arrow.up")} size={20} tintColor={colors.primaryForeground} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Gap() {
  return <View className="h-[12px]" />;
}
