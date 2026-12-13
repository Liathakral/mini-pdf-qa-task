export function normalizeQuestion(value) {
  if (typeof value !== 'string') return ''
  return value.trim().replace(/\s+/g, ' ')
}

export function isPdfUpload(file, buffer) {
  return Boolean(
    file &&
    buffer &&
    buffer.length >= 5 &&
    buffer.subarray(0, 5).toString('ascii') === '%PDF-'
  )
}
