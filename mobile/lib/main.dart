import 'package:flutter/material.dart';
import 'screens/register_screen.dart';
void main() => runApp(const NumberIdentityApp());
class NumberIdentityApp extends StatelessWidget {
 const NumberIdentityApp({super.key});
 @override Widget build(BuildContext context)=>MaterialApp(title:'NUMBER IDENTITY',debugShowCheckedModeBanner:false,theme:ThemeData(colorScheme:ColorScheme.fromSeed(seedColor:const Color(0xFF2166D1)),useMaterial3:true),home:const RegisterScreen());
}
