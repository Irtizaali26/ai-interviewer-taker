import 'package:intl/intl.dart';

import '../config/constants.dart';

/// 75 → "01:15"; 3725 → "1:02:05".
String formatClock(num? totalSeconds) {
  final s = (totalSeconds ?? 0) < 0 ? 0 : (totalSeconds ?? 0).floor();
  final h = s ~/ 3600;
  final m = (s % 3600) ~/ 60;
  final sec = s % 60;
  final mm = m.toString().padLeft(2, '0');
  final ss = sec.toString().padLeft(2, '0');
  return h > 0 ? '$h:$mm:$ss' : '$mm:$ss';
}

/// "12 Oct"
String formatShortDate(DateTime d) => DateFormat('d MMM').format(d);

/// "12 Oct 2026"
String formatDate(DateTime d) => DateFormat('d MMM yyyy').format(d);

/// "12 Oct 2026, 14:05"
String formatDateTime(DateTime d) => DateFormat('d MMM yyyy, HH:mm').format(d);

/// +12 → "+12", -4 → "−4", 0 → "±0".
String formatDelta(int n) => n > 0 ? '+$n' : (n < 0 ? '−${n.abs()}' : '±0');

String scoreBand(num score) =>
    score >= ScoreThresholds.strong ? 'strong' : (score >= ScoreThresholds.good ? 'good' : 'weak');

String scoreLabel(num score) =>
    score >= ScoreThresholds.strong ? 'Strong' : (score >= ScoreThresholds.good ? 'Good' : 'Needs work');

String plural(int n, String word) => '$n $word${n == 1 ? '' : 's'}';
