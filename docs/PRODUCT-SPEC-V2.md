# NUMBER IDENTITY — Product Specification v2.0

## Product goal
A public Android caller-identification and community reputation app. Search results are based on voluntarily published profiles and moderated community contributions. The app is not a KTP lookup service.

## Registration and approval
1. User enters email and active mobile number.
2. Verify email and phone using real OTP providers.
3. Create account with `registration_status=pending`.
4. Admin reviews and approves/rejects in the admin dashboard. Admin approval must not be represented as identity verification.
5. Optional/required identity assurance is performed by a contracted lawful e-KYC provider, with explicit informed consent. Store only provider reference, status, consent timestamp and minimal audit metadata. Never store KTP image, raw NIK, face template or home address in the searchable app database.
6. A profile appears in public search only after owner explicitly opts in to discovery and chooses which display name to publish.

## Search allowance
- Free plan: exactly 2 successful searches per calendar month (Asia/Jakarta), not 3. Failed validation requests do not consume a search. Define repeat-search counting policy before launch; recommended: every successful lookup counts.
- Premium: unlimited successful searches while subscription is active.
- Enforce quota on the backend in a database transaction; never trust a client-side counter.
- Premium default: Rp12,000 for 30 days. Admin may change price and duration for future purchases. Existing paid subscriptions retain their purchased end date.

## Premium payment
- Admin configures bank/payment channel settings in a restricted dashboard.
- For genuinely automatic activation after transfer, use a licensed payment gateway supporting bank transfer virtual accounts and/or dynamic QRIS with signed server webhooks. A static bank transfer to an account number cannot be reliably auto-confirmed without a bank/gateway integration.
- Flow: create pending payment -> provider checkout/VA/QRIS -> verify signed webhook server-side -> mark payment paid idempotently -> create subscription -> refresh entitlement.
- Never activate premium from a screenshot, client callback, or user-submitted claim. If manual transfer is offered, label it manual and require admin reconciliation.

## Community tags and reports
- A signed-in user may submit a short tag against a number. Tags are private/pending until moderation and aggregation thresholds are met.
- Provide report, appeal, correction and removal workflows. Do not expose individual reporters.
- Prevent defamatory labels, doxxing, harassment, bulk scraping and search enumeration. Add rate limits, abuse detection and moderation queue.
- Do not import Getcontact data absent a written license/API authorization and lawful basis. Users may contribute their own observations subject to moderation and terms.

## Search result visibility
- Show owner-published display name only when discovery opt-in is active.
- Show a generic verified badge only when e-KYC provider confirms verification and owner consents to badge display.
- Never show NIK, KTP photo, residential address, date of birth, raw e-KYC response or private account email/phone metadata.
- Community tags are explicitly marked as community-submitted, not legal identity.

## Admin dashboard
- Pending account approvals and rejection reasons.
- User suspension/deletion and consent status.
- Tag/report moderation, appeals and audit log.
- Plans, price, duration, free quota and premium entitlement settings.
- Bank/payment channel configuration; secrets encrypted and restricted.
- Payment reconciliation, webhook status and subscription history.
- Search/abuse monitoring and data export/deletion requests.
- Admin MFA, role-based access control and immutable audit records.

## Legal and security launch gates
- Indonesian PDP Law compliance review, privacy notice, explicit consent, retention schedule, data-subject rights and processor agreements.
- e-KYC provider contract and documented lawful basis; provider handles KTP documents.
- Payment provider contract and webhook signature verification.
- Security review, penetration testing, incident response and breach process.
- Do not launch KTP-based processing or public identity display until legal/privacy review is complete.

## Keputusan final pengguna — 9 Desember 2026
- Display identitas: hanya nama profil yang disetujui pemilik, ditambah lencana identitas terverifikasi. Tidak ada NIK/foto KTP/alamat pada hasil pencarian.
- Pendaftaran: seluruh akun menunggu persetujuan admin; persetujuan mensyaratkan verifikasi nomor aktif.
- Premium: Rp12.000 selama 30 hari; free mendapat 2 pencarian per bulan kalender; premium tidak dibatasi.
- Admin: persetujuan pendaftaran, konfigurasi harga/durasi, rekening pembayaran publik, dan konfirmasi pembayaran manual.
- Otomatisasi pembayaran memerlukan payment gateway + webhook bertanda tangan. Transfer manual tidak dapat dideteksi otomatis hanya dari nomor rekening.


## Addendum v2.1 — pencarian nomor dan tag komunitas (tambahan, fitur lama tetap)
- Pendaftaran pengguna tetap hanya meminta email dan nomor HP aktif. Tidak ada kolom upload KTP pada formulir pendaftaran dasar.
- Semua akun tetap menunggu verifikasi nomor aktif dan persetujuan admin sebelum dapat mencari atau mengirim tag.
- Pencarian mengembalikan nama profil yang dipilih dan dipublikasikan sendiri oleh pemilik nomor, kategori, badge verifikasi (bila ada verifikasi resmi dan persetujuan), serta tag komunitas yang sudah disetujui admin.
- Pengguna yang akunnya disetujui dapat mengirim tag singkat untuk nomor. Tag berstatus pending sampai admin menyetujui; tag ditolak tidak muncul pada hasil pencarian.
- Tag tidak boleh berisi NIK, alamat, nomor kontak, tautan, atau data pribadi. Batasi 20 kiriman tag per pengguna per hari; moderasi, koreksi, banding dan penghapusan tersedia.
- Admin mendapat menu Moderasi Tag Komunitas untuk menyetujui/menolak tag.
- Sumber nama hasil pencarian adalah profil yang dipublikasikan pemilik. Nama KTP dari data registrasi kartu SIM operator seluler tidak dapat diakses aplikasi pihak ketiga tanpa kerja sama resmi, dasar hukum dan izin yang sah.
- Data Getcontact tidak disalin atau di-scrape. Integrasi hanya dapat dilakukan melalui API/lisensi resmi bila tersedia; pengguna tetap dapat mengirim tag komunitas sendiri.
- NIK, foto KTP, alamat, dan identitas pelanggan operator tidak pernah ditampilkan pada hasil pencarian.
