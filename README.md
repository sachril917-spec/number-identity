# NUMBER IDENTITY — Starter v2.0

Public Android caller-identification app with opt-in public profiles, community tags, moderated spam reports, account approval, free/premium quota and payment subscriptions.

## Privacy boundary
This is **not** a public KTP/NIK lookup service. KTP/e-KYC is used only for consent-based identity assurance through a contracted provider. Store only an opaque provider reference, verification status and consent/audit metadata. Never expose or store searchable KTP images, NIK, home addresses or raw e-KYC payloads. A verified badge does not mean the community tags are legally verified.

## Business rules
- Registration: email + active phone; both verified by OTP; account starts pending and requires admin approval by default.
- Free: 2 successful searches per calendar month (Asia/Jakarta), enforced by backend.
- Premium: unlimited searches while active.
- Default premium: Rp12,000 / 30 days; admin-configurable for new purchases.
- Automatic bank-transfer activation requires a payment gateway/bank integration with signed webhooks (e.g. virtual account or dynamic QRIS). Static manual transfer cannot safely be auto-confirmed without bank data integration.

## Repository
- `mobile/`: Flutter Android starter.
- `backend/`: Express API starter.
- `database/schema.sql`: PostgreSQL schema including account approvals, plans, payments and subscriptions.
- `admin/`: React dashboard starter.
- `docs/PRODUCT-SPEC-V2.md`: complete v2 product and operational rules.
- `docs/API.md`: API outline.

## Local backend
1. Use Node.js 20+ and PostgreSQL 15+.
2. Create a database and run `database/schema.sql`.
3. Copy `backend/.env.example` to `backend/.env`, set strong secrets and database credentials.
4. `cd backend && npm install && npm run dev`.

OTP, e-KYC and payment provider adapters are not live integrations in this starter. Obtain provider contracts/credentials and complete privacy/security review before accepting real users or payments. Never deploy development secrets or activate subscriptions from client-side claims.

## Flutter
Install Flutter stable; from `mobile/` run `flutter pub get` and `flutter run`. Configure `API_BASE_URL` in `mobile/lib/core/app_config.dart`.

## Admin
`cd admin && npm install && npm run dev`. Production requires secure admin login, MFA, role-based access and server-side authorization. Do not hardcode admin credentials or tokens in the web app.

## V2.0 keputusan produk
- Nama publik hanya nama profil pilihan pengguna; pencarian menampilkan lencana `verified` setelah e-KYC provider mengonfirmasi identitas. NIK, foto KTP, tanggal lahir, dan alamat tidak disediakan oleh API pencarian.
- Semua pendaftaran berstatus `pending`; admin hanya dapat menyetujui setelah nomor terverifikasi.
- Free: maksimal 2 pencarian berhasil per bulan kalender. Premium: Rp12.000 / 30 hari, tanpa batas pencarian.
- Admin dapat mengatur harga, durasi, rekening transfer publik, menyetujui pendaftaran, dan mengonfirmasi transfer manual.

## Menjalankan backend
1. Buat database PostgreSQL dan jalankan `psql -d number_identity -f database/schema.sql`.
2. Salin `backend/.env.example` menjadi `backend/.env`, isi kredensial DB, JWT secret acak yang panjang, dan CORS origin.
3. `cd backend && npm install && npm run dev`.
4. Buat akun admin secara aman melalui prosedur provisioning internal; jangan membuat endpoint publik untuk menaikkan role menjadi admin.

## Status integrasi yang belum aktif
OTP, email verification, login/JWT issuance, penyedia e-KYC, payment gateway/webhook, dan provisioning akun admin belum dikonfigurasi. Endpoint pendaftaran saat ini hanya membuat aplikasi pending; nomor belum dianggap terverifikasi dan admin tidak dapat menyetujui sampai kolom `phone_verified_at` diisi oleh callback provider yang tervalidasi. Konfirmasi transfer dari dashboard adalah tindakan manual admin setelah memeriksa dana masuk.


## Addendum v2.1 — requested additions
- Registration remains email + active phone number only; admin approval remains required.
- Search results can show owner-published profile name, verification badge, and admin-approved community tags.
- Users with approved accounts can submit short tags for moderation. Admin can approve/reject tags in the dashboard.
- Existing free quota, Premium price/duration, payment settings, registration approval and other modules are retained.
- Carrier KTP registration records and Getcontact data are not accessible by default; no scraping/import is implemented. Any future integration requires lawful written authorization and a provider contract.
