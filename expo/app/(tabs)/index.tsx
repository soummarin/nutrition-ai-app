import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { SymbolView } from "expo-symbols";
import { FlatList, Pressable, View } from "react-native";

import { ProgressRing } from "@/components/native";
import { TabActionFab } from "@/components/tab-action";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { deleteLoggedMeal, type Meal, shiftDay, useDay } from "@/lib/day";
import { clearExamples, totals } from "@/lib/day-store";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useTabScreenPadding } from "@/lib/tab-screen";
import { tabAction } from "@/lib/tabs";
import { space, useThemeColors } from "@/lib/theme";

const figures = { fontVariant: ["tabular-nums" as const] };

function timeOf(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** One line of the label: name left, amount right, the share of the day's target drawn beneath. */
function LabelLine({ name, value, target }: { name: string; value: number; target: number }) {
  const share = Math.min(1, target > 0 ? value / target : 0);
  return (
    <View
      className="gap-inline"
      accessible
      accessibilityLabel={`${name}: ${value} of ${target} grams`}
    >
      <View className="flex-row items-baseline justify-between">
        <Text className="text-[15px] font-bold text-foreground">{name}</Text>
        <Text className="text-[15px] text-muted-foreground" style={figures}>
          <Text className="text-[15px] font-bold text-foreground" style={figures}>
            {value}
          </Text>
          {` / ${target} g`}
        </Text>
      </View>
      <View className="h-[6px] overflow-hidden rounded-full bg-secondary">
        <View className="h-[6px] rounded-full bg-primary" style={{ width: `${share * 100}%` }} />
      </View>
    </View>
  );
}

/** One meal; a tap opens its delete action. The example meals are cleared together instead. */
function MealRow({
  meal,
  signedIn,
  selected,
  onSelect,
}: {
  meal: Meal;
  signedIn: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const colors = useThemeColors();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const remove = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await deleteLoggedMeal(meal.id, signedIn);
      tick();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${meal.name}, ${meal.kcal} calories, at ${timeOf(meal.at)}`}
        accessibilityHint={meal.example ? undefined : "Shows the delete button"}
        accessibilityState={{ expanded: selected }}
        disabled={meal.example}
        className="min-h-[64px] flex-row items-center gap-item py-stack active:opacity-60"
        onPress={onSelect}
      >
        <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-secondary">
          <SymbolView {...symbolProps("fork.knife")} size={18} tintColor={colors.primary} />
        </View>
        <View className="flex-1 gap-[2px]">
          <Text className="text-[17px] font-semibold text-foreground">{meal.name}</Text>
          <Text className="text-[13px] text-muted-foreground" style={figures}>
            {timeOf(meal.at)}
          </Text>
        </View>
        <Text className="text-[17px] font-bold text-foreground" style={figures}>
          {meal.kcal}
          <Text className="text-[13px] font-normal text-muted-foreground"> kcal</Text>
        </Text>
      </Pressable>
      {selected && !meal.example ? (
        <View className="ml-[52px] gap-stack pb-item">
          {failed ? (
            <Text className="text-[15px] text-destructive">The meal couldn't be deleted. Check your connection.</Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            className="min-h-[44px] justify-center self-start active:opacity-60"
            onPress={() => void remove()}
          >
            <Text className="text-[17px] text-destructive">{busy ? "Deleting…" : "Delete meal"}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

/** The shown day's name with a step back and forward; only an account keeps earlier days. */
function DayTitle({ day, isToday, show }: { day: number; isToday: boolean; show?: (day: number) => void }) {
  const colors = useThemeColors();
  const yesterday = !isToday && shiftDay(day, 1) === new Date().setHours(0, 0, 0, 0);
  const title = isToday
    ? "Today"
    : yesterday
      ? "Yesterday"
      : new Date(day).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
  const step = (label: string, icon: "chevron.left" | "chevron.right", days: number, disabled = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      className={`h-[44px] w-[44px] items-center justify-center rounded-full bg-secondary active:opacity-60 ${disabled ? "opacity-40" : ""}`}
      onPress={() => {
        tick();
        show?.(shiftDay(day, days));
      }}
    >
      <SymbolView {...symbolProps(icon)} size={18} tintColor={colors.primary} />
    </Pressable>
  );
  return (
    <View className="flex-row items-center gap-stack">
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        className="flex-1 text-[34px] font-bold leading-[41px] text-foreground"
      >
        {title}
      </Text>
      {show ? step("Previous day", "chevron.left", -1) : null}
      {show ? step("Next day", "chevron.right", 1, isToday) : null}
    </View>
  );
}

function Skeleton() {
  return (
    <View className="gap-item py-stack" accessibilityLabel="Loading your meals">
      {[0, 1, 2].map((i) => (
        <View key={i} className="flex-row items-center gap-item">
          <View className="h-[40px] w-[40px] rounded-full bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[14px] w-3/5 rounded-full bg-muted" />
            <View className="h-[10px] w-1/4 rounded-full bg-muted" />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function Today() {
  const router = useRouter();
  const padding = useTabScreenPadding();
  const day = useDay();
  const { retry, signedIn } = day;
  const TARGETS = day.targets;
  const [selected, setSelected] = useState<string | null>(null);
  const meals = [...day.meals].sort((a, b) => b.at.localeCompare(a.at));
  const eaten = totals(day.meals);
  const left = TARGETS.kcal - eaten.kcal;
  const hasExamples = day.meals.some((m) => m.example);

  // Meals logged on the website show up when the person comes back to this tab.
  useFocusEffect(
    useCallback(() => {
      if (signedIn) retry();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [signedIn]),
  );

  const header = (
    <View className="gap-group pb-item">
      <DayTitle day={day.day} isToday={day.isToday} show={signedIn ? day.show : undefined} />
      <View className="flex-row items-center gap-margin">
        <ProgressRing
          progress={eaten.kcal / TARGETS.kcal}
          size={148}
          label={String(Math.abs(left))}
          caption={left >= 0 ? "kcal left" : "kcal over"}
          next={day.isToday ? "Add your first meal" : "Nothing logged"}
          accessibilityLabel={`${eaten.kcal} of ${TARGETS.kcal} calories eaten`}
        />
        <View className="flex-1 gap-item">
          <LabelLine name="Protein" value={eaten.protein} target={TARGETS.protein} />
          <LabelLine name="Carbs" value={eaten.carbs} target={TARGETS.carbs} />
          <LabelLine name="Fat" value={eaten.fat} target={TARGETS.fat} />
        </View>
      </View>

      {signedIn && day.loaded && !day.failed && day.starterTargets ? (
        <View className="items-start gap-stack">
          <Text className="text-[15px] text-muted-foreground">These are starter targets, not yours yet.</Text>
          <Button variant="tinted" onPress={() => router.push("/goals")}>
            Set your goals
          </Button>
        </View>
      ) : null}

      <View className="flex-row items-center justify-between">
        <Text className="text-[22px] font-bold text-foreground">Meals</Text>
        {hasExamples ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear the example meals"
            className="min-h-[44px] flex-row items-center gap-stack active:opacity-60"
            onPress={() => {
              tick();
              clearExamples();
            }}
          >
            <Text className="text-[13px] text-muted-foreground">Example day</Text>
            <Text className="text-[15px] font-semibold text-primary">Clear</Text>
          </Pressable>
        ) : undefined}
      </View>
    </View>
  );

  const empty = !day.loaded ? (
    <Skeleton />
  ) : day.failed ? (
    <View className="items-start gap-item py-inset">
      <Text className="text-[15px] text-muted-foreground">Your meals couldn't be loaded. Check your connection.</Text>
      <Button variant="tinted" onPress={retry}>
        Retry
      </Button>
    </View>
  ) : (
    <View className="items-start gap-item py-inset">
      <Text className="text-[15px] text-muted-foreground">
        {day.isToday ? "Nothing logged yet today. Your meals will line up here." : "Nothing was logged on this day."}
      </Text>
      {day.isToday ? (
        <Button variant="tinted" onPress={() => router.push("/add")}>
          Add a meal
        </Button>
      ) : null}
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={day.loaded && !day.failed ? meals : []}
        keyExtractor={(m) => m.id}
        extraData={selected}
        renderItem={({ item }) => (
          <MealRow
            meal={item}
            signedIn={signedIn}
            selected={selected === item.id}
            onSelect={() => setSelected(selected === item.id ? null : item.id)}
          />
        )}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, ...padding }}
      />
      <TabActionFab action={tabAction} />
    </View>
  );
}

function Separator() {
  // Starts at the text edge: 40 pt mark + 12 pt gap.
  return <View className="ml-[52px] h-hairline bg-border" />;
}
