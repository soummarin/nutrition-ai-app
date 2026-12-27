/** The site's public address, without a trailing slash. */
export const SITE_URL = (
  (import.meta.env?.VITE_APP_URL as string | undefined) || "https://nutri-mind-ai-86-q66y.vercel.app"
).replace(/\/+$/, "");
