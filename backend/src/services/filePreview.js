import mammoth from 'mammoth'
import WordExtractor from 'word-extractor'
import { mimeFromName, readStoredFile } from './objectStore.js'

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function wrapPreviewHtml(title, body) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(title)}</title>
    <style>
      body { margin: 0; padding: 1.25rem 1.4rem; font: 15px/1.55 Georgia, serif; color: #1f2933; background: #fff; }
      h1, h2, h3 { font-family: Arial, sans-serif; }
      img { max-width: 100%; height: auto; }
      pre { white-space: pre-wrap; font: 14px/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; }
    </style>
  </head>
  <body>${body}</body>
</html>`
}

function stripUnsafeHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
}

export function previewKind(filename = '', mimeType = '') {
  const name = String(filename || '').toLowerCase()
  const mime = String(mimeType || mimeFromName(name)).toLowerCase()
  if (mime.includes('pdf') || name.endsWith('.pdf')) return 'pdf'
  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp)$/.test(name)) return 'image'
  if (
    mime.includes('word') ||
    mime.includes('officedocument.wordprocessingml') ||
    name.endsWith('.doc') ||
    name.endsWith('.docx')
  ) {
    return 'word'
  }
  return 'file'
}

export async function buildStoredFilePreview({ url, filename } = {}) {
  const stored = await readStoredFile(url)
  if (!stored?.buffer?.length) return null

  const name = filename || String(url || '').split('/').pop() || 'file'
  const mimeType = stored.mimeType || mimeFromName(name)
  const kind = previewKind(name, mimeType)

  if (kind === 'pdf' || kind === 'image') {
    return { kind, mimeType, filename: name, url }
  }

  if (kind !== 'word') {
    return { kind: 'file', mimeType, filename: name, url }
  }

  const lower = name.toLowerCase()
  if (lower.endsWith('.docx') || mimeType.includes('officedocument.wordprocessingml')) {
    const result = await mammoth.convertToHtml({ buffer: stored.buffer })
    return {
      kind: 'html',
      mimeType,
      filename: name,
      html: wrapPreviewHtml(name, stripUnsafeHtml(result.value) || '<p>This document is empty.</p>'),
    }
  }

  const extractor = new WordExtractor()
  const extracted = await extractor.extract(stored.buffer)
  const text = String(extracted.getBody() || '').trim() || 'This document is empty.'
  return {
    kind: 'html',
    mimeType,
    filename: name,
    html: wrapPreviewHtml(name, `<pre>${escapeHtml(text)}</pre>`),
  }
}
