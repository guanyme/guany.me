import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import { cloudflare } from '@cloudflare/vite-plugin'
import { writeStaticDocument } from './scripts/prerender-document.ts'
import { prerenderedPages } from './src/lib/public-documents.ts'
import { sitePlugins } from './vite.shared.ts'

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    devtools(),
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    ...sitePlugins(),
    tanstackStart({
      pages: prerenderedPages(),
      prerender: {
        enabled: true,
        autoStaticPathsDiscovery: false,
        crawlLinks: false,
        onSuccess: ({ page, html }) => writeStaticDocument(page.path, html),
      },
    }),
    viteReact(),
  ],
})

export default config
