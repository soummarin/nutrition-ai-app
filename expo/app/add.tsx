import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { GlassButton } from "@/components/ui/GlassButton";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { analyzeMealPhoto, ApiError, type AnalyzeMealPhotoOutput } from "@/lib/api.gen";
import { logMeal } from "@/lib/day";
import { parseAmount } from "@/lib/day-store";
import { photoAvailable, pickPhoto } from "@/lib/photo";
import { useSession } from "@/lib/supabase-auth";
import { success } from "@/lib/haptics";
import { leave } from "@/lib/leave";
import { space } from "@/lib/theme";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="gap-stack">
      <Text className="text-[13px] font-semibold text-muted-foreground">{label}</Text>
      {children}
    </View>
  );
}

export default function AddMeal() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const { session } = useSession();
  const [analysis, setAnalysis] = useState<AnalyzeMealPhotoOutput | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const [saving, setSaving] = useState(false);

  const analyse = async (source: "camera" | "library") => {
    setProblem(null);
    let photo;
    try {
      photo = await pickPhoto(source);
    } catch {
      return setProblem("That photo couldn't be opened. Try another one.");
    }
    if (photo === "denied") return setProblem("Allow camera access in Settings to photograph a meal, or choose a photo.");
    if (!photo) return;
    setAnalysing(true);
    try {
      const result = await analyzeMealPhoto({ imageBase64: photo.base64, mimeType: photo.mimeType });
      setAnalysis(result);
      setName(result.name);
      setKcal(String(result.kcal));
      setProtein(String(result.proteinG));
      setCarbs(String(result.carbsG));
      setFat(String(result.fatG));
    } catch (error) {
      setProblem(
        error instanceof ApiError && error.status === 429
          ? "You've reached today's limit of photo analyses. Enter the meal by hand."
          : "The photo couldn't be analysed. Try again, or enter the meal by hand.",
      );
    } finally {
      setAnalysing(false);
    }
  };

  const save = async () => {
    const calories = parseAmount(kcal);
    if (!name.trim()) return setProblem("Give the meal a name.");
    if (calories === null) return setProblem("Enter the calories as a number, such as 450.");
    setSaving(true);
    try {
      await logMeal(
        {
          name: name.trim(),
          kcal: calories,
          protein: parseAmount(protein) ?? 0,
          carbs: parseAmount(carbs) ?? 0,
          fat: parseAmount(fat) ?? 0,
          healthScore: analysis?.healthScore,
          items: analysis?.items,
        },
        Boolean(session),
      );
    } catch {
      setSaving(false);
      return setProblem("The meal couldn't be saved. Check your connection and try again.");
    }
    success();
    leave(router);
  };

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: space.margin, gap: space.inset }}
    >
      {session ? (
        analysing ? (
          <View className="gap-stack" accessibilityLabel="Analysing your photo">
            <Text className="text-[15px] text-muted-foreground">Looking at your meal…</Text>
            <View className="h-[44px] rounded-control bg-muted" />
          </View>
        ) : photoAvailable ? (
          <View className="flex-row gap-item">
            <Button variant="tinted" className="flex-1" onPress={() => void analyse("camera")}>
              Take photo
            </Button>
            <Button variant="tinted" className="flex-1" onPress={() => void analyse("library")}>
              Choose photo
            </Button>
          </View>
        ) : (
          <Text className="text-[15px] text-muted-foreground">
            Photo analysis needs the latest version of the app. You can still enter the meal by hand.
          </Text>
        )
      ) : (
        <Text className="text-[15px] text-muted-foreground">
          Sign in from the Account tab to fill this in from a photo of your meal.
        </Text>
      )}
      {analysis && analysis.items.length > 0 ? (
        <Text className="text-[15px] text-muted-foreground">
          {`Found: ${analysis.items.map((item) => `${item.name} ${item.grams} g`).join(", ")}. Adjust the figures if needed.`}
        </Text>
      ) : null}
      <Field label="Meal">
        <Input
          autoFocus={!session}
          value={name}
          onChangeText={(t) => {
            setName(t);
            setProblem(null);
          }}
          placeholder="Lentil soup and bread"
          returnKeyType="next"
          accessibilityLabel="Meal name"
        />
      </Field>
      <Field label="Calories">
        <Input
          value={kcal}
          onChangeText={(t) => {
            setKcal(t);
            setProblem(null);
          }}
          placeholder="450"
          keyboardType="number-pad"
          accessibilityLabel="Calories"
        />
      </Field>
      <View className="flex-row gap-item">
        <View className="flex-1">
          <Field label="Protein (g)">
            <Input value={protein} onChangeText={setProtein} placeholder="0" keyboardType="number-pad" accessibilityLabel="Protein in grams" />
          </Field>
        </View>
        <View className="flex-1">
          <Field label="Carbs (g)">
            <Input value={carbs} onChangeText={setCarbs} placeholder="0" keyboardType="number-pad" accessibilityLabel="Carbs in grams" />
          </Field>
        </View>
        <View className="flex-1">
          <Field label="Fat (g)">
            <Input value={fat} onChangeText={setFat} placeholder="0" keyboardType="number-pad" accessibilityLabel="Fat in grams" />
          </Field>
        </View>
      </View>
      {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
      <GlassButton label={saving ? "Saving…" : "Save meal"} prominent fullWidth onPress={() => (saving ? undefined : void save())} />
      <Pressable
        accessibilityRole="button"
        className="min-h-[44px] items-center justify-center active:opacity-60"
        onPress={() => leave(router)}
      >
        <Text className="text-[17px] text-muted-foreground">Cancel</Text>
      </Pressable>
    </ScrollView>
  );
}
