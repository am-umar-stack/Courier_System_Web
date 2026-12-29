import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({ 
  plugins: [react()],
  // Inlined fonts would need a data: exception in the Content-Security-Policy.
  build: { assetsInlineLimit: 0 },
});
