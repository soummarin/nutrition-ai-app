import { ScrollView } from "react-native";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

const SECTIONS: { title: string; body: string }[] = [
  {
    title: "What NutriMind keeps",
    body: "With an account: your email address, the goals and body measurements you enter, the meals you log, and the questions you send to the coach while you use it. Without an account, your meals stay on this phone only.",
  },
  {
    title: "Meal photos and the coach",
    body: "A photo you choose to analyse, and your coach messages, are sent to an AI service to produce the estimate or the answer. The coach is a nutrition guide, not medical advice.",
  },
  {
    title: "Deleting your data",
    body: "Account, then Delete account, removes your account with its meals, goals, recipes and photos. This cannot be undone.",
  },
];

export default function Privacy() {
  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, padding: space.margin, gap: space.item }}
    >
      {SECTIONS.map((section) => (
        <Text key={section.title} className="pb-item text-[17px] leading-[22px] text-muted-foreground">
          <Text className="text-[17px] font-bold leading-[22px] text-foreground">{`${section.title}\n`}</Text>
          {section.body}
        </Text>
      ))}
    </ScrollView>
  );
}
