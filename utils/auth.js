import jwt from 'jsonwebtoken'
import { parse } from 'cookie'

export function verifySession(req) {
  try {
    const secret = process.env.JWT_SECRET
    if (!secret || secret.length < 32) return false
    const cookies = parse(req.headers.cookie || '')
    if (!cookies.session) return false
    jwt.verify(cookies.session, secret, { algorithms: ['HS256'] })
    return true
  } catch {
    return false
  }
}
