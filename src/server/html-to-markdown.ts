import { fromHtml } from 'hast-util-from-html'
import { toMdast } from 'hast-util-to-mdast'
import { gfmToMarkdown } from 'mdast-util-gfm'
import { toMarkdown } from 'mdast-util-to-markdown'

export async function htmlToMarkdown(body: ReadableStream<Uint8Array> | null) {
  if (!body) return null

  const reader = body.getReader()
  const decoder = new TextDecoder()
  let html = ''
  let bytes = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.byteLength
    if (bytes > 2 * 1024 * 1024) {
      await reader.cancel()
      return 'This document is too large to convert. Request it as HTML.\n'
    }
    html += decoder.decode(value, { stream: true })
  }

  const tree = fromHtml(html + decoder.decode())
  const remaining = [...tree.children]
  for (const node of remaining) {
    if (node.type !== 'element') continue
    if (node.tagName === 'main') {
      return toMarkdown(toMdast({ type: 'root', children: node.children }), {
        extensions: [gfmToMarkdown()],
      })
    }
    remaining.push(...node.children)
  }
  return toMarkdown(toMdast(tree), { extensions: [gfmToMarkdown()] })
}
