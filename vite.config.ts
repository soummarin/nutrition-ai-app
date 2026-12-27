import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

import { apiContractPlugin } from "./scripts/api-contract";

export default defineConfig(({ command, mode }) => {
  const paths = tsConfigPaths({ projects: ["./tsconfig.json"] });
  if (process.env["VITEST"]) return { plugins: [paths] };

  // In development the server code reads .env and .env.local through process.env, as a host would provide them.
  if (command === "serve") {
    for (const [name, value] of Object.entries(loadEnv(mode, process.cwd(), ""))) {
      process.env[name] ??= value;
    }
  }

  return {
    server: { host: true, port: 3000 },
    resolve: {
      dedupe: ["react", "react-dom", "@tanstack/react-query", "@tanstack/query-core"],
    },
    plugins: [
      apiContractPlugin(),
      tailwindcss(),
      paths,
      tanstackStart({
        // src/server.ts wraps the bundled server entry with the SSR error page.
        server: { entry: "server" },
        importProtection: {
          behavior: "error",
          client: { files: ["**/server/**"], specifiers: ["server-only"] },
        },
      }),
      // Picks the host by itself (Vercel, or a Node server elsewhere). `npm run gen:api` only serves.
      ...(command === "build" ? [nitro()] : []),
      viteReact(),
    ],
  };
});
