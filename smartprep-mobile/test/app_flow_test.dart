import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smartprep_mobile/features/dashboard/widgets/score_trend_chart.dart';
import 'package:smartprep_mobile/features/history/widgets/session_tile.dart';

import 'helpers.dart';

void main() {
  testWidgets('logged out: login validates, then logs in to the dashboard', (tester) async {
    final api = await pumpApp(tester, token: null);
    expect(find.text('Welcome back'), findsOneWidget);

    await tester.tap(find.byKey(const Key('login-submit')));
    await settle(tester, 5);
    expect(find.text('Email is required.'), findsOneWidget);
    expect(find.text('Password is required.'), findsOneWidget);

    await tester.enterText(find.byKey(const Key('login-email')), 'Irtiza@Test.dev');
    await tester.enterText(find.byKey(const Key('login-password')), 'Password123');
    await tester.tap(find.byKey(const Key('login-submit')));
    await settle(tester);

    final login = api.requests.firstWhere((r) => r.path == '/auth/login');
    expect(login.data, {'email': 'irtiza@test.dev', 'password': 'Password123'});
    expect(find.text('Ready to practice, Irtiza?'), findsOneWidget);
  });

  testWidgets('dashboard shows progress analytics and recent sessions', (tester) async {
    await pumpApp(tester);
    expect(find.text('Ready to practice, Irtiza?'), findsOneWidget);
    expect(find.text('68'), findsOneWidget); // average
    expect(find.text('+12'), findsOneWidget); // improvement
    expect(find.byType(ScoreTrendChart), findsOneWidget);

    final list = find.byType(Scrollable).first;
    for (final title in ['Progress by subject', 'Weekly activity', 'What to practise next', 'Recent sessions']) {
      await tester.scrollUntilVisible(find.text(title), 250, scrollable: list);
      expect(find.text(title), findsOneWidget);
    }
    expect(find.byType(SessionTile), findsWidgets);
  });

  testWidgets('history lists sessions and deletes one after confirmation', (tester) async {
    final api = await pumpApp(tester, routes: {'DELETE /api/interviews/s2': ok({'id': 's2'})});
    await tester.tap(find.text('History').last);
    await settle(tester);

    expect(find.text('Interview History'), findsOneWidget);
    expect(find.byType(SessionTile), findsNWidgets(3));
    expect(find.text('3 sessions'), findsOneWidget);

    await tester.tap(find.byTooltip('Session actions').at(1));
    await settle(tester, 10);
    await tester.tap(find.text('Delete'));
    await settle(tester, 10);
    expect(find.text('Delete this interview?'), findsOneWidget);
    await tester.tap(find.widgetWithText(FilledButton, 'Delete'));
    await settle(tester);

    expect(api.requests.any((r) => r.method == 'DELETE' && r.path == '/interviews/s2'), isTrue);
    expect(find.byType(SessionTile), findsNWidgets(2));
    expect(find.text('2 sessions'), findsOneWidget);
  });

  testWidgets('setup enables Start only after type and persona, then opens the interview', (tester) async {
    final api = await pumpApp(tester, routes: {
      'POST /api/interviews': (201, {'success': true, 'data': {'session': session('new1', 'hr', 'created')}}),
      'GET /api/interviews/new1': ok({'session': session('new1', 'hr', 'created'), 'transcript': [], 'codeSubmissions': []}),
    });
    await tester.tap(find.text('Interview').last);
    await settle(tester);

    ButtonStyleButton start() => tester.widget<ButtonStyleButton>(find.byKey(const Key('start-interview')));
    expect(start().onPressed, isNull);

    await tester.tap(find.text('HR / Behavioral').last);
    await tester.pump();
    expect(start().onPressed, isNull);
    await tester.scrollUntilVisible(find.text('Friendly'), 200, scrollable: find.byType(Scrollable).first);
    await tester.tap(find.text('Friendly'));
    await tester.pump();
    expect(start().onPressed, isNotNull);

    await tester.tap(find.byKey(const Key('start-interview')));
    await settle(tester);
    final created = api.requests.firstWhere((r) => r.method == 'POST' && r.path == '/interviews');
    expect(created.data, {'type': 'hr', 'persona': 'friendly', 'difficulty': 'medium'});
    expect(find.text('Begin Interview'), findsOneWidget);
    expect(find.text('Coding Workspace'), findsOneWidget);
  });

  testWidgets('report card shows scores and expands key points', (tester) async {
    await pumpApp(tester, routes: {
      'GET /api/reports/s1': ok({
        'session': session('s1', 'database', 'completed'),
        'report': {
          'overallScore': 74,
          'relevanceScore': 70,
          'keywordScore': 72,
          'fluencyScore': 90,
          'engine': 'model-service',
          'modelUsed': true,
          'weakAreas': ['Indexing'],
          'strengths': [],
          'perQuestion': [
            {
              'question': 'What is an index?',
              'answer': 'A structure that speeds up lookups.',
              'topic': 'Indexing',
              'relevance': 70,
              'keyword': 60,
              'fluency': 90,
              'overall': 74,
              'modelScore': 7,
              'idealAnswer': 'An index is a data structure such as a B+ tree.',
              'coveredKeywords': ['lookup'],
              'missingKeywords': ['B+ tree'],
            },
          ],
        },
      }),
    });
    await tester.tap(find.text('History').last);
    await settle(tester);
    await tester.tap(find.byType(SessionTile).first);
    await settle(tester);

    expect(find.text('Report Card'), findsOneWidget);
    expect(find.text('Fine-tuned model used'), findsOneWidget);
    await tester.scrollUntilVisible(find.text('Show reference answer & key points'), 300, scrollable: find.byType(Scrollable).first);
    expect(find.text('Fine-tuned model grade: 7/10'), findsOneWidget);
    const reference = 'An index is a data structure such as a B+ tree.';
    expect(find.text(reference).hitTestable(), findsNothing);
    await tester.ensureVisible(find.text('Show reference answer & key points'));
    await settle(tester, 5);
    await tester.tap(find.text('Show reference answer & key points'));
    await settle(tester, 10);
    await tester.ensureVisible(find.text(reference));
    await settle(tester, 5);
    expect(find.text(reference).hitTestable(), findsOneWidget);
    expect(find.text('B+ tree').hitTestable(), findsOneWidget);
  });

  testWidgets('replay plays the transcript timeline and highlights the active line', (tester) async {
    await pumpApp(tester, routes: {
      'GET /api/reports/s1': ok({'session': session('s1', 'database', 'completed'), 'report': null, 'reason': 'no_transcript'}),
      'GET /api/interviews/s1/replay': ok({
        'session': session('s1', 'database', 'completed'),
        'replay': {
          'source': 'estimated',
          'recordingUrl': null,
          'durationSec': 6,
          'turns': [
            {'role': 'assistant', 'text': 'What is normalization?', 'startSec': 0, 'endSec': 2},
            {'role': 'user', 'text': 'Removing redundancy.', 'startSec': 2.5, 'endSec': 5},
          ],
        },
        'reportScore': 74,
      }),
    });
    await tester.tap(find.text('History').last);
    await settle(tester);
    await tester.tap(find.byTooltip('Session actions').first);
    await settle(tester, 10);
    await tester.tap(find.text('Replay'));
    await settle(tester);

    expect(find.text('Transcript replay'), findsOneWidget);
    // At 0 s the interviewer's first line is active; the answer is only in the list.
    expect(find.text('What is normalization?'), findsNWidgets(2));
    expect(find.text('Removing redundancy.'), findsOneWidget);
    await tester.tap(find.byTooltip('Play'));
    for (var i = 0; i < 70; i++) {
      await tester.pump(const Duration(milliseconds: 50));
    }
    // ~3.5 s in: the candidate's answer is the active line.
    expect(find.text('Removing redundancy.'), findsNWidgets(2));
  });
}
