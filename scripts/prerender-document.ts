import { readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { publicDocumentAsset } from '../src/lib/public-documents.ts'

const hydrationAssets =
  /<link rel="modulepreload"[^>]*>|<script (?:data-tsr-stream-part|type="module")[^>]*>[\s\S]*?<\/script>|<script>document\.currentScript\.remove\(\);\/\*\$tsr-stream-boundary\*\/<\/script>/g

export async function writeStaticDocument(path: string, html: string) {
  const asset = publicDocumentAsset(path)
  if (!asset) return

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
  const script = await readFile(new URL('./static-home.js', import.meta.url), 'utf8')
  document = document
    .replace(hydrationAssets, '')
    .replace('</body>', `<script>${script}</script></body>`)
  await writeFile(`dist/client${asset}`, document)
  await writeFile(`dist/client${asset}.gz`, gzipSync(document))
}
