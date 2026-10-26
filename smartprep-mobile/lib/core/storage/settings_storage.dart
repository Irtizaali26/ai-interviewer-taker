import 'package:shared_preferences/shared_preferences.dart';

import '../config/env.dart';

/// Small, non-secret preferences: the backend address and the theme.
class SettingsStorage {
  SettingsStorage(this._prefs);

  final SharedPreferences _prefs;

  static const _apiUrlKey = 'smartprep.apiUrl';
  static const _themeKey = 'smartprep.theme';

  /// Backend base URL ending in /api. Falls back to the build-time default.
  String get apiUrl => _prefs.getString(_apiUrlKey) ?? Env.apiUrl;

  Future<void> setApiUrl(String? url) async {
    if (url == null || url.trim().isEmpty) {
      await _prefs.remove(_apiUrlKey);
    } else {
      await _prefs.setString(_apiUrlKey, normalizeApiUrl(url));
    }
  }

  /// "light" | "dark" | "system"
  String get themeMode => _prefs.getString(_themeKey) ?? 'system';
  Future<void> setThemeMode(String mode) => _prefs.setString(_themeKey, mode);
}

/// Accepts "192.168.1.9:5000", "http://192.168.1.9:5000" or ".../api" and
/// always returns "http(s)://host:port/api".
String normalizeApiUrl(String input) {
  var url = input.trim();
  if (!url.startsWith('http://') && !url.startsWith('https://')) url = 'http://$url';
  url = url.replaceAll(RegExp(r'/+$'), '');
  if (!url.endsWith('/api')) url = '$url/api';
  return url;
}
