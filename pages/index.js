'use client'
import { useState } from 'react'
export default function Home() {
  const [docId, setDocId] = useState('')
  const [uploading, setUploading] = useState(false)
  const [asking, setAsking] = useState(false)
  const [question, setQuestion] = useState('')
  const [result, setResult] = useState(null)
  async function upload(e) {
    e.preventDefault()
    const form = e.currentTarget
    setUploading(true)
    setResult(null)
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: new FormData(form) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Upload failed')
      setDocId(data.docId)
      alert('PDF indexed successfully. ' + data.chunks + ' chunks created.')
    } catch (err) {
      alert(err.message)
    } finally {
      setUploading(false)
      form.reset()
    }
  }
  async function ask() {
    if (!docId || !question.trim() || asking) return
    setAsking(true)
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
      alert(err.message)
    } finally {
      setAsking(false)
    }
  }
  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/login'
  }
  return (
    <main style={{ maxWidth: 800, margin: '30px auto', padding: 20, fontFamily: 'system-ui' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Mini PDF Q&A</h1>
        <div><a href="/performance" style={{ marginRight: 16 }}>Performance lab</a><button onClick={logout}>Logout</button></div>
      </header>
      <section style={{ marginTop: 20 }}>
        <h3>1) Upload PDF</h3>
        <form onSubmit={upload}>
          <input name="file" type="file" accept="application/pdf" required />
          <button type="submit" disabled={uploading}>{uploading ? 'Indexing PDF...' : 'Upload PDF'}</button>
        </form>
        {docId && <p>Indexed document: <code>{docId}</code></p>}
      </section>
      <section style={{ marginTop: 20 }}>
        <h3>2) Ask a question</h3>
        <input value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') ask() }} placeholder="Ask about the PDF" style={{ width: '100%', padding: 10 }} />
        <button onClick={ask} disabled={!docId || !question.trim() || asking} style={{ marginTop: 8 }}>{asking ? 'Searching and answering...' : 'Ask'}</button>
        {result && <div style={{ marginTop: 12, padding: 16, border: '1px solid #ddd', borderRadius: 8 }}>
          <div style={{ whiteSpace: 'pre-wrap' }}>{result.answer}</div>
          {result.cached && <small style={{ display: 'block', marginTop: 10 }}>Returned from answer cache.</small>}
          {result.sources?.length > 0 && <div style={{ marginTop: 12 }}><strong>Retrieved passages</strong><ul>{result.sources.map(source => <li key={source.label}>{source.label} · chunk {source.chunkIndex}</li>)}</ul></div>}
        </div>}
      </section>
    </main>
  )
}
