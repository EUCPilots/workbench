import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { AstroPWAIntegration as AstroPWA } from '@vite-pwa/astro';

export default defineConfig({
  integrations: [
    react(),
    AstroPWA({
      registerType: 'autoUpdate',
      buildBase: '/workbench/',
      manifest: {
        name: 'Evergreen Web Workbench',
        short_name: 'Evergreen Workbench',
        description: 'Track the latest application versions via the Evergreen PowerShell module.',
        theme_color: '#0F7B6C',
        background_color: '#ffffff',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone'],
        scope: '/workbench/',
        start_url: '/workbench/',
        icons: [
          {
            src: '/workbench/assets/images/evergreenbulb.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/workbench/assets/images/evergreenbulb.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],
  output: 'static',
  site: 'https://eucpilots.com',
  base: '/workbench',
});
