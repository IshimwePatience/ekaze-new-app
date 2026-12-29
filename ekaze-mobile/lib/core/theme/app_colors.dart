import 'package:flutter/material.dart';

/// Ekaze brand colors (same blue as the web app).
/// [dark] is switched on only inside the signed-in app when the person picks the dark theme;
/// login and the other sign-in screens always use the light colors.
class AppColors {
  AppColors._();

  static bool dark = false;

  static Color _p(int light, int night) => Color(dark ? night : light);

  static const Color primary = Color(0xFF2478B8);
  static const Color primaryDark = Color(0xFF1B6296);
  static Color get primarySoft => _p(0xFFE8F1F9, 0xFF16293A);

  static Color get text => _p(0xFF1F1F1F, 0xFFF2F2F2);
  static Color get textMuted => _p(0xFF6B7280, 0xFFA1A1AA);
  static Color get textFaint => _p(0xFF9CA3AF, 0xFF71717A);
  static Color get divider => _p(0xFFE5E7EB, 0xFF2C2C2E);
  static Color get surface => _p(0xFFFFFFFF, 0xFF1A1A1A);
  static Color get surfaceMuted => _p(0xFFF2F3F5, 0xFF262626);
  static Color get disabled => _p(0xFFF2F2F2, 0xFF2A2A2A);

  /// Page background behind the white sheets (the "sand" of the car headers).
  static Color get sand => _p(0xFFF6F5F1, 0xFF0E0E0E);

  /// Round buttons on the top bar (menu, search).
  static Color get chip => _p(0xFFF2F3F5, 0xFF2A2A2A);

  static Color get green => _p(0xFF15803D, 0xFF4ADE80);
  static Color get greenSoft => _p(0xFFE8F5EC, 0xFF14291C);
  static Color get red => _p(0xFFDC2626, 0xFFF87171);
  static Color get redSoft => _p(0xFFFDECEC, 0xFF3A1A1A);
  static const Color amber = Color(0xFFF5B000);
  static Color get amberSoft => _p(0xFFFFF4D6, 0xFF3A3012);
}
