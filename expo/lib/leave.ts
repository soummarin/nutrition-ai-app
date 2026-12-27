import type { useRouter } from "expo-router";

/** Closes the current screen; one opened directly, from a link, has nothing under it and gives way to Today. */
export function leave(router: ReturnType<typeof useRouter>) {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}
