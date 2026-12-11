import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'
import { vitePluginSvg } from './src/runtime/vitePluginSvg.js'

// https://vite.dev/config/ — SVG middleware hot-reloads via ssrLoadModule
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (env.VITE_GITHUB_TOKEN && !process.env.VITE_GITHUB_TOKEN) {
    process.env.VITE_GITHUB_TOKEN = env.VITE_GITHUB_TOKEN;
  }
  if (env.GITHUB_TOKEN && !process.env.GITHUB_TOKEN) {
    process.env.GITHUB_TOKEN = env.GITHUB_TOKEN;
  }

  return {
    plugins: [react(), vitePluginSvg()],
    // Netlify serves the site at the root. The GitHub Pages build sets VITE_BASE to the repo path.
    base: env.VITE_BASE || process.env.VITE_BASE || '/',
  };
})
