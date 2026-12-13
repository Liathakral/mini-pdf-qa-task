export class LRUCache {
  constructor({ maxSize = 100, ttlMs = 5 * 60 * 1000 } = {}) {
    this.maxSize = maxSize
    this.ttlMs = ttlMs
    this.cache = new Map()
  }

  get(key) {
    const entry = this.cache.get(key)
    if (!entry) return undefined
    if (Date.now() - entry.createdAt > this.ttlMs) {
      this.cache.delete(key)
      return undefined
    }
    this.cache.delete(key)
    this.cache.set(key, entry)
    return entry.value
  }

  set(key, value) {
    this.cache.delete(key)
    this.cache.set(key, { value, createdAt: Date.now() })
    while (this.cache.size > this.maxSize) {
      this.cache.delete(this.cache.keys().next().value)
    }
  }

  get size() { return this.cache.size }
  clear() { this.cache.clear() }
}
