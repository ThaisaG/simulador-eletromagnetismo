import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// No GitHub Pages o site fica em https://<usuario>.github.io/<repositorio>/,
// por isso o endereço base vem da variável BASE_PATH (definida no deploy).
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      // os ícones e o manifesto já entram pelo globPatterns abaixo
      includeManifestIcons: false,
      manifest: {
        name: 'Laboratório de Eletromagnetismo',
        short_name: 'Eletromagnetismo',
        description:
          'Simulador web aberto para o ensino de Eletromagnetismo no Ensino Médio.',
        lang: 'pt-BR',
        theme_color: '#b3541e',
        background_color: '#f3efe6',
        display: 'standalone',
        orientation: 'any',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icone-512-mascaravel.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.js'],
  },
});
