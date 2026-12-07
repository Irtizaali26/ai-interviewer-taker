import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../features/auth/data/auth_api.dart';
import '../features/auth/providers/auth_controller.dart';
import '../features/interview/data/interview_api.dart';
import '../features/profile/data/profile_api.dart';
import 'api/api_client.dart';
import 'storage/settings_storage.dart';
import 'storage/token_storage.dart';

/// Overridden in main() with the instance loaded before runApp.
final sharedPreferencesProvider = Provider<SharedPreferences>((ref) => throw UnimplementedError());

final settingsProvider = Provider<SettingsStorage>((ref) => SettingsStorage(ref.watch(sharedPreferencesProvider)));

final tokenStorageProvider = Provider<TokenStorage>((ref) => TokenStorage());

/// The backend address currently in use (changeable from Server settings).
class ApiUrlNotifier extends Notifier<String> {
  @override
  String build() => ref.read(settingsProvider).apiUrl;

  Future<void> set(String? url) async {
    await ref.read(settingsProvider).setApiUrl(url);
    state = ref.read(settingsProvider).apiUrl;
  }
}

final apiUrlProvider = NotifierProvider<ApiUrlNotifier, String>(ApiUrlNotifier.new);

class ThemeModeNotifier extends Notifier<ThemeMode> {
  @override
  ThemeMode build() => switch (ref.read(settingsProvider).themeMode) {
        'light' => ThemeMode.light,
        'dark' => ThemeMode.dark,
        _ => ThemeMode.system,
      };

  Future<void> set(ThemeMode mode) async {
    await ref.read(settingsProvider).setThemeMode(mode.name);
    state = mode;
  }
}

final themeModeProvider = NotifierProvider<ThemeModeNotifier, ThemeMode>(ThemeModeNotifier.new);

final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(
    baseUrl: () => ref.read(apiUrlProvider),
    token: () => ref.read(authControllerProvider.notifier).token,
    onUnauthorized: () => ref.read(authControllerProvider.notifier).handleUnauthorized(),
  );
});

final authApiProvider = Provider<AuthApi>((ref) => AuthApi(ref.watch(apiClientProvider), () => ref.read(apiUrlProvider)));

final profileApiProvider = Provider<ProfileApi>((ref) => ProfileApi(ref.watch(apiClientProvider)));

final interviewApiProvider = Provider<InterviewApi>((ref) => InterviewApi(ref.watch(apiClientProvider)));
