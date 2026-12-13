import jwt from 'jsonwebtoken'
import { serialize } from 'cookie'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).end()
  }
  const { password } = req.body || {}
  const appPassword = process.env.APP_PASSWORD
  const secret = process.env.JWT_SECRET
  if (!appPassword || !secret || secret.length < 32) {
    return res.status(503).json({ error: 'Authentication is not configured securely' })
  }
  if (typeof password !== 'string' || password !== appPassword) {
    return res.status(401).json({ error: 'Invalid credentials' })
  }
  const token = jwt.sign({ ok: true }, secret, { expiresIn: '1d', algorithm: 'HS256' })
  res.setHeader('Set-Cookie', serialize('session', token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', path: '/', maxAge: 86400
  }))
  return res.status(200).json({ ok: true })
}
