import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import sharp from "sharp";
import { defineConfig, type Plugin } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Automatically regenerates `public/og-image.jpg` (1200x630 JPEG for WhatsApp/OG)
 * from `src/assets/couple-portrait.webp` whenever the portrait image changes.
 */
function syncOgImageFromPortrait(): Plugin {
  const srcPortrait = path.resolve(__dirname, "src/assets/couple-portrait.webp");
  const outOg = path.resolve(__dirname, "public/og-image.jpg");

  async function sync() {
    if (!fs.existsSync(srcPortrait)) return;
    const srcMtime = fs.statSync(srcPortrait).mtimeMs;
    const outMtime = fs.existsSync(outOg) ? fs.statSync(outOg).mtimeMs : 0;
    if (outMtime >= srcMtime) return;

    await sharp(srcPortrait)
      .resize(1200, 630, { fit: "cover", position: "attention" })
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(outOg);
  }

  return {
    name: "sync-og-image-from-portrait",
    async buildStart() {
      await sync();
    },
    configureServer(server) {
      server.watcher.add(srcPortrait);
      server.watcher.on("change", (changed) => {
        if (path.resolve(changed) === srcPortrait) {
          void sync();
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), syncOgImageFromPortrait()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
