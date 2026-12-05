import { appendFile, readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { isScriptlessDocument, publicDocumentAsset } from '../src/lib/public-documents.ts'
import { storedDocumentPolicy } from '../src/lib/security-headers.ts'

const hydrationAssets =
  /<link rel="modulepreload"[^>]*>|<script (?:data-tsr-stream-part|type="module")[^>]*>[\s\S]*?<\/script>|<script>document\.currentScript\.remove\(\);\/\*\$tsr-stream-boundary\*\/<\/script>/g

export async function writeStaticDocument(path: string, source: string) {
  const asset = publicDocumentAsset(path)
  if (!asset) return

  const html = source
    .replace(/ nonce="[A-Za-z0-9+/=]+"/g, '')
    .replace(/<meta\b[^>]*\bproperty="csp-nonce"[^>]*>/g, '')

  const preload = html.match(/<link rel="preload" as="style" href="([^"]+)"\/>/)
  let document = html
  if (preload) {
    document = document
      .replace(preload[0], '')
      .replace(
        `<link rel="stylesheet" href="${preload[1]}"`,
        `${preload[0]}<link rel="stylesheet" href="${preload[1]}"`,
      )
  }
  if (isScriptlessDocument(path)) {
    const script = await readFile(new URL('./static-home.js', import.meta.url), 'utf8')
    document = document
      .replace(hydrationAssets, '')
      .replace(' data-home-wallpaper=', ' data-home-wallpaper-pending="" data-home-wallpaper=')
      .replace('</body>', `<script>${script}</script></body>`)
  }
  await writeFile(`dist/client${asset}`, document)
  await writeFile(`dist/client${asset}.gz`, gzipSync(document))
  const policy = await storedDocumentPolicy(document)
  const rules = [asset, asset + '.gz'].map(
    (file) => `\n${file}\n  ! Content-Security-Policy\n  Content-Security-Policy: ${policy}\n`,
  )
  await appendFile('dist/client/_headers', rules.join(''))
}
