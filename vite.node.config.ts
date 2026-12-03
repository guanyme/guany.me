import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'
import { securityHeaders } from './src/lib/security-headers.ts'
import { sitePlugins } from './vite.shared.ts'

// Documents set their own Content-Security-Policy, which a route rule would replace.
const { 'Content-Security-Policy': _policy, ...routeHeaders } = securityHeaders

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    devtools(),
    ...sitePlugins(),
    tanstackStart(),
    nitro({
      preset: 'node-server',
      publicAssets: [{ dir: 'public', ignore: ['public/_headers'] }],
      routeRules: {
        '/**': { headers: routeHeaders },
        '/.well-known/security.txt': { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
      },
    }),
    viteReact(),
  ],
})
