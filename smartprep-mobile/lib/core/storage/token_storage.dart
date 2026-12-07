import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// The login token, kept in the Android Keystore-backed secure storage.
/// It is the only credential the app ever stores — never a password.
class TokenStorage {
  TokenStorage([FlutterSecureStorage? storage]) : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;
  static const _key = 'smartprep.token';

  Future<String?> read() async {
    try {
      return await _storage.read(key: _key);
    } catch (_) {
      // A corrupted keystore entry (e.g. after a backup restore) must not
      // crash start-up — treat it as logged out.
      return null;
    }
  }

  Future<void> write(String token) => _storage.write(key: _key, value: token);

  Future<void> clear() async {
    try {
      await _storage.delete(key: _key);
    } catch (_) {}
  }
}
