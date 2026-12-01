import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import { cloudflare } from '@cloudflare/vite-plugin'
import { sitePlugins } from './vite.shared.ts'

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    devtools(),
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    ...sitePlugins(),
    tanstackStart({
      pages: [
        { path: '/uses', prerender: { outputPath: '/__prerender/uses.html' } },
        {
          path: '/zh/uses',
          prerender: {
            outputPath: '/__prerender/zh/uses.html',
            headers: { 'Accept-Language': 'zh' },
          },
        },
      ],
      prerender: { enabled: true, autoStaticPathsDiscovery: false, crawlLinks: false },
    }),
    viteReact(),
  ],
})

export default config
