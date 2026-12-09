import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../../config/db.js';
import { requireUser } from '../../middleware/auth.js';
const router = Router();
router.get('/plans', async (_req,res) => {
  const r = await pool.query("SELECT code,name,price_idr,duration_days,monthly_search_limit FROM subscription_plans WHERE active=TRUE ORDER BY price_idr");
  res.json({ plans:r.rows });
});
router.get('/settings', async (_req,res) => {
  const r = await pool.query(`SELECT s.name AS bank_name,s.account_name,s.account_number_public AS account_number,p.price_idr,p.duration_days FROM payment_public_settings s CROSS JOIN subscription_plans p WHERE s.id=1 AND p.code='premium' AND p.active=TRUE`);
  res.json({ payment:r.rows[0] || null });
});
router.post('/create', requireUser, async (req,res) => {
  const parsed=z.object({ provider:z.enum(['gateway','manual_transfer']) }).safeParse(req.body);
  if(!parsed.success) return res.status(400).json({error:'INVALID_INPUT'});
  const plan=await pool.query("SELECT id,price_idr FROM subscription_plans WHERE code='premium' AND active=TRUE");
  if(!plan.rowCount) return res.status(503).json({error:'PLAN_UNAVAILABLE'});
  const p=plan.rows[0];
  const payment=await pool.query(`INSERT INTO payments(user_id,plan_id,amount_idr,provider,status) VALUES($1,$2,$3,$4,'pending') RETURNING id,amount_idr,status,created_at`,[req.user.id,p.id,p.price_idr,parsed.data.provider]);
  res.status(201).json({payment:payment.rows[0],message:parsed.data.provider==='gateway'?'Halaman pembayaran gateway tersedia setelah integrasi provider diaktifkan.':'Transfer sesuai instruksi admin; aktivasi menunggu verifikasi pembayaran.'});
});
export default router;
