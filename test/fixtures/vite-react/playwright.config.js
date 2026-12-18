import { defineConfig } from "@playwright/test";

const url = "http://127.0.0.1:4173/elk-wasm-preview/";
export default defineConfig({
  use: { baseURL: url },
  webServer: {
    command: "npm exec -- vite preview --host 127.0.0.1 --port 4173 --strictPort",
    url,
  },
});
