import '../data/interview_models.dart';

/// One final speech-to-text segment from the live call.
class LiveSegment {
  const LiveSegment({required this.role, required this.text, this.at});

  final String role; // "assistant" | "user"
  final String text;

  /// Arrival time of the final segment (end of that piece of speech).
  final DateTime? at;
}

/// Folds the flat segment stream into ordered question/answer pairs — a port
/// of the website's lib/transcriptMapper.js so both clients save identical
/// transcripts. Consecutive segments from the same speaker are merged; speech
/// before the first question is dropped; durationSec is the time from the end
/// of the question to the candidate's last segment (only when timestamps exist).
List<TranscriptPair> toTranscriptPairs(List<LiveSegment> segments) {
  final pairs = <TranscriptPair>[];
  String? question;
  var answer = '';
  DateTime? questionEndAt;
  DateTime? lastAnswerAt;

  void close() {
    final q = question;
    if (q == null) return;
    final qEnd = questionEndAt;
    final aEnd = lastAnswerAt;
    int? duration;
    if (qEnd != null && aEnd != null && aEnd.isAfter(qEnd)) {
      final seconds = (aEnd.difference(qEnd).inMilliseconds / 1000).round();
      if (seconds > 0 && seconds <= 3600) duration = seconds;
    }
    pairs.add(TranscriptPair(order: pairs.length, question: q, answerText: answer, durationSec: duration));
  }

  for (final s in segments) {
    final text = s.text.trim();
    if (text.isEmpty) continue;
    if (s.role == 'assistant') {
      if (question != null && answer.isEmpty) {
        question = '$question $text'.trim();
      } else {
        close();
        question = text;
        answer = '';
        lastAnswerAt = null;
      }
      questionEndAt = s.at;
    } else if (s.role == 'user' && question != null) {
      answer = answer.isEmpty ? text : '$answer $text'.trim();
      lastAnswerAt = s.at;
    }
  }
  close();
  return pairs;
}

const _wordsPerSecond = 2.5;

/// Speaker timeline for replay, in seconds from the call start: each segment's
/// arrival is its end, its start is estimated from its length and never
/// overlaps the previous turn. Empty when any segment lacks a timestamp.
List<ReplayTurn> toReplayTurns(List<LiveSegment> segments, DateTime? callStartAt) {
  if (callStartAt == null) return const [];
  final spoken = segments.where((s) => s.text.trim().isNotEmpty).toList();
  if (spoken.isEmpty || spoken.any((s) => s.at == null)) return const [];

  final turns = <ReplayTurn>[];
  var previousEnd = 0.0;
  for (final s in spoken) {
    final text = s.text.trim();
    final arrival = s.at!.difference(callStartAt).inMilliseconds / 1000;
    final end = arrival > previousEnd ? arrival : previousEnd;
    final words = text.split(RegExp(r'\s+')).length;
    final rawStart = end - words / _wordsPerSecond;
    final start = rawStart > previousEnd ? rawStart : previousEnd;
    turns.add(ReplayTurn(role: s.role, text: text, startSec: _round1(start), endSec: _round1(end)));
    previousEnd = end;
  }
  return turns;
}

double _round1(double v) => (v * 10).round() / 10;
