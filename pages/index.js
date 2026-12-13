'use client'
import { useState } from 'react'
import Head from 'next/head'

export default function Home() {
  const [docId, setDocId] = useState('')
  const [fileName, setFileName] = useState('')
  const [uploading, setUploading] = useState(false)
  const [asking, setAsking] = useState(false)
  const [question, setQuestion] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function upload(e) {
    e.preventDefault()
    const form = e.currentTarget
    const selectedFile = form.elements.file.files[0]
    if (!selectedFile) return
    setUploading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: new FormData(form) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Upload failed')
      setDocId(data.docId)
      setFileName(data.fileName || selectedFile.name)
      setQuestion('')
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
      form.reset()
    }
  }

  async function ask() {
    if (!docId || !question.trim() || asking) return
    setAsking(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ docId, question })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Ask failed')
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setAsking(false)
    }
  }

  return (
    <>
      <Head>
        <title>Mini PDF Q&A</title>
        <meta name="description" content="Upload a PDF and ask questions about its contents." />
      </Head>
      <main className="page-wrap">
        <section className="app-panel">
          <header className="app-header">
            <h1>Mini PDF Q&amp;A</h1>
            <a href="/performance" className="performance-link">Performance lab</a>
          </header>

          <div className="workflow-grid">
            <section className="workflow-card">
              <h2>1) Upload PDF</h2>
              <form onSubmit={upload}>
                <div className="file-row">
                  <label className="file-picker" htmlFor="pdf-file">Choose file</label>
                  <input id="pdf-file" name="file" type="file" accept="application/pdf,.pdf" required />
                </div>
                <button className="action-button" type="submit" disabled={uploading}>
                  {uploading ? 'Uploading…' : 'Upload'}
                </button>
              </form>
              {docId && <p className="file-status"><span className="status-dot" /> {fileName} indexed</p>}
            </section>

            <section className="workflow-card">
              <h2>2) Ask</h2>
              <textarea
                value={question}
                onChange={e => setQuestion(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask() } }}
                placeholder={docId ? 'Ask about your PDF…' : 'Upload a PDF first…'}
                disabled={!docId || asking}
                rows={3}
              />
              <button className="action-button" onClick={ask} disabled={!docId || !question.trim() || asking}>
                {asking ? 'Thinking…' : 'Ask'}
              </button>
            </section>
          </div>

          {error && <p className="error-message" role="alert">{error}</p>}
          {result && <section className="answer-panel" aria-live="polite">
            <div className="answer-heading">Answer {result.cached && <span>· cached</span>}</div>
            <div className="answer-text">{result.answer}</div>
            {result.sources?.length > 0 && <div className="source-list"><strong>Sources:</strong> {result.sources.map(source => source.label + ' (chunk ' + source.chunkIndex + ')').join(' · ')}</div>}
          </section>}
          <footer className="app-footer">
            <span>{docId ? 'Document ready' : 'Upload a PDF to get started'}</span>
            <span>PDF Q&amp;A</span>
          </footer>
        </section>
      </main>
    </>
  )
}
