import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import scanHandler from './api/scan.js';
import chefChatHandler from './api/chef-chat.js';

function cookcraftApiPlugin(mode) {
  const env = loadEnv(mode, process.cwd(), '');
  const attachMiddleware = (middlewares) => {
    middlewares.use('/api/scan', async (req, res) => {
      await scanHandler(req, res, { ...process.env, ...env });
    });
    middlewares.use('/api/chef-chat', async (req, res) => {
      await chefChatHandler(req, res, { ...process.env, ...env });
    });
  };

  return {
    name: 'cookcraft-api-scan',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig(({ mode }) => ({
  // GitHub Pages deploys under /CookCraft/; local dev, preview and the APK use /.
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), tailwindcss(), cookcraftApiPlugin(mode)],
  server: {
    port: 5173,
    host: true,
  },
}));
