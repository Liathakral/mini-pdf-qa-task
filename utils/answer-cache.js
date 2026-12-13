import { createHash } from 'crypto'
import { LRUCache } from './lru-cache'

const cache = new LRUCache({
  maxSize: Number(process.env.ANSWER_CACHE_SIZE || 100),
  ttlMs: Number(process.env.ANSWER_CACHE_TTL_MS || 300000)
})

export function answerCacheKey({ docId, question }) {
  return createHash('sha256')
    .update(docId + '\\0' + question.toLowerCase().trim())
    .digest('hex')
}

export { cache as answerCache }
