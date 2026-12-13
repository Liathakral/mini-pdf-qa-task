# Mini PDF Q&A

A Next.js PDF question-answering app using OpenAI embeddings, Upstash Vector retrieval, and GPT-4o-mini.

## Architecture

1. Upload a PDF through the authenticated API.
2. Extract selectable text with `pdf-parse`.
3. Split text into paragraph/sentence-aware overlapping chunks.
4. Generate embeddings in bounded batches and store complete chunk text in Upstash Vector metadata.
5. Embed a question, retrieve document-scoped passages, and ask the chat model to answer with source labels.
6. Cache repeated answers in a bounded TTL/LRU cache.

## Local setup

1. Install Node.js 20+ and run `npm ci`.
2. Copy `.env.example` to `.env.local` and configure the values.
3. Set a unique `JWT_SECRET` of at least 32 characters.
4. Run `npm run dev` and open http://localhost:3000/login.

Required environment variables: `APP_PASSWORD`, `JWT_SECRET`, `OPENAI_API_KEY`, `UPSTASH_VECTOR_REST_URL`, and `UPSTASH_VECTOR_REST_TOKEN`. Model and tuning variables have defaults; see `.env.example`.

## Tests and workflows

- `npm test`: unit tests for chunking, caching, question normalization, and PDF signature validation.
- `npm run benchmark`: deterministic local retrieval-proxy comparison and writes `performance/results.json`.
- `npm run build`: production Next.js build.
- GitHub Actions runs tests, benchmark generation, and the production build on pushes and pull requests.

## Performance lab

After running `npm run benchmark`, start the app and visit `/performance`. The page compares an intentionally weak 90-character/no-overlap baseline with paragraph/sentence-aware chunking using the same small deterministic corpus and questions. It is deliberately a teaching experiment, not a claim that the old production settings were 90 characters.

**Interpretation:** this is a reproducible local retrieval proxy, not a claim about end-to-end LLM answer accuracy or production API latency. To measure actual answer quality, add representative PDFs and human-reviewed expected answers, then evaluate retrieval recall and answer correctness separately.

## Changes and rationale

- Preserve full chunk text in vector metadata: the previous implementation embedded full chunks but truncated stored text to 300 characters, potentially removing evidence before generation.
- Use paragraph/sentence boundaries: fixed offsets can split sentences and separate a claim from its explanation.
- Batch embeddings: bounds request size and avoids one oversized embedding request.
- Validate PDF signatures and file size: browser MIME types and extensions alone are not trustworthy.
- Cache by document ID plus normalized question: repeated questions can skip embedding, vector search, and generation without mixing answers across documents.
- Add source labels and conservative prompt instructions: make answers easier to inspect and discourage unsupported answers.
- Require a strong JWT secret and secure cookie settings in production.

## Limitations

- Scanned/image-only PDFs need OCR; this app reports when no selectable text is extracted.
- Upstash Vector metadata limits should be checked against your account/provider limits when uploading unusually large chunks.
- The in-memory answer cache is per server process; use Redis for shared caching across multiple instances.
- PDF content is untrusted input. The model prompt treats it as evidence, not instructions, but this is not a complete prompt-injection defense.
