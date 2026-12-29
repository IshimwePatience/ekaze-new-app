import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../core/network/api_exception.dart';
import '../data/app_user.dart';
import '../data/auth_repository.dart';

enum AuthStatus { unknown, signedOut, needsCode, needsPassword, signedIn }

class AuthState {
  const AuthState({required this.status, this.user, this.tempToken, this.codeMessage});

  final AuthStatus status;
  final AppUser? user;
  final String? tempToken;
  final String? codeMessage;

  static const unknown = AuthState(status: AuthStatus.unknown);
  static const signedOut = AuthState(status: AuthStatus.signedOut);
}

class AuthController extends Notifier<AuthState> {
  @override
  AuthState build() {
    ref.read(apiClientProvider).onUnauthorized = () => signOut();
    Future.microtask(_restore);
    return AuthState.unknown;
  }

  AuthRepository get _repo => ref.read(authRepositoryProvider);

  Future<void> _restore() async {
    final storage = ref.read(sessionStorageProvider);
    final token = await storage.readToken();
    if (token == null) {
      state = AuthState.signedOut;
      return;
    }
    final cached = await storage.readUser();
    try {
      final fresh = await _repo.me(); // also checks the token is still valid
      await storage.saveUser(fresh);
      _setUser(fresh);
    } on ApiException catch (e) {
      if (e.statusCode == 401 || e.statusCode == 404) {
        await storage.clear();
        state = AuthState.signedOut;
      } else if (cached != null) {
        _setUser(cached); // server busy: keep the user signed in, screens will retry
      } else {
        state = AuthState.signedOut;
      }
    }
  }

  void _setUser(Map<String, dynamic> json) {
    final user = AppUser.fromJson(json);
    state = AuthState(
      status: user.mustChangePassword ? AuthStatus.needsPassword : AuthStatus.signedIn,
      user: user,
    );
  }

  Future<void> _complete(LoginResult result) async {
    if (result.needsCode) {
      state = AuthState(status: AuthStatus.needsCode, tempToken: result.tempToken, codeMessage: result.message);
      return;
    }
    await ref.read(sessionStorageProvider).save(token: result.token!, user: result.user!);
    _setUser(result.user!);
  }

  /// Throws [ApiException] with the server message on failure.
  Future<void> login(String phone, String password) async => _complete(await _repo.login(phone, password));

  Future<void> verifyCode(String code) async => _complete(await _repo.verifyCode(state.tempToken!, code));

  Future<void> resendCode() => _repo.resendCode(state.tempToken!);

  Future<void> setPassword(String password) async {
    await _repo.setInitialPassword(password);
    final storage = ref.read(sessionStorageProvider);
    final user = await storage.readUser() ?? {};
    user['must_change_password'] = false;
    await storage.saveUser(user);
    _setUser(user);
  }

  Future<void> uploadPhoto(String filePath) async {
    final path = await _repo.uploadPhoto(filePath);
    final storage = ref.read(sessionStorageProvider);
    final user = await storage.readUser() ?? {};
    user['profile_photo'] = path;
    await storage.saveUser(user);
    _setUser(user);
  }

  void cancelCode() => state = AuthState.signedOut;

  Future<void> signOut() async {
    if (state.status == AuthStatus.signedOut) return;
    await _repo.logout();
    await ref.read(sessionStorageProvider).clear();
    state = AuthState.signedOut;
  }
}

final authControllerProvider = NotifierProvider<AuthController, AuthState>(AuthController.new);
