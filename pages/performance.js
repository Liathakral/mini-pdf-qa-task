import Head from 'next/head'
import fs from 'fs'
import path from 'path'

export async function getStaticProps() {
  const file = path.join(process.cwd(), 'performance', 'results.json')
  let report = null
  try { report = JSON.parse(fs.readFileSync(file, 'utf8')) } catch {}
  return { props: { report } }
}

export default function Performance({ report }) {
  return (
    <main style={{ maxWidth: 900, margin: '40px auto', padding: 24, fontFamily: 'system-ui' }}>
      <Head><title>PDF Q&A Performance Lab</title></Head>
      <p><a href="/">← Back to PDF Q&A</a></p>
      <h1>PDF Q&A Performance Lab</h1>
      <p>Compare the original fixed-character chunking baseline with sentence/paragraph-aware chunking.</p>
      {!report ? (
        <section style={{ padding: 20, border: '1px solid #ddd', borderRadius: 12 }}>
          <h2>Benchmark not generated yet</h2>
          <p>Run <code>npm run benchmark</code> to generate performance/results.json, then rebuild the app.</p>
        </section>
      ) : (
        <>
          <p><strong>Evaluation questions:</strong> {report.evaluationQuestions} · <strong>Corpus documents:</strong> {report.corpusDocuments}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 16 }}>
            {[['Baseline', report.baseline], ['Improved', report.improved]].map(([label, item]) => (
              <section key={label} style={{ border: '1px solid #ddd', borderRadius: 12, padding: 20 }}>
                <h2>{label}</h2><p>{item.method}</p>
                <p><strong style={{ fontSize: 32 }}>{item.retrievalRecallAt2Percent}%</strong> recall@2</p>
                <p>{item.chunks} chunks · {item.totalMs} ms / {report.runs} local runs</p>
              </section>
            ))}
          </div>
          <p style={{ color: '#8a5a00' }}>{report.disclaimer}</p>
          <small>Generated: {report.generatedAt}</small>
        </>
      )}
      <h2>What changed and why?</h2>
      <ol>
        <li>Baseline slices text at fixed character offsets, which can split sentences and mix topics.</li>
        <li>Improved chunking prefers paragraph and sentence boundaries and retains a configurable overlap.</li>
        <li>The benchmark uses the same fixed corpus and questions for both approaches.</li>
      </ol>
      <p>Local proxy metrics isolate chunk/retrieval behavior. Real answer quality must additionally be evaluated against human-reviewed PDF question/answer pairs with the same model and prompts.</p>
    </main>
  )
}
