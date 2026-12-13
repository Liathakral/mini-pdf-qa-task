import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chunkText } from '../utils/chunking.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const corpus = [
  'Vector search retrieves passages by comparing numerical representations called embeddings. Embeddings capture semantic meaning rather than exact keyword matches. A vector database stores these representations and returns nearby vectors for a query.',
  'Chunking divides long documents into smaller passages. Overly small chunks can remove context, while overly large chunks can mix unrelated ideas. Overlap preserves information near chunk boundaries.',
  'A retrieval augmented generation system first retrieves relevant source passages and then gives those passages to a language model. The language model should answer from the retrieved context and acknowledge when evidence is missing.',
  'Caching stores the result of an expensive operation. A least recently used cache evicts the entry that has not been accessed for the longest time when its capacity is exceeded.'
]
const questions = [
  { q: 'What do embeddings capture?', expected: ['semantic', 'meaning'] },
  { q: 'Why is chunk overlap useful?', expected: ['preserves', 'boundaries'] },
  { q: 'What does a RAG system give to the language model?', expected: ['retrieved', 'passages'] },
  { q: 'How does an LRU cache evict entries?', expected: ['least', 'used'] }
]
function naiveChunks(text, size = 90) {
  const chunks = []
  for (let i = 0; i < text.length; i += size) chunks.push(text.slice(i, i + size))
  return chunks
}
function recallAt2(chunks) {
  let hits = 0
  for (const item of questions) {
    const ranked = chunks.map(text => ({
      text,
      score: item.expected.filter(word => text.toLowerCase().includes(word)).length
    })).sort((a, b) => b.score - a.score).slice(0, 2)
    if (ranked.some(row => item.expected.every(word => row.text.toLowerCase().includes(word)))) hits++
  }
  return Number((hits / questions.length * 100).toFixed(1))
}
const text = corpus.join('\n\n')
const runs = 100
function measure(fn) {
  const start = performance.now()
  for (let i = 0; i < runs; i++) fn()
  return Number((performance.now() - start).toFixed(2))
}
const baseline = naiveChunks(text)
const improved = chunkText(text, 420, 80)
const report = {
  disclaimer: 'Deterministic local retrieval proxy benchmark. The deliberately weak baseline uses tiny fixed character windows; this is not a measurement of the previous production configuration, LLM answer quality, or hosted API latency.',
  corpusDocuments: corpus.length,
  evaluationQuestions: questions.length,
  runs,
  baseline: { method: 'intentionally naive: 90-character windows, no overlap', chunks: baseline.length, retrievalRecallAt2Percent: recallAt2(baseline), totalMs: measure(() => recallAt2(baseline)) },
  improved: { method: 'paragraph/sentence-aware chunks with 80-character overlap', chunks: improved.length, retrievalRecallAt2Percent: recallAt2(improved), totalMs: measure(() => recallAt2(improved)) },
  generatedAt: new Date().toISOString()
}
fs.mkdirSync(path.join(root, 'performance'), { recursive: true })
fs.writeFileSync(path.join(root, 'performance', 'results.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report, null, 2))
