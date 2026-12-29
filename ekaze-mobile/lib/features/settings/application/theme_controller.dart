import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../../auth/application/auth_controller.dart';

/// Light / dark / phone setting, saved on this phone for each signed-in person.
/// Login and the other sign-in screens always stay light.
class ThemeController extends Notifier<ThemeMode> {
  static const _storage = FlutterSecureStorage();

  int? _userId;

  String get _key => 'ekaze_theme_$_userId';

  @override
  ThemeMode build() {
    _userId = ref.watch(authControllerProvider.select((s) => s.user?.id));
    if (_userId != null) Future.microtask(_load);
    return ThemeMode.light;
  }

  Future<void> _load() async {
    final id = _userId;
    final saved = await _storage.read(key: _key);
    if (id != _userId) return;
    state = ThemeMode.values.firstWhere((m) => m.name == saved, orElse: () => ThemeMode.light);
  }

  Future<void> set(ThemeMode mode) async {
    state = mode;
    if (_userId != null) await _storage.write(key: _key, value: mode.name);
  }
}

final themeControllerProvider = NotifierProvider<ThemeController, ThemeMode>(ThemeController.new);
