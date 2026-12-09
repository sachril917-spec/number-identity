import 'dart:convert';
import 'package:http/http.dart' as http;
import '../core/app_config.dart';

class ApiService {
  Future<Map<String, dynamic>> searchNumber(String phone, String token) async {
    final response = await http.post(
      Uri.parse('${AppConfig.apiBaseUrl}/v1/search'),
      headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer $token'},
      body: jsonEncode({'phone': phone}),
    );
    final body = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode >= 400) {
      throw Exception(body['error'] ?? 'Pencarian gagal');
    }
    return body;
  }
}
