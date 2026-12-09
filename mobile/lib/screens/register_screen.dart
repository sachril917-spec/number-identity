import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../core/app_config.dart';

class RegisterScreen extends StatefulWidget { const RegisterScreen({super.key}); @override State<RegisterScreen> createState()=>_RegisterScreenState(); }
class _RegisterScreenState extends State<RegisterScreen> {
 final email=TextEditingController(); final phone=TextEditingController(); bool consent=false; bool loading=false; String? message; bool failed=false;
 @override void dispose(){email.dispose();phone.dispose();super.dispose();}
 Future<void> submit() async {
  if(!consent){setState(()=>message='Setujui kebijakan privasi dan ketentuan terlebih dahulu.');return;}
  setState(()=>{loading=true,message=null,failed=false});
  try {
   final r=await http.post(Uri.parse('${AppConfig.apiBaseUrl}/v1/auth/register'),headers:{'Content-Type':'application/json'},body:jsonEncode({'email':email.text.trim(),'phone':phone.text.trim(),'consent':true}));
   final data=jsonDecode(r.body) as Map<String,dynamic>;
   if(r.statusCode>=400) throw Exception(data['message']??data['error']??'Pendaftaran gagal');
   setState(()=>message='Pendaftaran diterima. Status: MENUNGGU VERIFIKASI NOMOR DAN PERSETUJUAN ADMIN.');
  } catch(e){setState(()=>{message=e.toString().replaceFirst('Exception: ','');failed=true});}
  finally{if(mounted)setState(()=>loading=false);}
 }
 @override Widget build(BuildContext context)=>Scaffold(backgroundColor:const Color(0xFFF4F7FC),appBar:AppBar(title:const Text('NUMBER IDENTITY',style:TextStyle(fontWeight:FontWeight.bold))),body:ListView(padding:const EdgeInsets.all(20),children:[const SizedBox(height:18),const Text('Buat akun',style:TextStyle(fontSize:28,fontWeight:FontWeight.w800)),const SizedBox(height:8),const Text('Daftar menggunakan email dan nomor HP aktif. Akun akan diperiksa admin setelah verifikasi nomor tersedia.'),const SizedBox(height:22),Card(elevation:0,child:Padding(padding:const EdgeInsets.all(18),child:Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[const Text('EMAIL'),const SizedBox(height:6),TextField(controller:email,keyboardType:TextInputType.emailAddress,decoration:const InputDecoration(hintText:'nama@email.com',border:OutlineInputBorder())),const SizedBox(height:16),const Text('NOMOR HP AKTIF'),const SizedBox(height:6),TextField(controller:phone,keyboardType:TextInputType.phone,decoration:const InputDecoration(hintText:'08xxxxxxxxxx',border:OutlineInputBorder())),const SizedBox(height:12),CheckboxListTile(contentPadding:EdgeInsets.zero,value:consent,onChanged:(v)=>setState(()=>consent=v??false),title:const Text('Saya menyetujui ketentuan layanan dan kebijakan privasi.',style:TextStyle(fontSize:13))),FilledButton(onPressed:loading?null:submit,child:Text(loading?'Mengirim...':'DAFTAR')),if(message!=null)Padding(padding:const EdgeInsets.only(top:12),child:Text(message!,style:TextStyle(color:failed?Colors.red:Colors.green,fontWeight:FontWeight.w600)))]))),const SizedBox(height:16),const Text('Verifikasi KTP dilakukan melalui penyedia e-KYC resmi dengan persetujuan pengguna. NIK, alamat, dan foto KTP tidak ditampilkan kepada pencari nomor.',style:TextStyle(fontSize:12,color:Colors.black54))]));
}
