export function chunkText(text, chunkSize = 1200, overlap = 150) {
  if (typeof text !== 'string' || !text.trim()) return []
  if (!Number.isInteger(chunkSize) || chunkSize < 100) throw new Error('chunkSize must be an integer >= 100')
  if (!Number.isInteger(overlap) || overlap < 0 || overlap >= chunkSize) throw new Error('overlap must be >= 0 and smaller than chunkSize')

  const normalized = text.replace(/\r\n/g, '\n').replace(/[\t ]+/g, ' ').trim()
  const paragraphs = normalized.split(/\n\s*\n/).filter(Boolean)
  const chunks = []
  let current = ''

  const flush = () => {
    if (current.trim()) chunks.push(current.trim())
    current = ''
  }

  for (const paragraph of paragraphs) {
    // Preserve paragraph boundaries when possible; split oversized paragraphs at sentence boundaries.
    const sentences = paragraph.match(/[^.!?]+[.!?]+(?:["')\]]*)|[^.!?]+$/g) || [paragraph]
    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim()
      if (!sentence) continue
      if (sentence.length > chunkSize) {
        flush()
        let start = 0
        while (start < sentence.length) {
          const end = Math.min(start + chunkSize, sentence.length)
          chunks.push(sentence.slice(start, end).trim())
          if (end === sentence.length) break
          start = end - overlap
        }
        continue
      }
      const candidate = current ? current + ' ' + sentence : sentence
      if (candidate.length <= chunkSize) {
        current = candidate
      } else {
        flush()
        current = sentence
      }
    }
    if (current && current.length >= chunkSize * 0.65) flush()
  }
  flush()

  // Add a small trailing overlap to retain context across chunk boundaries.
  if (overlap > 0 && chunks.length > 1) {
    return chunks.map((chunk, i) => {
      if (i === 0) return chunk
      const previous = chunks[i - 1]
      const tail = previous.slice(-overlap)
      return (tail + ' ' + chunk).slice(0, chunkSize + overlap).trim()
    })
  }
  return chunks
}
