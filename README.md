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
- GitHub Actions runs tests, benchmark generation, and the production build on pushes and pull requests. The generated JSON is also uploaded as a workflow artifact.

## Performance results

The checked-in reproducible benchmark snapshot uses a tiny fixed corpus of **4 text documents** and **4 questions**, with the same retrieval scoring rule for both approaches.

| Configuration | Chunking | Chunks | Recall@2 |
|---|---|---:|---:|
| Deliberately weak baseline | 90-character windows, no overlap | 10 | 75% (3/4) |
| Improved | Paragraph/sentence-aware, 80-character overlap | 3 | 100% (4/4) |

**Observed change: +25 percentage points in this small retrieval-proxy test.** The baseline is intentionally poor for demonstration; it is not a measurement of the repository's previous 1,200-character production configuration. This result must not be presented as an LLM answer-accuracy improvement or a generalizable 25-point production gain.

The timing values in `performance/results.json` are local microbenchmark observations and vary by machine. The app's **Performance lab** page at `/performance` displays the report. Re-run `npm run benchmark` to regenerate it.

For a meaningful production evaluation, use a larger representative PDF set, a fixed human-reviewed question/answer dataset, and separately report retrieval recall, answer correctness/faithfulness, embedding latency, retrieval latency, and end-to-end latency.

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
