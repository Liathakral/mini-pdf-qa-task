# Mini PDF Q&A

A public Next.js PDF question-answering app using OpenAI embeddings, Upstash Vector retrieval, and GPT-4o-mini. Anyone with the app URL can upload a PDF and ask questions—there is no login or account required.

![Mini PDF Q&A interface](mini-pdf-qa.png)

## Use the app

1. Open the deployed app URL (or run it locally).
2. Upload a text-based PDF (maximum 15 MB).
3. Wait for the document to be indexed.
4. Ask a question. Answers are grounded in retrieved PDF passages and include source labels.

## Local setup

1. Install Node.js 20+ and run `npm ci`.
2. Copy `.env.example` to `.env.local`.
3. Add your OpenAI API key and Upstash Vector REST URL/token.
4. Run `npm run dev` and open http://localhost:3000.

Required environment variables: `OPENAI_API_KEY`, `UPSTASH_VECTOR_REST_URL`, and `UPSTASH_VECTOR_REST_TOKEN`. Model and tuning variables have defaults; see `.env.example`.

## Architecture

1. Upload a PDF through the public upload API.
2. Extract selectable text with `pdf-parse`.
3. Split text into paragraph/sentence-aware overlapping chunks.
4. Generate embeddings in bounded batches and store complete chunk text in Upstash Vector metadata.
5. Embed a question, retrieve document-scoped passages, and ask the chat model to answer with source labels.
6. Cache repeated answers in a bounded TTL/LRU cache.

## Tests and workflows

- `npm test`: unit tests for chunking, caching, question normalization, and PDF signature validation.
- `npm run benchmark`: deterministic local retrieval-proxy comparison and writes `performance/results.json`.
- `npm run build`: production Next.js build.
- GitHub Actions runs tests, benchmark generation, and the production build on pushes and pull requests.

## Performance results

The checked-in reproducible benchmark snapshot uses a tiny fixed corpus of **4 text documents** and **4 questions**, with the same retrieval scoring rule for both approaches.

| Configuration | Chunking | Chunks | Recall@2 |
|---|---|---:|---:|
| Deliberately weak baseline | 90-character windows, no overlap | 10 | 75% (3/4) |
| Improved | Paragraph/sentence-aware, 80-character overlap | 3 | 100% (4/4) |

**Observed change: +25 percentage points in this small retrieval-proxy test.** The baseline is intentionally poor for demonstration; it is not a measurement of the repository's previous 1,200-character production configuration. This result is not an LLM answer-accuracy improvement or a generalizable production gain.

The timing values in `performance/results.json` are local microbenchmark observations and vary by machine. The app's Performance lab page at `/performance` displays the report. Re-run `npm run benchmark` to regenerate it.

## Public access and operating costs

There is no authentication: anyone who can reach the app can upload documents and make requests that use your configured OpenAI API key and Upstash database. The API key remains server-side and is never sent to the browser, but the owner of the deployment pays for usage. Set provider spending limits/alerts and hosting limits before sharing the URL widely. Consider adding rate limiting, abuse protection, and per-IP upload quotas before production use.

Uploaded PDFs are indexed in the configured Upstash Vector database. The current app does not provide user accounts, per-user document privacy, or a public document deletion workflow. Do not upload confidential or sensitive documents to a publicly accessible deployment.

## Changes and rationale

- Preserve full chunk text in vector metadata rather than truncating evidence.
- Use paragraph/sentence boundaries and overlap to avoid splitting related content.
- Batch embeddings to bound request size.
- Validate PDF signatures and file size; file extensions alone are not trustworthy.
- Cache by document ID plus normalized question so repeated questions can skip embedding, vector search, and generation.
- Add source labels and conservative prompt instructions to make answers easier to inspect.

## Limitations

- Scanned/image-only PDFs need OCR; this app reports when no selectable text is extracted.
- Upstash Vector metadata limits should be checked against provider limits for unusually large chunks.
- The in-memory answer cache is per server process; use Redis for shared caching across multiple instances.
- PDF content is untrusted input. The model prompt treats it as evidence, not instructions, but this is not a complete prompt-injection defense.
