import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Link previews need a full address. Render sets RENDER_EXTERNAL_URL during the build.
const siteUrl = (process.env.RENDER_EXTERNAL_URL ?? '').replace(/\/$/, '')

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl) },
  ],
})
