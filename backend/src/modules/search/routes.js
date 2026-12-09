import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../../config/db.js';
import { normalizeIdPhone, hashPhone } from './phone.js';
import { requireUser } from '../../middleware/auth.js';

const router = Router();
const bodySchema = z.object({ phone: z.string().min(8).max(24) });
const tagSchema = z.object({ phone: z.string().min(8).max(24), tag: z.string().trim().min(2).max(40) });

router.post('/', requireUser, async (req, res) => {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'INVALID_INPUT' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const account = await client.query(
      `SELECT a.registration_status,u.phone_verified_at,u.deleted_at
       FROM user_accounts a JOIN users u ON u.id=a.user_id WHERE u.id=$1 FOR UPDATE`, [req.user.id]
    );
    if (!account.rowCount || account.rows[0].registration_status !== 'approved' || !account.rows[0].phone_verified_at || account.rows[0].deleted_at) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'ACCOUNT_NOT_APPROVED', message: 'Akun harus terverifikasi dan disetujui admin.' });
    }
    const normalized = normalizeIdPhone(parsed.data.phone);
    const phoneHash = hashPhone(normalized);
    const premium = await client.query(
      `SELECT 1 FROM subscriptions s JOIN subscription_plans p ON p.id=s.plan_id
       WHERE s.user_id=$1 AND s.status='active' AND s.starts_at<=now() AND s.ends_at>now() AND p.code='premium' LIMIT 1`, [req.user.id]
    );
    if (!premium.rowCount) {
      const usage = await client.query(
        `SELECT count(*)::int AS used FROM search_events
         WHERE searcher_user_id=$1 AND created_at >= date_trunc('month', now())`, [req.user.id]
      );
      const used = usage.rows[0].used;
      if (used >= 2) {
        await client.query('ROLLBACK');
        return res.status(429).json({ error: 'FREE_SEARCH_LIMIT_REACHED', used, limit: 2, message: 'Kuota gratis 2 pencarian bulan ini telah habis. Aktifkan Premium untuk pencarian tanpa batas.' });
      }
    }
    await client.query('INSERT INTO search_events (searcher_user_id, phone_hash) VALUES ($1, $2)', [req.user.id, phoneHash]);
    const result = await client.query(
      `SELECT p.public_name, p.category, p.verification_status,
        COALESCE((SELECT json_agg(x.tag ORDER BY x.tag) FROM (
          SELECT tag, count(*) AS n FROM community_tags WHERE phone_hash=$1 AND status='approved' GROUP BY tag ORDER BY n DESC LIMIT 10
        ) x), '[]'::json) AS tags
       FROM phone_profiles p WHERE p.phone_hash=$1 AND p.discovery_opt_in=TRUE AND p.status='active' LIMIT 1`, [phoneHash]
    );
    const usedNow = await client.query(`SELECT count(*)::int AS used FROM search_events WHERE searcher_user_id=$1 AND created_at >= date_trunc('month',now())`, [req.user.id]);
    await client.query('COMMIT');
    const row = result.rows[0];
    return res.json({ found: Boolean(row), profile: row ? { name: row.public_name, category: row.category, verified: row.verification_status === 'verified', nameSource: 'owner_published_profile', tags: row.tags } : null, quota: premium.rowCount ? { plan: 'premium', unlimited: true } : { plan: 'free', used: usedNow.rows[0].used, limit: 2, remaining: Math.max(0, 2-usedNow.rows[0].used) }, privacy: 'Nama profil hanya ditampilkan jika pemilik mengaktifkan penemuan profil. NIK, foto KTP, dan alamat pribadi tidak pernah ditampilkan.' });
  } catch (e) {
    await client.query('ROLLBACK');
    return res.status(400).json({ error: 'SEARCH_FAILED', message: e.message });
  } finally { client.release(); }
});
export default router;


// Community tags are user-contributed, attributed internally, and held for admin moderation.
router.post('/tags', requireUser, async (req, res) => {
  const parsed = tagSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'INVALID_INPUT', message: 'Nomor atau tag tidak valid.' });
  const tag = parsed.data.tag.replace(/^#+/, '').replace(/\s+/g, ' ').trim();
  // Tags are short labels only; reject contact details, long digit strings and URL-like content.
  if (tag.length < 2 || tag.length > 30 || /https?:|www\.|@|\d{5,}/i.test(tag) || !/^[\p{L}\p{N} _-]+$/u.test(tag)) {
    return res.status(400).json({ error: 'TAG_NOT_ALLOWED', message: 'Tag hanya boleh berupa label singkat, bukan alamat, kontak, tautan, atau data pribadi.' });
  }
  try {
    const account = await pool.query(
      `SELECT a.registration_status,u.phone_verified_at,u.deleted_at FROM user_accounts a JOIN users u ON u.id=a.user_id WHERE u.id=$1`,
      [req.user.id]
    );
    if (!account.rowCount || account.rows[0].registration_status !== 'approved' || !account.rows[0].phone_verified_at || account.rows[0].deleted_at)
      return res.status(403).json({ error: 'ACCOUNT_NOT_APPROVED', message: 'Akun harus disetujui admin dan nomor HP harus terverifikasi.' });
    const normalized = normalizeIdPhone(parsed.data.phone);
    const phoneHash = hashPhone(normalized);
    const count = await pool.query(`SELECT count(*)::int AS n FROM community_tags WHERE reporter_user_id=$1 AND created_at >= date_trunc('day', now())`, [req.user.id]);
    if (count.rows[0].n >= 20) return res.status(429).json({ error: 'TAG_DAILY_LIMIT', message: 'Batas pengiriman tag harian tercapai.' });
    const result = await pool.query(
      `INSERT INTO community_tags(phone_hash,reporter_user_id,tag,status) VALUES($1,$2,$3,'pending')
       ON CONFLICT(phone_hash,reporter_user_id,tag) DO NOTHING RETURNING id,tag,status,created_at`,
      [phoneHash, req.user.id, tag]
    );
    if (!result.rowCount) return res.status(409).json({ error: 'TAG_ALREADY_SUBMITTED', message: 'Tag ini sudah pernah Anda kirim untuk nomor tersebut.' });
    await pool.query(`INSERT INTO audit_logs(actor_user_id,action,target_type,target_id) VALUES($1,'community_tag_submitted','phone_hash',$2)`, [req.user.id, phoneHash]);
    return res.status(201).json({ tag: result.rows[0], message: 'Tag dikirim dan akan tampil setelah disetujui moderator.' });
  } catch (e) {
    return res.status(400).json({ error: 'TAG_SUBMISSION_FAILED', message: e.message });
  }
});
