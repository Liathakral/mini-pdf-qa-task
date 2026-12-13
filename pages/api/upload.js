import formidable from 'formidable'
import fs from 'fs/promises'
import pdf from 'pdf-parse'
import { v4 as uuidv4 } from 'uuid'
import { openai } from '../../utils/openai'
import { upsertVectors } from '../../utils/vector'
import { verifySession } from '../../utils/auth'
import { chunkText } from '../../utils/chunking'
import { isPdfUpload } from '../../utils/input'
import { answerCache } from '../../utils/answer-cache'

export const config = { api: { bodyParser: false } }

const MAX_FILE_SIZE = Number(process.env.MAX_PDF_SIZE_BYTES || 15 * 1024 * 1024)
const EMBEDDING_BATCH_SIZE = Number(process.env.EMBEDDING_BATCH_SIZE || 64)

function parseForm(req) {
  const form = formidable({ maxFiles: 1, maxFileSize: MAX_FILE_SIZE, allowEmptyFiles: false })
  return new Promise((resolve, reject) => {
    form.parse(req, (error, fields, files) => error ? reject(error) : resolve({ fields, files }))
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).end()
  }
  if (!verifySession(req)) return res.status(401).json({ error: 'Unauthorized' })

  let tempPath
  try {
    const { files } = await parseForm(req)
    const file = Array.isArray(files.file) ? files.file[0] : files.file
    if (!file) return res.status(400).json({ error: 'PDF file is required' })
    tempPath = file.filepath

    if (file.size > MAX_FILE_SIZE) return res.status(413).json({ error: 'PDF exceeds the 15 MB upload limit' })
    const buffer = await fs.readFile(tempPath)
    if (!isPdfUpload(file, buffer)) return res.status(400).json({ error: 'Uploaded file is not a valid PDF' })

    const parsed = await pdf(buffer)
    const extractedText = (parsed.text || '').trim()
    if (!extractedText) return res.status(400).json({ error: 'No selectable text found. Scanned PDFs require OCR.' })

    const chunks = chunkText(extractedText, Number(process.env.CHUNK_SIZE || 1200), Number(process.env.CHUNK_OVERLAP || 150))
    const docId = uuidv4()
    const vectors = []

    for (let start = 0; start < chunks.length; start += EMBEDDING_BATCH_SIZE) {
      const batch = chunks.slice(start, start + EMBEDDING_BATCH_SIZE)
      const embedded = await openai.embeddings.create({
        model: process.env.OPENAI_EMBED_MODEL || 'text-embedding-3-small',
        input: batch
      })
      for (const item of embedded.data) {
        const chunkIndex = start + item.index
        vectors.push({
          id: docId + '::' + chunkIndex,
          vector: item.embedding,
          // Store the complete chunk: truncating this to 300 chars silently discarded context.
          metadata: { docId, index: chunkIndex, text: chunks[chunkIndex] }
        })
      }
    }

    await upsertVectors(vectors)
    answerCache.clear()
    return res.status(200).json({ ok: true, docId, chunks: chunks.length, pages: parsed.numpages })
  } catch (error) {
    console.error('PDF upload error:', error)
    const status = error?.httpCode === 413 ? 413 : 500
    return res.status(status).json({ error: status === 413 ? 'PDF exceeds the upload size limit' : 'Unable to process this PDF' })
  } finally {
    if (tempPath) await fs.unlink(tempPath).catch(() => {})
  }
}
