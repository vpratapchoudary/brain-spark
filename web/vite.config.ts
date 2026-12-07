import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // changeOrigin off: sign-in needs the API to see the host the browser is on.
    proxy: { "/api": { target: process.env.API_URL ?? "http://127.0.0.1:8080", changeOrigin: false } },
  },
  build: { assetsInlineLimit: 0 }, // the CSP does not allow data: fonts
});
