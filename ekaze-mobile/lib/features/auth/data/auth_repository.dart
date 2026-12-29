import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../core/network/api_exception.dart';

/// Result of the first login step: either signed in, or a 6-digit code was sent.
class LoginResult {
  LoginResult.signedIn(this.token, this.user)
      : tempToken = null,
        message = null;
  LoginResult.needsCode(this.tempToken, this.message)
      : token = null,
        user = null;

  final String? token;
  final Map<String, dynamic>? user;
  final String? tempToken;
  final String? message;

  bool get needsCode => tempToken != null;
}

class AuthRepository {
  AuthRepository(this._api);

  final ApiClient _api;

  Future<LoginResult> login(String phone, String password) async {
    try {
      final res = await _api.post('/auth/login', data: {'login': phone, 'password': password});
      return _parse(res);
    } on ApiException catch (e) {
      if (e.data?['payment_required'] == true) {
        throw ApiException('${e.message} Please pay on the Ekaze website, then sign in again.');
      }
      rethrow;
    }
  }

  Future<LoginResult> verifyCode(String tempToken, String code) async {
    final res = await _api.post('/auth/login/verify-mfa', data: {'temp_token': tempToken, 'code': code});
    return _parse(res);
  }

  Future<void> resendCode(String tempToken) => _api.post('/auth/login/resend-mfa', data: {'temp_token': tempToken});

  Future<void> setInitialPassword(String password) =>
      _api.post('/auth/set-initial-password', data: {'new_password': password, 'confirm_password': password});

  Future<Map<String, dynamic>> me() async {
    final res = await _api.get('/auth/me');
    return Map<String, dynamic>.from((res['user'] ?? res['data']) as Map);
  }

  /// Returns the new photo path.
  Future<String> uploadPhoto(String filePath) async {
    final form = FormData.fromMap({
      'photo': await MultipartFile.fromFile(filePath, filename: 'profile.jpg', contentType: DioMediaType('image', 'jpeg')),
    });
    final res = await _api.post('/auth/me/photo', data: form);
    return (res['data'] as Map)['profile_photo'].toString();
  }

  Future<void> logout() async {
    try {
      await _api.post('/auth/logout');
    } catch (_) {
      // signing out locally is enough
    }
  }

  LoginResult _parse(Map<String, dynamic> res) {
    if (res['requires_mfa'] == true && res['temp_token'] != null) {
      return LoginResult.needsCode(res['temp_token'] as String, res['message']?.toString());
    }
    final token = res['token'];
    final user = res['user'];
    if (token is String && user is Map) {
      return LoginResult.signedIn(token, Map<String, dynamic>.from(user));
    }
    throw ApiException(res['message']?.toString() ?? 'Login failed. Please try again.');
  }
}

final authRepositoryProvider = Provider<AuthRepository>((ref) => AuthRepository(ref.watch(apiClientProvider)));
