import type { SFSymbol } from "sf-symbols-typescript";

import type { TabAction } from "@/components/tab-action";

// The app's sections, defined once: the phone tab bars and the web build's bar both map over this list.
export type AppTab = {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: string;
  web: string;
};

export const tabs: AppTab[] = [
  { name: "index", title: "Today", sf: { default: "fork.knife", selected: "fork.knife" }, md: "restaurant", web: "restaurant" },
  { name: "coach", title: "Coach", sf: { default: "bubble.left", selected: "bubble.left.fill" }, md: "chat_bubble", web: "chat_bubble" },
  { name: "account", title: "Account", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];

export const tabAction: TabAction = { title: "Add meal", sf: "plus", md: "add", web: "add", href: "/add" };

export const accent = "#4caf50";
export const accentTint = "#4caf5033";
