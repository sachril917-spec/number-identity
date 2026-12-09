import { createHmac } from 'node:crypto';

export function normalizeIdPhone(input) {
  const digits = String(input ?? '').replace(/[^0-9]/g, '');
  let normalized = digits;
  if (normalized.startsWith('0')) normalized = `62${normalized.slice(1)}`;
  if (!normalized.startsWith('62') || normalized.length < 10 || normalized.length > 15) {
    throw new Error('Nomor harus berupa nomor Indonesia yang valid.');
  }
  return `+${normalized}`;
}

export function hashPhone(phone) {
  const secret = process.env.PHONE_HASH_SECRET;
  if (!secret) throw new Error('PHONE_HASH_SECRET belum dikonfigurasi.');
  return createHmac('sha256', secret).update(phone).digest('hex');
}
