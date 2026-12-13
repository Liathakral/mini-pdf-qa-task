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
    setUploading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: new FormData(form) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Upload failed')
      setDocId(data.docId)
      setFileName(data.fileName || form.file.files[0]?.name || 'Your PDF')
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
        <title>Mini PDF Q&A — Chat with your research</title>
        <meta name="description" content="Upload a research paper and ask questions about it." />
      </Head>
      <main className="app-shell">
        <header className="topbar">
          <a className="brand" href="/" aria-label="Mini PDF Q&A home">
            <span className="brand-mark">P</span>
            <span>mini<span className="brand-muted">PDF</span></span>
          </a>
          <nav><a className="nav-link" href="/performance">Performance lab <span aria-hidden="true">↗</span></a></nav>
        </header>

        <section className="hero">
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR PAPERS, IN CONVERSATION</div>
          <h1>Understand your PDFs.<br /><span>Ask better questions.</span></h1>
          <p className="hero-copy">Upload a research paper, report, or document. Get clear answers grounded in the text, with sources you can check.</p>
        </section>

        <section className="workspace" aria-label="PDF question answering">
          <div className="step-heading"><span className="step-number">01</span><div><h2>Add your document</h2><p>Start with a text-based PDF, up to 15 MB.</p></div></div>
          <form className="upload-card" onSubmit={upload}>
            <div className="upload-icon" aria-hidden="true">↑</div>
            <label className="upload-label" htmlFor="pdf-file">Choose a PDF to upload</label>
            <p className="upload-hint">Your document is processed and indexed for search.</p>
            <input id="pdf-file" name="file" type="file" accept="application/pdf,.pdf" required />
            <button className="primary-button upload-button" type="submit" disabled={uploading}>
              {uploading ? <><span className="spinner" /> Indexing document…</> : 'Upload and prepare PDF'}
            </button>
          </form>

          {docId && <div className="document-chip"><span className="pdf-badge">PDF</span><div><strong>{fileName}</strong><small>Ready to answer questions · document indexed</small></div><span className="ready-dot" /></div>}

          <div className="step-heading question-heading"><span className="step-number">02</span><div><h2>Ask your document</h2><p>Ask a question and get an answer with supporting passages.</p></div></div>
          <div className="question-card">
            <textarea value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask() } }} placeholder={docId ? 'What is the main finding of this paper?' : 'Upload a PDF first to start asking questions…'} disabled={!docId || asking} rows={3} />
            <div className="question-footer"><span>Press Enter to ask · Shift + Enter for a new line</span><button className="primary-button ask-button" onClick={ask} disabled={!docId || !question.trim() || asking}>{asking ? <><span className="spinner" /> Thinking…</> : <>Ask question <span aria-hidden="true">→</span></>}</button></div>
          </div>

          {error && <div className="error-message" role="alert">{error}</div>}
          {result && <section className="answer-card" aria-live="polite">
            <div className="answer-topline"><span className="answer-label">ANSWER</span>{result.cached && <span className="cache-label">Instant · cached</span>}</div>
            <div className="answer-text">{result.answer}</div>
            {result.sources?.length > 0 && <div className="sources"><h3>Retrieved passages</h3><div className="source-list">{result.sources.map(source => <div className="source-item" key={source.label}><span>{source.label}</span><small>Chunk {source.chunkIndex}</small></div>)}</div></div>}
          </section>}
        </section>
        <footer className="footer"><span>Mini PDF Q&A</span><span>Answers grounded in your document.</span></footer>
      </main>
    </>
  )
}
