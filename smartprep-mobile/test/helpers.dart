import 'package:flutter/widgets.dart' show Size;
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:smartprep_mobile/core/api/api_client.dart';
import 'package:smartprep_mobile/core/providers.dart';
import 'package:smartprep_mobile/core/storage/token_storage.dart';
import 'package:smartprep_mobile/core/theme/app_theme.dart';
import 'package:smartprep_mobile/features/auth/providers/auth_controller.dart';
import 'package:smartprep_mobile/main.dart';

import 'api_test.dart' show FakeAdapter;

class MemoryTokenStorage extends TokenStorage {
  MemoryTokenStorage([this.token]);
  String? token;

  @override
  Future<String?> read() async => token;
  @override
  Future<void> write(String t) async => token = t;
  @override
  Future<void> clear() async => token = null;
}

const user = {
  '_id': 'u1',
  'name': 'Irtiza Ali',
  'email': 'irtiza@test.dev',
  'authProvider': 'local',
  'isProfileComplete': true,
  'profile': {'academicBackground': 'BS CS', 'targetRoles': ['Backend Engineer'], 'preferredDomains': ['database']},
};

Map<String, dynamic> session(String id, String type, String status, {int? score, String date = '2026-10-20T10:00:00Z'}) => {
      '_id': id,
      'type': type,
      'persona': 'technical',
      'difficulty': 'medium',
      'status': status,
      'createdAt': date,
      if (score != null) 'report': {'overallScore': score, 'relevanceScore': score, 'keywordScore': score, 'fluencyScore': score},
    };

(int, Object) ok(Object data) => (200, {'success': true, 'data': data});

/// Default backend routes for a logged-in user with a little history.
Map<String, (int, Object)> baseRoutes() => {
      'GET /api/auth/me': ok({'user': user}),
      'POST /api/auth/login': ok({'user': user, 'token': 'jwt-1'}),
      'GET /api/progress': ok({
        'totals': {'sessions': 3, 'completed': 2, 'scored': 2, 'averageScore': 68, 'bestScore': 74, 'improvement': 12, 'streakDays': 2, 'practiceMinutes': 21, 'thisWeek': 1},
        'timeline': [
          {'sessionId': 's2', 'date': '2026-10-18T10:00:00Z', 'type': 'hr', 'overall': 62, 'relevance': 60, 'keyword': 58, 'fluency': 80},
          {'sessionId': 's1', 'date': '2026-10-20T10:00:00Z', 'type': 'database', 'overall': 74, 'relevance': 70, 'keyword': 72, 'fluency': 90},
        ],
        'byType': [
          {'type': 'database', 'count': 1, 'average': 74, 'best': 74, 'latest': 74, 'change': null},
          {'type': 'hr', 'count': 1, 'average': 62, 'best': 62, 'latest': 62, 'change': null},
        ],
        'weakAreas': [{'label': 'Indexing', 'count': 2}],
        'strengths': [{'label': 'Fluency (pace and filler words)', 'count': 1}],
        'activity': [for (var i = 0; i < 8; i++) {'weekStart': '2026-09-${(i + 1).toString().padLeft(2, '0')}T00:00:00Z', 'count': i == 7 ? 2 : 0}],
      }),
      'GET /api/interviews': ok({
        'sessions': [
          session('s1', 'database', 'completed', score: 74),
          session('s2', 'hr', 'completed', score: 62, date: '2026-10-18T10:00:00Z'),
          session('s3', 'python', 'created', date: '2026-10-17T10:00:00Z'),
        ],
        'total': 3,
        'page': 1,
        'pages': 1,
      }),
    };

/// Pumps the real app (router, screens, providers) against fake routes.
Future<FakeAdapter> pumpApp(WidgetTester tester, {String? token = 'jwt-1', Map<String, (int, Object)>? routes}) async {
  AppTheme.useGoogleFonts = false;
  SharedPreferences.setMockInitialValues({});
  final prefs = await SharedPreferences.getInstance();
  final adapter = FakeAdapter({...baseRoutes(), ...?routes});
  final storage = MemoryTokenStorage(token);

  await tester.binding.setSurfaceSize(const Size(412, 915));
  addTearDown(() => tester.binding.setSurfaceSize(null));

  await tester.pumpWidget(ProviderScope(
    retry: (_, _) => null,
    overrides: [
      sharedPreferencesProvider.overrideWithValue(prefs),
      tokenStorageProvider.overrideWithValue(storage),
      apiClientProvider.overrideWith(
        (ref) => ApiClient(
          baseUrl: () => 'http://test/api',
          token: () => ref.read(authControllerProvider.notifier).token,
          onUnauthorized: () => ref.read(authControllerProvider.notifier).handleUnauthorized(),
          dio: Dio()..httpClientAdapter = adapter,
        ),
      ),
    ],
    child: const SmartPrepApp(),
  ));
  await settle(tester);
  return adapter;
}

/// pumpAndSettle with a bound — animated widgets (skeletons, orb) never settle.
Future<void> settle(WidgetTester tester, [int frames = 30]) async {
  for (var i = 0; i < frames; i++) {
    await tester.pump(const Duration(milliseconds: 50));
  }
}
