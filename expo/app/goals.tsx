import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { type Goals, updateGoals, useDay } from "@/lib/day";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { leave } from "@/lib/leave";
import { space } from "@/lib/theme";

type Option<T extends string> = { value: T; label: string };

const SEXES: Option<Goals["sex"]>[] = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
];
const ACTIVITY: Option<Goals["activityLevel"]>[] = [
  { value: "sedentary", label: "Mostly sitting" },
  { value: "light", label: "Lightly active" },
  { value: "moderate", label: "Moderately active" },
  { value: "active", label: "Active" },
  { value: "very_active", label: "Very active" },
];
const GOALS: Option<Goals["goal"]>[] = [
  { value: "lose", label: "Lose weight" },
  { value: "maintain", label: "Stay the same" },
  { value: "gain", label: "Gain weight" },
  { value: "recomp", label: "Lose fat, keep muscle" },
];

function Choices<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <View className="gap-stack" accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text className="text-[13px] font-semibold text-muted-foreground">{label}</Text>
      <View className="flex-row flex-wrap gap-stack">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              className={`min-h-[44px] justify-center rounded-control px-4 active:opacity-70 ${selected ? "bg-primary" : "bg-secondary"}`}
              onPress={() => {
                tick();
                onChange(option.value);
              }}
            >
              <Text className={`text-[15px] ${selected ? "font-semibold text-primary-foreground" : "text-foreground"}`}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Measure({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <View className="flex-1 gap-stack">
      <Text className="text-[13px] font-semibold text-muted-foreground">{label}</Text>
      <Input value={value} onChangeText={onChange} keyboardType="decimal-pad" accessibilityLabel={label} />
    </View>
  );
}

export default function GoalsScreen() {
  const { signedIn, loaded, failed, goals, retry } = useDay();
  const router = useRouter();

  if (signedIn && loaded && !failed) return <GoalsForm saved={goals} />;
  return (
    <View className="flex-1 items-start gap-item bg-background" style={{ padding: space.margin }}>
      {!loaded ? (
        <View className="h-[44px] w-full rounded-control bg-muted" accessibilityLabel="Loading your goals" />
      ) : failed ? (
        <>
          <Text className="text-[17px] text-muted-foreground">Your goals couldn't be loaded. Check your connection.</Text>
          <Button variant="tinted" onPress={retry}>
            Retry
          </Button>
        </>
      ) : (
        <>
          <Text className="text-[17px] text-muted-foreground">Your goals are kept in your account.</Text>
          <Button onPress={() => router.replace("/sign-in")}>Sign in</Button>
        </>
      )}
    </View>
  );
}

function GoalsForm({ saved }: { saved: Goals | null }) {
  const router = useRouter();
  const [sex, setSex] = useState(saved?.sex ?? null);
  const [activityLevel, setActivityLevel] = useState(saved?.activityLevel ?? null);
  const [goal, setGoal] = useState(saved?.goal ?? null);
  const [age, setAge] = useState(saved ? String(saved.age) : "");
  const [height, setHeight] = useState(saved ? String(saved.heightCm) : "");
  const [weight, setWeight] = useState(saved ? String(saved.weightKg) : "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const save = async () => {
    const years = measure(age);
    const cm = measure(height);
    const kg = measure(weight);
    if (!sex || !activityLevel || !goal) return setProblem("Choose one answer in each group.");
    if (years === null || !Number.isInteger(years) || years < 10 || years > 120)
      return setProblem("Enter your age in years, from 10 to 120.");
    if (cm === null || cm < 80 || cm > 260) return setProblem("Enter your height in centimetres, such as 172.");
    if (kg === null || kg < 25 || kg > 400) return setProblem("Enter your weight in kilograms, such as 68.5.");
    setBusy(true);
    setProblem(null);
    try {
      await updateGoals({ sex, activityLevel, goal, age: years, heightCm: cm, weightKg: kg });
    } catch {
      setBusy(false);
      return setProblem("Your goals couldn't be saved. Check your connection and try again.");
    }
    success();
    leave(router);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.inset }}
      >
        <Text className="text-[17px] leading-[22px] text-muted-foreground">
          Your daily calories and macros are worked out from these.
        </Text>
        <Choices label="Goal" options={GOALS} value={goal} onChange={setGoal} />
        <Choices label="Sex" options={SEXES} value={sex} onChange={setSex} />
        <View className="flex-row gap-item">
          <Measure label="Age" value={age} onChange={setAge} />
          <Measure label="Height (cm)" value={height} onChange={setHeight} />
          <Measure label="Weight (kg)" value={weight} onChange={setWeight} />
        </View>
        <Choices label="Activity" options={ACTIVITY} value={activityLevel} onChange={setActivityLevel} />
        {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
        <Button disabled={busy} className={busy ? "opacity-60" : undefined} onPress={() => void save()}>
          {busy ? "Saving…" : "Save goals"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** "68,5" and "68.5" both read as 68.5; anything else that is not a number is null. */
function measure(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : null;
}
