import { jwtVerify } from 'jose';

export async function requireUser(req, res, next) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).json({ error: 'AUTH_REQUIRED' });
    const key = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, key);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch { return res.status(401).json({ error: 'INVALID_TOKEN' }); }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'ADMIN_ONLY' });
  next();
}
