const allowedTags = new Set(['B', 'BR', 'DIV', 'I', 'LI', 'OL', 'P', 'SPAN', 'STRONG', 'EM', 'UL'])
const allowedFonts = new Set(['Lexend', 'Arial', 'Georgia', 'Courier New'])
const allowedFontSizes = new Set(['0.85rem', '1rem', '1.25rem', '1.5rem'])

const textToHtml = (text: string) =>
  text
    .split('\n')
    .map((line) => line.replace(/[&<>"']/g, (char) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
      }
      return entities[char]
    }))
    .join('<br>')

export const sanitizeNoteHtml = (html: string) => {
  if (!html.trim()) return ''
  if (!/[<>&]/.test(html)) return textToHtml(html)

  const document = new DOMParser().parseFromString(html, 'text/html')

  const sanitizeNode = (node: Node): Node | DocumentFragment | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      return window.document.createTextNode(node.textContent ?? '')
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return null

    const element = node as HTMLElement
    const fragment = window.document.createDocumentFragment()
    const cleanChildren = Array.from(element.childNodes)
      .map(sanitizeNode)
      .filter((child): child is Node | DocumentFragment => Boolean(child))

    if (!allowedTags.has(element.tagName)) {
      cleanChildren.forEach((child) => fragment.appendChild(child))
      return fragment
    }

    const cleanElement = window.document.createElement(element.tagName.toLowerCase())

    if (element.tagName === 'SPAN') {
      const fontFamily = element.style.fontFamily.replaceAll('"', '').split(',')[0].trim()
      const fontSize = element.style.fontSize

      if (allowedFonts.has(fontFamily)) cleanElement.style.fontFamily = fontFamily
      if (allowedFontSizes.has(fontSize)) cleanElement.style.fontSize = fontSize
    }

    cleanChildren.forEach((child) => cleanElement.appendChild(child))
    return cleanElement
  }

  const container = window.document.createElement('div')
  Array.from(document.body.childNodes)
    .map(sanitizeNode)
    .filter((child): child is Node | DocumentFragment => Boolean(child))
    .forEach((child) => container.appendChild(child))

  return container.innerHTML
}

export const stripNoteHtml = (html: string) => {
  if (!html.trim()) return ''
  const document = new DOMParser().parseFromString(sanitizeNoteHtml(html), 'text/html')
  return document.body.textContent?.trim() ?? ''
}
