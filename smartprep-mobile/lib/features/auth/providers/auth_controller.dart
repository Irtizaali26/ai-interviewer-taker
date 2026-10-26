import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_web_auth_2/flutter_web_auth_2.dart';

import '../../../core/api/api_client.dart';
import '../../../core/config/env.dart';
import '../../../core/providers.dart';
import '../data/user.dart';

/// The signed-in user (null when logged out).
///
/// On start-up it restores the saved token and loads the user with /auth/me.
/// A 401 anywhere in the app logs out; a network failure at start-up surfaces
/// as an error so the splash screen can offer "retry" / "server settings"
/// instead of silently throwing the saved login away.
class AuthController extends AsyncNotifier<User?> {
  String? _token;

  String? get token => _token;

  @override
  Future<User?> build() async {
    _token = await ref.read(tokenStorageProvider).read();
    if (_token == null) return null;
    try {
      return await ref.read(authApiProvider).me();
    } on ApiException catch (e) {
      if (e.isUnauthorized || e.isNotFound) {
        await _clear();
        return null;
      }
      rethrow;
    }
  }

  Future<void> login(String email, String password) async {
    final result = await ref.read(authApiProvider).login(email, password);
    await _signIn(result.user, result.token);
  }

  Future<void> register(String name, String email, String password) async {
    final result = await ref.read(authApiProvider).register(name, email, password);
    await _signIn(result.user, result.token);
  }

  /// Google / GitHub login in a browser tab; the backend redirects to
  /// smartprep://oauth?token=... which closes the tab and returns here.
  Future<void> loginWithProvider(String provider) async {
    final String callback;
    try {
      callback = await FlutterWebAuth2.authenticate(
        url: ref.read(authApiProvider).oauthStartUrl(provider),
        callbackUrlScheme: Env.oauthCallbackScheme,
      );
    } on PlatformException catch (e) {
      if (e.code == 'CANCELED') throw ApiException('Sign-in was cancelled.');
      throw ApiException('Could not open the sign-in page.');
    }
    final uri = Uri.parse(callback);
    final token = uri.queryParameters['token'];
    if (token == null || token.isEmpty) {
      throw ApiException(uri.queryParameters['message'] ?? 'Sign-in with $provider failed. Please try again.');
    }
    _token = token;
    final user = await ref.read(authApiProvider).me();
    await _signIn(user, token);
  }

  /// Replace the cached user after a profile update.
  void updateUser(User user) => state = AsyncData(user);

  Future<void> refreshUser() async {
    if (_token == null) return;
    state = AsyncData(await ref.read(authApiProvider).me());
  }

  Future<void> logout() async {
    await _clear();
    state = const AsyncData(null);
  }

  /// Called by the API client on any 401 (expired or revoked token).
  void handleUnauthorized() {
    if (_token == null) return;
    logout();
  }

  /// Re-run start-up (used by the splash screen's Retry).
  void retry() => ref.invalidateSelf();

  Future<void> _signIn(User user, String token) async {
    _token = token;
    await ref.read(tokenStorageProvider).write(token);
    state = AsyncData(user);
  }

  Future<void> _clear() async {
    _token = null;
    await ref.read(tokenStorageProvider).clear();
  }
}

final authControllerProvider = AsyncNotifierProvider<AuthController, User?>(AuthController.new);
