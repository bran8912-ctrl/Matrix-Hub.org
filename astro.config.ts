import { defineConfig } from 'astro/config';
import tailwindcss from "@tailwindcss/vite";
import react from "@astrojs/react";

export default defineConfig({
  output: 'static',
  site: 'https://bran8912-ctrl.github.io/Matrix-Hub.org',
  base: '/Matrix-Hub.org',
  integrations: [react()],
  markdown: {
    shikiConfig: {
      theme: 'github-light-high-contrast',
    },
  },
  vite: {
    plugins: [tailwindcss() as any]
  }
});
