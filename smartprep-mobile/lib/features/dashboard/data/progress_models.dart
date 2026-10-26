import '../../../core/api/json.dart';

class ProgressTotals {
  const ProgressTotals({
    this.sessions = 0,
    this.completed = 0,
    this.interrupted = 0,
    this.scored = 0,
    this.averageScore,
    this.bestScore,
    this.latestScore,
    this.improvement,
    this.practiceMinutes = 0,
    this.thisWeek = 0,
    this.streakDays = 0,
  });

  final int sessions;
  final int completed;
  final int interrupted;
  final int scored;
  final int? averageScore;
  final int? bestScore;
  final int? latestScore;
  final int? improvement;
  final int practiceMinutes;
  final int thisWeek;
  final int streakDays;

  factory ProgressTotals.fromJson(Map<String, dynamic> j) => ProgressTotals(
        sessions: intOr(j['sessions']),
        completed: intOr(j['completed']),
        interrupted: intOr(j['interrupted']),
        scored: intOr(j['scored']),
        averageScore: intOrNull(j['averageScore']),
        bestScore: intOrNull(j['bestScore']),
        latestScore: intOrNull(j['latestScore']),
        improvement: intOrNull(j['improvement']),
        practiceMinutes: intOr(j['practiceMinutes']),
        thisWeek: intOr(j['thisWeek']),
        streakDays: intOr(j['streakDays']),
      );
}

class TimelinePoint {
  const TimelinePoint({
    required this.sessionId,
    required this.date,
    required this.type,
    required this.overall,
    this.relevance,
    this.keyword,
    this.fluency,
  });

  final String sessionId;
  final DateTime date;
  final String type;
  final int overall;
  final int? relevance;
  final int? keyword;
  final int? fluency;

  factory TimelinePoint.fromJson(Map<String, dynamic> j) => TimelinePoint(
        sessionId: str(j['sessionId']),
        date: dateOrNull(j['date']) ?? DateTime.now(),
        type: str(j['type']),
        overall: intOr(j['overall']),
        relevance: intOrNull(j['relevance']),
        keyword: intOrNull(j['keyword']),
        fluency: intOrNull(j['fluency']),
      );
}

class TypeTrend {
  const TypeTrend({required this.type, required this.count, required this.average, required this.best, required this.latest, this.change});

  final String type;
  final int count;
  final int average;
  final int best;
  final int latest;
  final int? change;

  factory TypeTrend.fromJson(Map<String, dynamic> j) => TypeTrend(
        type: str(j['type']),
        count: intOr(j['count']),
        average: intOr(j['average']),
        best: intOr(j['best']),
        latest: intOr(j['latest']),
        change: intOrNull(j['change']),
      );
}

class TagCount {
  const TagCount(this.label, this.count);

  final String label;
  final int count;

  factory TagCount.fromJson(Map<String, dynamic> j) => TagCount(str(j['label']), intOr(j['count']));
}

class WeekActivity {
  const WeekActivity(this.weekStart, this.count);

  final DateTime weekStart;
  final int count;

  factory WeekActivity.fromJson(Map<String, dynamic> j) =>
      WeekActivity(dateOrNull(j['weekStart']) ?? DateTime.now(), intOr(j['count']));
}

class Progress {
  const Progress({
    this.totals = const ProgressTotals(),
    this.timeline = const [],
    this.byType = const [],
    this.weakAreas = const [],
    this.strengths = const [],
    this.activity = const [],
  });

  final ProgressTotals totals;
  final List<TimelinePoint> timeline;
  final List<TypeTrend> byType;
  final List<TagCount> weakAreas;
  final List<TagCount> strengths;
  final List<WeekActivity> activity;

  factory Progress.fromJson(Map<String, dynamic> j) => Progress(
        totals: ProgressTotals.fromJson(mapOf(j['totals'])),
        timeline: listOf(j['timeline'], TimelinePoint.fromJson),
        byType: listOf(j['byType'], TypeTrend.fromJson),
        weakAreas: listOf(j['weakAreas'], TagCount.fromJson),
        strengths: listOf(j['strengths'], TagCount.fromJson),
        activity: listOf(j['activity'], WeekActivity.fromJson),
      );
}
