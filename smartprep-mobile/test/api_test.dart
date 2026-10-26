import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smartprep_mobile/core/api/api_client.dart';
import 'package:smartprep_mobile/features/dashboard/data/progress_models.dart';
import 'package:smartprep_mobile/features/interview/data/interview_api.dart';
import 'package:smartprep_mobile/features/report/data/report_models.dart';

/// Answers requests from a route table, recording what was sent.
class FakeAdapter implements HttpClientAdapter {
  FakeAdapter(this.routes);

  final Map<String, (int, Object)> routes;
  final requests = <RequestOptions>[];

  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? requestStream, Future<void>? cancelFuture) async {
    requests.add(options);
    final key = '${options.method} ${options.uri.path}';
    final (status, body) = routes[key] ?? (404, {'success': false, 'error': 'Route not found: $key'});
    return ResponseBody.fromString(jsonEncode(body), status, headers: {
      Headers.contentTypeHeader: [Headers.jsonContentType],
    });
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  late FakeAdapter adapter;
  late ApiClient client;
  var unauthorized = 0;
  String? token = 'abc';

  setUp(() {
    unauthorized = 0;
    token = 'abc';
  });

  ApiClient build(Map<String, (int, Object)> routes) {
    adapter = FakeAdapter(routes);
    final dio = Dio()..httpClientAdapter = adapter;
    return client = ApiClient(
      baseUrl: () => 'http://server/api',
      token: () => token,
      onUnauthorized: () => unauthorized++,
      dio: dio,
    );
  }

  test('unwraps the envelope and attaches the bearer token', () async {
    build({
      'GET /api/auth/me': (200, {'success': true, 'data': {'user': {'name': 'Ali'}}}),
    });
    final data = await client.get('/auth/me');
    expect(data, {'user': {'name': 'Ali'}});
    expect(adapter.requests.single.headers['Authorization'], 'Bearer abc');
    expect(adapter.requests.single.uri.toString(), 'http://server/api/auth/me');
  });

  test('no Authorization header when logged out', () async {
    token = null;
    build({'POST /api/auth/login': (200, {'success': true, 'data': {}})});
    await client.post('/auth/login', {'email': 'a@b.com'});
    expect(adapter.requests.single.headers.containsKey('Authorization'), isFalse);
  });

  test('server error message becomes an ApiException; 401 triggers logout', () async {
    build({'GET /api/progress': (401, {'success': false, 'error': 'Invalid or expired token'})});
    await expectLater(
      client.get('/progress'),
      throwsA(isA<ApiException>()
          .having((e) => e.message, 'message', 'Invalid or expired token')
          .having((e) => e.statusCode, 'status', 401)),
    );
    expect(unauthorized, 1);
  });

  test('connection failure gives a readable message', () {
    expect(
      messageForDioError(DioException(requestOptions: RequestOptions(), type: DioExceptionType.connectionError)),
      contains('Cannot reach the SmartPrep server'),
    );
  });

  test('InterviewApi parses history, report and progress responses', () async {
    build({
      'GET /api/interviews': (200, {
        'success': true,
        'data': {
          'sessions': [
            {
              '_id': 's1',
              'type': 'database',
              'persona': 'technical',
              'difficulty': 'hard',
              'status': 'completed',
              'createdAt': '2026-10-20T10:00:00Z',
              'startTime': '2026-10-20T10:00:00Z',
              'endTime': '2026-10-20T10:08:30Z',
              'report': {'overallScore': 71.6, 'relevanceScore': 70, 'keywordScore': 65, 'fluencyScore': 90},
            },
          ],
          'total': 11,
          'page': 2,
          'pages': 3,
        },
      }),
      'GET /api/reports/s1': (200, {
        'success': true,
        'data': {
          'session': {'_id': 's1', 'type': 'database', 'persona': 'technical', 'status': 'completed'},
          'report': {
            'overallScore': 72,
            'relevanceScore': 70,
            'keywordScore': 65,
            'fluencyScore': 90,
            'engine': 'model-service',
            'modelUsed': true,
            'weakAreas': ['Indexing'],
            'perQuestion': [
              {
                'question': 'What is an index?',
                'answer': 'A B-tree',
                'overall': 60,
                'modelScore': 6.5,
                'idealAnswer': 'A data structure...',
                'missingKeywords': ['B+ tree'],
              },
            ],
          },
        },
      }),
      'GET /api/progress': (200, {
        'success': true,
        'data': {
          'totals': {'sessions': 3, 'averageScore': 64, 'improvement': -6, 'streakDays': 2},
          'timeline': [
            {'sessionId': 's1', 'date': '2026-10-20T10:00:00Z', 'type': 'database', 'overall': 72},
          ],
          'byType': [
            {'type': 'database', 'count': 1, 'average': 72, 'best': 72, 'latest': 72, 'change': null},
          ],
          'weakAreas': [
            {'label': 'Indexing', 'count': 2},
          ],
          'activity': [
            {'weekStart': '2026-10-19T00:00:00Z', 'count': 1},
          ],
        },
      }),
    });
    final api = InterviewApi(client);

    final page = await api.listSessions(type: 'database', page: 2);
    expect(adapter.requests.last.uri.queryParameters, containsPair('type', 'database'));
    expect(page.total, 11);
    expect(page.sessions.single.report?.overall, 72);
    expect(page.sessions.single.duration, const Duration(minutes: 8, seconds: 30));

    final ReportResult r = await api.getReport('s1');
    expect(r.report?.modelUsed, isTrue);
    expect(r.report?.perQuestion.single.modelScore, 6.5);
    expect(r.report?.perQuestion.single.hasDetails, isTrue);

    final Progress p = await api.getProgress();
    expect(p.totals.improvement, -6);
    expect(p.totals.bestScore, isNull);
    expect(p.byType.single.change, isNull);
    expect(p.weakAreas.single.count, 2);
  });
}
