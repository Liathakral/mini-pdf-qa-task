import test from 'node:test'
import assert from 'node:assert/strict'
import { chunkText } from './chunking.js'
import { LRUCache } from './lru-cache.js'
import { normalizeQuestion, isPdfUpload } from './input.js'

test('chunking returns no chunks for empty input', () => {
  assert.deepEqual(chunkText('   '), [])
})

test('chunking respects size for ordinary sentences and retains all content', () => {
  const input = Array.from({ length: 40 }, (_, i) => 'Sentence number ' + i + ' explains retrieval quality.').join(' ')
  const chunks = chunkText(input, 180, 30)
  assert.ok(chunks.length > 1)
  assert.ok(chunks.every(chunk => chunk.length <= 210))
  for (let i = 0; i < 40; i++) assert.ok(chunks.join(' ').includes('Sentence number ' + i))
})

test('chunking rejects invalid overlap', () => {
  assert.throws(() => chunkText('text', 100, 100))
})

test('LRU cache refreshes recency and evicts least recently used key', () => {
  const cache = new LRUCache({ maxSize: 2, ttlMs: 10000 })
  cache.set('a', 1); cache.set('b', 2)
  assert.equal(cache.get('a'), 1)
  cache.set('c', 3)
  assert.equal(cache.get('b'), undefined)
  assert.equal(cache.get('a'), 1)
})

test('LRU cache expires stale values', async () => {
  const cache = new LRUCache({ maxSize: 2, ttlMs: 5 })
  cache.set('old', 'value')
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(cache.get('old'), undefined)
})

test('question normalization trims and collapses whitespace', () => {
  assert.equal(normalizeQuestion('  what   is  RAG?  '), 'what is RAG?')
  assert.equal(normalizeQuestion(null), '')
})

test('PDF validation checks file signature, not just extension', () => {
  assert.equal(isPdfUpload({ name: 'paper.pdf' }, Buffer.from('%PDF-1.7')), true)
  assert.equal(isPdfUpload({ name: 'paper.pdf' }, Buffer.from('not a pdf')), false)
})
