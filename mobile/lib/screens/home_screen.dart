import 'package:flutter/material.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _phone = TextEditingController();
  bool _loading = false;
  String? _message;

  @override
  void dispose() { _phone.dispose(); super.dispose(); }

  Future<void> _search() async {
    final value = _phone.text.trim();
    if (value.length < 8) { setState(() => _message = 'Masukkan nomor HP yang valid.'); return; }
    // Authentication is intentionally not mocked. Connect the OTP flow before enabling live search.
    setState(() { _loading = false; _message = 'Login OTP diperlukan sebelum pencarian. Hubungkan penyedia OTP resmi terlebih dahulu.'; });
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: const Color(0xFFF5F7FB),
    appBar: AppBar(title: const Text('NUMBER IDENTITY', style: TextStyle(fontWeight: FontWeight.bold)), centerTitle: false),
    body: ListView(padding: const EdgeInsets.all(20), children: [
      const SizedBox(height: 18),
      const Text('Kenali nomor dengan lebih aman.', style: TextStyle(fontSize: 25, fontWeight: FontWeight.w800)),
      const SizedBox(height: 8),
      const Text('Cari profil publik yang disetujui pemilik nomor dan periksa reputasi komunitas.'),
      const SizedBox(height: 24),
      Card(elevation: 0, child: Padding(padding: const EdgeInsets.all(18), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const Text('PENCARIAN NOMOR', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, letterSpacing: 1)),
        const SizedBox(height: 12),
        TextField(controller: _phone, keyboardType: TextInputType.phone, decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Masukkan nomor HP', border: OutlineInputBorder())),
        const SizedBox(height: 12),
        FilledButton.icon(onPressed: _loading ? null : _search, icon: const Icon(Icons.search), label: const Text('CARI NOMOR')),
        if (_message != null) ...[const SizedBox(height: 12), Text(_message!, style: const TextStyle(color: Colors.deepOrange))]
      ]))),
      const SizedBox(height: 20),
      const _FeatureTile(icon: Icons.verified_user_outlined, title: 'Verifikasi identitas', subtitle: 'Lihat status verifikasi, bukan NIK atau foto KTP.'),
      const _FeatureTile(icon: Icons.groups_outlined, title: 'Database komunitas', subtitle: 'Label komunitas yang dimoderasi.'),
      const _FeatureTile(icon: Icons.report_gmailerrorred_outlined, title: 'Laporan nomor', subtitle: 'Bantu komunitas mengenali spam dan dugaan penipuan.'),
      const SizedBox(height: 16),
      const Text('Privasi adalah prioritas. Identitas resmi dan data KTP tidak ditampilkan melalui pencarian nomor.', style: TextStyle(fontSize: 12, color: Colors.black54)),
    ]),
  );
}

class _FeatureTile extends StatelessWidget {
  const _FeatureTile({required this.icon, required this.title, required this.subtitle});
  final IconData icon; final String title; final String subtitle;
  @override
  Widget build(BuildContext context) => Card(elevation: 0, child: ListTile(leading: Icon(icon, color: const Color(0xFF2166D1)), title: Text(title, style: const TextStyle(fontWeight: FontWeight.bold)), subtitle: Text(subtitle)));
}
