import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../../config/db.js';
import { normalizeIdPhone, hashPhone } from '../search/phone.js';

const router = Router();
const registerSchema = z.object({ email: z.string().email().max(254), phone: z.string().min(8).max(24), consent: z.literal(true) });

// Creates a pending application. Production OTP delivery must be connected before enabling approval.
router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'INVALID_INPUT', details: parsed.error.flatten() });
  try {
    const phone = normalizeIdPhone(parsed.data.phone);
    const phoneHash = hashPhone(phone);
    const result = await pool.query(
      `WITH new_user AS (
         INSERT INTO users(phone_hash) VALUES ($1) RETURNING id, phone_hash
       )
       INSERT INTO user_accounts(user_id,email,registration_status,terms_consent_at)
       SELECT id, lower($2), 'pending', now() FROM new_user
       RETURNING user_id,email,registration_status,created_at`,
      [phoneHash, parsed.data.email]
    );
    return res.status(201).json({ application: result.rows[0], message: 'Pendaftaran diterima. Verifikasi nomor dan persetujuan admin diperlukan sebelum akun aktif.' });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'EMAIL_OR_PHONE_ALREADY_REGISTERED' });
    return res.status(500).json({ error: 'REGISTRATION_FAILED' });
  }
});

router.post('/otp/request', (_req, res) => res.status(503).json({ error: 'OTP_PROVIDER_NOT_CONFIGURED', message: 'Hubungkan penyedia OTP resmi sebelum mengaktifkan verifikasi.' }));
router.post('/otp/verify', (_req, res) => res.status(503).json({ error: 'OTP_PROVIDER_NOT_CONFIGURED' }));
router.get('/status', async (req, res) => {
  const email = String(req.query.email || '').toLowerCase();
  if (!z.string().email().safeParse(email).success) return res.status(400).json({ error: 'INVALID_EMAIL' });
  const result = await pool.query(
    `SELECT a.email,a.registration_status,u.phone_verified_at
     FROM user_accounts a JOIN users u ON u.id=a.user_id WHERE a.email=$1`, [email]
  );
  if (!result.rowCount) return res.status(404).json({ error: 'APPLICATION_NOT_FOUND' });
  return res.json({ application: result.rows[0] });
});
export default router;
