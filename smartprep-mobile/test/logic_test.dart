import 'package:flutter_test/flutter_test.dart';
import 'package:smartprep_mobile/core/storage/settings_storage.dart';
import 'package:smartprep_mobile/core/utils/format.dart';
import 'package:smartprep_mobile/features/auth/validators.dart';
import 'package:smartprep_mobile/features/interview/data/interview_models.dart';
import 'package:smartprep_mobile/features/interview/services/assistant_config.dart';
import 'package:smartprep_mobile/features/interview/services/transcript_mapper.dart';
import 'package:smartprep_mobile/features/replay/services/replay_math.dart';

void main() {
  final t0 = DateTime(2026, 10, 26, 10);

  group('toTranscriptPairs (port of the web mapper)', () {
    test('pairs questions with answers, merges split segments, measures duration', () {
      final pairs = toTranscriptPairs([
        LiveSegment(role: 'assistant', text: 'Tell me about yourself.', at: t0.add(const Duration(seconds: 2))),
        LiveSegment(role: 'user', text: 'I am a student', at: t0.add(const Duration(seconds: 6))),
        LiveSegment(role: 'user', text: 'at COMSATS.', at: t0.add(const Duration(seconds: 8))),
        LiveSegment(role: 'assistant', text: 'Why this role?', at: t0.add(const Duration(seconds: 10))),
      ]);
      expect(pairs, hasLength(2));
      expect(pairs[0].question, 'Tell me about yourself.');
      expect(pairs[0].answerText, 'I am a student at COMSATS.');
      expect(pairs[0].durationSec, 6);
      expect(pairs[1].answerText, '');
      expect(pairs[1].order, 1);
    });

    test('drops candidate speech before the first question and merges consecutive questions', () {
      final pairs = toTranscriptPairs(const [
        LiveSegment(role: 'user', text: 'Hello?'),
        LiveSegment(role: 'assistant', text: 'Hi, let us begin.'),
        LiveSegment(role: 'assistant', text: 'What is a primary key?'),
      ]);
      expect(pairs, hasLength(1));
      expect(pairs[0].question, 'Hi, let us begin. What is a primary key?');
      expect(pairs[0].durationSec, isNull);
    });
  });

  group('toReplayTurns', () {
    test('ordered, non-overlapping turns relative to the call start', () {
      final turns = toReplayTurns([
        LiveSegment(role: 'assistant', text: 'Tell me about yourself please.', at: t0.add(const Duration(seconds: 3))),
        LiveSegment(role: 'user', text: 'I build web apps.', at: t0.add(const Duration(seconds: 7))),
      ], t0);
      expect(turns, hasLength(2));
      expect(turns[0].endSec, 3);
      expect(turns[0].startSec, greaterThanOrEqualTo(0));
      expect(turns[1].startSec, greaterThanOrEqualTo(turns[0].endSec));
      expect(turns[1].endSec, 7);
    });

    test('empty without a call start or when a segment lacks a timestamp', () {
      final seg = LiveSegment(role: 'assistant', text: 'Hi', at: t0);
      expect(toReplayTurns([seg], null), isEmpty);
      expect(toReplayTurns([seg, const LiveSegment(role: 'user', text: 'restored')], t0), isEmpty);
    });
  });

  group('replay math', () {
    const turns = [
      ReplayTurn(role: 'assistant', text: 'Q1', startSec: 1, endSec: 3),
      ReplayTurn(role: 'user', text: 'A1', startSec: 4, endSec: 9),
      ReplayTurn(role: 'assistant', text: 'Q2', startSec: 10, endSec: 12),
    ];

    test('activeTurnIndex returns the last started turn', () {
      expect(activeTurnIndex(turns, 0), -1);
      expect(activeTurnIndex(const [], 5), -1);
      expect(activeTurnIndex(turns, 1), 0);
      expect(activeTurnIndex(turns, 3.5), 0);
      expect(activeTurnIndex(turns, 4), 1);
      expect(activeTurnIndex(turns, 999), 2);
    });

    test('isSpeaking and timelineFraction', () {
      expect(isSpeaking(turns[1], 5), isTrue);
      expect(isSpeaking(turns[1], 9.5), isFalse);
      expect(isSpeaking(null, 5), isFalse);
      expect(timelineFraction(5, 10), 0.5);
      expect(timelineFraction(-1, 10), 0);
      expect(timelineFraction(20, 10), 1);
      expect(timelineFraction(5, 0), 0);
    });
  });

  group('formatting', () {
    test('clock, delta and score bands', () {
      expect(formatClock(0), '00:00');
      expect(formatClock(75.9), '01:15');
      expect(formatClock(3725), '1:02:05');
      expect(formatClock(-3), '00:00');
      expect(formatDelta(12), '+12');
      expect(formatDelta(-4), '−4');
      expect(formatDelta(0), '±0');
      expect(scoreBand(80), 'strong');
      expect(scoreBand(79), 'good');
      expect(scoreBand(59), 'weak');
      expect(plural(1, 'session'), '1 session');
      expect(plural(3, 'session'), '3 sessions');
    });

    test('normalizeApiUrl accepts host:port, full URLs and /api', () {
      expect(normalizeApiUrl('192.168.1.9:5000'), 'http://192.168.1.9:5000/api');
      expect(normalizeApiUrl('http://192.168.1.9:5000/'), 'http://192.168.1.9:5000/api');
      expect(normalizeApiUrl('https://smartprep-api.onrender.com/api'), 'https://smartprep-api.onrender.com/api');
    });
  });

  group('validators mirror the backend rules', () {
    test('email, name and password', () {
      expect(validateEmail(''), isNotNull);
      expect(validateEmail('nope'), isNotNull);
      expect(validateEmail('a@b.com'), isNull);
      expect(validateEmail('ali@gmial.com', checkTypos: true), 'Did you mean ali@gmail.com?');
      expect(validateName('A'), isNotNull);
      expect(validateName('Ali'), isNull);
      expect(validateName("Mary-Jane O'Neil"), isNull);
      expect(validateName('12345'), isNotNull);
      expect(validateName('Ali123'), isNotNull);
      expect(validateName('Ali@Khan'), isNotNull);
      expect(validateName('Ali  Khan'), isNotNull);
      expect(validateName('-Ali'), isNotNull);
      expect(validateName('A' * 51), isNotNull);
      expect(validateNewPassword('short'), isNotNull);
      expect(validateNewPassword('long enough'), isNull);
      expect(validatePassword(''), isNotNull);
    });
  });

  group('assistant config (port of assistantConfig.js)', () {
    InterviewSession session({List<PlannedQuestion> plan = const []}) => InterviewSession(
          id: 's1',
          type: plan.isEmpty ? 'hr' : 'database',
          persona: 'strict',
          difficulty: 'hard',
          status: 'created',
          createdAt: t0,
          questionPlan: plan,
        );

    test('adaptive interview: domain-locked prompt, opener, cap and recording', () {
      final cfg = buildAssistantConfig(session());
      final prompt = (((cfg['model'] as Map)['messages'] as List).first as Map)['content'] as String;
      expect(cfg['firstMessage'], contains('HR / Behavioral interviewer'));
      expect(prompt, contains('strictly a HR / Behavioral interview'));
      expect(prompt, contains('Be direct and exacting'));
      expect(prompt, contains('advanced, in-depth'));
      expect(cfg['maxDurationSeconds'], 600);
      expect((cfg['artifactPlan'] as Map)['recordingEnabled'], isTrue);
    });

    test('planned interview: asks the fine-tuned model questions in order', () {
      final cfg = buildAssistantConfig(session(plan: const [
        PlannedQuestion(question: 'What is normalization?', followUp: 'Why 3NF?'),
        PlannedQuestion(question: 'Explain ACID.'),
      ]));
      final prompt = (((cfg['model'] as Map)['messages'] as List).first as Map)['content'] as String;
      expect(cfg['firstMessage'], endsWith('What is normalization?'));
      expect(cfg['firstMessage'], contains('2 questions'));
      expect(prompt, contains('1. What is normalization?   [optional follow-up: Why 3NF?]'));
      expect(prompt, contains('2. Explain ACID.'));
    });

    test('code review message for spoken feedback', () {
      final msg = buildCodeReviewMessage(language: 'Python', question: 'Add', score: 80, feedback: 'Clean.');
      expect(msg, contains('Python code'));
      expect(msg, contains('(score 80/100)'));
      expect(msg, contains('Do not read the code aloud'));
    });
  });
}
