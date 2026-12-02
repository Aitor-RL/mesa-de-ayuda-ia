export type Section = { id: string; title: string; body: string }

export function parseManual(markdown: string): Section[] {
  return markdown.split(/^## /m).slice(1).map(block => {
    const [heading, ...lines] = block.split(/\r?\n/)
    const [id, title] = heading.split(' | ')
    return { id, title, body: lines.join('\n').trim() }
  })
}
