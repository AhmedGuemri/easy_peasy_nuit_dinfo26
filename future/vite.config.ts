import { defineConfig, searchForWorkspaceRoot } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * The 2029 wristband and 2040 pill pictures are read from their download location for now
 * (see content/rooms/future). Before building for release, copy them into public/ and point the room at them.
 */
const PICTURES = [
  'C:/Users/farah/Downloads/Gemini_Generated_Image_rwk7cxrwk7cxrwk7.png',
  'C:/Users/farah/Downloads/Gemini_Generated_Image_ppbvjuppbvjuppbv.png',
];

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    fs: {
      // Keep the default (the project folder) and allow those extra files.
      allow: [searchForWorkspaceRoot(process.cwd()), ...PICTURES],
    },
  },
});
