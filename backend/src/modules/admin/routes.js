import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../../config/db.js';
import { requireUser, requireAdmin } from '../../middleware/auth.js';
const router = Router();
router.use(requireUser, requireAdmin);
router.get('/overview', async (_req, res) => {
  const [users,pending,profiles,reports,searches,payments] = await Promise.all([
    pool.query('SELECT count(*)::int AS count FROM users WHERE deleted_at IS NULL'),
    pool.query("SELECT count(*)::int AS count FROM user_accounts WHERE registration_status='pending'"),
    pool.query("SELECT count(*)::int AS count FROM phone_profiles WHERE status='active'"),
    pool.query("SELECT count(*)::int AS count FROM spam_reports WHERE status='pending'"),
    pool.query("SELECT count(*)::int AS count FROM search_events WHERE created_at >= now()-interval '24 hours'"),
    pool.query("SELECT count(*)::int AS count FROM payments WHERE status='pending'")
  ]);
  res.json({users:users.rows[0].count,pendingRegistrations:pending.rows[0].count,publicProfiles:profiles.rows[0].count,pendingReports:reports.rows[0].count,searches24h:searches.rows[0].count,pendingPayments:payments.rows[0].count});
});
router.get('/registrations', async (_req,res)=>{
 const r=await pool.query(`SELECT a.user_id,a.email,a.registration_status,a.created_at,u.phone_verified_at FROM user_accounts a JOIN users u ON u.id=a.user_id WHERE a.registration_status='pending' ORDER BY a.created_at`);
 res.json({applications:r.rows});
});
router.post('/registrations/:userId/decision', async (req,res)=>{
 const parsed=z.object({decision:z.enum(['approved','rejected'])}).safeParse(req.body);
 if(!parsed.success) return res.status(400).json({error:'INVALID_INPUT'});
 const r=await pool.query(`UPDATE user_accounts a SET registration_status=$1,approved_by=$2,approved_at=now() FROM users u WHERE a.user_id=u.id AND a.user_id=$3 AND ($1='rejected' OR u.phone_verified_at IS NOT NULL) RETURNING a.user_id,a.email,a.registration_status`,[parsed.data.decision,req.user.id,req.params.userId]);
 if(!r.rowCount) return res.status(409).json({error:'NOT_FOUND_OR_PHONE_NOT_VERIFIED'});
 await pool.query('INSERT INTO audit_logs(actor_user_id,action,target_type,target_id) VALUES($1,$2,$3,$4)',[req.user.id,'registration_'+parsed.data.decision,'user',req.params.userId]);
 res.json({application:r.rows[0]});
});

router.get('/payments', async (_req,res)=>{
 const r=await pool.query(`SELECT p.id,p.user_id,a.email,p.amount_idr,p.provider,p.status,p.created_at FROM payments p JOIN user_accounts a ON a.user_id=p.user_id WHERE p.status IN ('pending','review_required') ORDER BY p.created_at`);
 res.json({payments:r.rows});
});
router.post('/payments/:paymentId/confirm', async(req,res)=>{
 const client=await pool.connect();
 try {
  await client.query('BEGIN');
  const p=await client.query(`SELECT p.*,s.duration_days FROM payments p JOIN subscription_plans s ON s.id=p.plan_id WHERE p.id=$1 FOR UPDATE`,[req.params.paymentId]);
  if(!p.rowCount || p.rows[0].status!=='pending') { await client.query('ROLLBACK'); return res.status(409).json({error:'PAYMENT_NOT_PENDING'}); }
  const payment=p.rows[0];
  await client.query("UPDATE payments SET status='paid',paid_at=now() WHERE id=$1",[payment.id]);
  await client.query(`INSERT INTO subscriptions(user_id,plan_id,payment_id,starts_at,ends_at,status) VALUES($1,$2,$3,now(),now()+($4::text||' days')::interval,'active')`,[payment.user_id,payment.plan_id,payment.id,payment.duration_days]);
  await client.query('INSERT INTO audit_logs(actor_user_id,action,target_type,target_id) VALUES($1,$2,$3,$4)',[req.user.id,'payment_confirmed','payment',payment.id]);
  await client.query('COMMIT'); res.json({activated:true,userId:payment.user_id,plan:'premium',durationDays:payment.duration_days});
 } catch(e) { await client.query('ROLLBACK'); res.status(500).json({error:'PAYMENT_CONFIRM_FAILED'}); } finally { client.release(); }
});
router.patch('/plans/premium', async (req,res)=>{
 const parsed=z.object({priceIdr:z.number().int().min(1000).max(10000000),durationDays:z.number().int().min(1).max(365),active:z.boolean().optional()}).safeParse(req.body);
 if(!parsed.success) return res.status(400).json({error:'INVALID_INPUT'});
 const r=await pool.query(`UPDATE subscription_plans SET price_idr=$1,duration_days=$2,active=COALESCE($3,active),updated_at=now() WHERE code='premium' RETURNING code,name,price_idr,duration_days,active`,[parsed.data.priceIdr,parsed.data.durationDays,parsed.data.active ?? null]);
 res.json({plan:r.rows[0]});
});
router.patch('/payment-settings', async(req,res)=>{
 const parsed=z.object({bankName:z.string().max(80).nullable(),accountName:z.string().max(100).nullable(),accountNumber:z.string().max(40).nullable()}).safeParse(req.body);
 if(!parsed.success) return res.status(400).json({error:'INVALID_INPUT'});
 await pool.query(`INSERT INTO payment_public_settings(id,name,account_name,account_number_public,updated_by) VALUES(1,$1,$2,$3,$4) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,account_name=EXCLUDED.account_name,account_number_public=EXCLUDED.account_number_public,updated_by=EXCLUDED.updated_by,updated_at=now()`,[parsed.data.bankName,parsed.data.accountName,parsed.data.accountNumber,req.user.id]);
 res.json({saved:true});
});
export default router;


// Community tag moderation queue. Only approved tags appear in public search results.
router.get('/community-tags', async (_req, res) => {
 const r = await pool.query(`SELECT t.id,t.tag,t.status,t.created_at, t.phone_hash FROM community_tags t WHERE t.status='pending' ORDER BY t.created_at ASC LIMIT 300`);
 res.json({tags:r.rows});
});
router.post('/community-tags/:tagId/decision', async (req,res) => {
 const parsed=z.object({decision:z.enum(['approved','rejected'])}).safeParse(req.body);
 if(!parsed.success) return res.status(400).json({error:'INVALID_INPUT'});
 const r=await pool.query(`UPDATE community_tags SET status=$1 WHERE id=$2 AND status='pending' RETURNING id,tag,status`,[parsed.data.decision,req.params.tagId]);
 if(!r.rowCount) return res.status(404).json({error:'TAG_NOT_FOUND_OR_ALREADY_REVIEWED'});
 await pool.query('INSERT INTO audit_logs(actor_user_id,action,target_type,target_id) VALUES($1,$2,$3,$4)',[req.user.id,'community_tag_'+parsed.data.decision,'community_tag',req.params.tagId]);
 res.json({tag:r.rows[0]});
});
