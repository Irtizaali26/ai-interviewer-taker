import '../../../core/api/json.dart';
import '../../interview/data/interview_models.dart';

class QuestionScore {
  const QuestionScore({
    required this.question,
    this.answer = '',
    this.topic,
    this.relevance = 0,
    this.keyword = 0,
    this.fluency = 0,
    this.overall = 0,
    this.modelScore,
    this.aiScore,
    this.idealAnswer,
    this.coveredKeywords = const [],
    this.missingKeywords = const [],
    this.notes = '',
  });

  final String question;
  final String answer;
  final String? topic;
  final int relevance;
  final int keyword;
  final int fluency;
  final int overall;
  final double? modelScore;
  final double? aiScore;
  final String? idealAnswer;
  final List<String> coveredKeywords;
  final List<String> missingKeywords;
  final String notes;

  bool get hasDetails => coveredKeywords.isNotEmpty || missingKeywords.isNotEmpty || (idealAnswer?.isNotEmpty ?? false);

  factory QuestionScore.fromJson(Map<String, dynamic> j) => QuestionScore(
        question: str(j['question']),
        answer: str(j['answer']),
        topic: strOrNull(j['topic']),
        relevance: intOr(j['relevance']),
        keyword: intOr(j['keyword']),
        fluency: intOr(j['fluency']),
        overall: intOr(j['overall']),
        modelScore: doubleOrNull(j['modelScore']),
        aiScore: doubleOrNull(j['aiScore']),
        idealAnswer: strOrNull(j['idealAnswer']),
        coveredKeywords: strList(j['coveredKeywords']),
        missingKeywords: strList(j['missingKeywords']),
        notes: str(j['notes']),
      );
}

class ReportCard {
  const ReportCard({
    required this.overall,
    required this.relevance,
    required this.keyword,
    required this.fluency,
    this.perQuestion = const [],
    this.weakAreas = const [],
    this.strengths = const [],
    this.engine = 'model-service',
    this.modelUsed = false,
  });

  final int overall;
  final int relevance;
  final int keyword;
  final int fluency;
  final List<QuestionScore> perQuestion;
  final List<String> weakAreas;
  final List<String> strengths;
  final String engine;
  final bool modelUsed;

  factory ReportCard.fromJson(Map<String, dynamic> j) => ReportCard(
        overall: intOr(j['overallScore']),
        relevance: intOr(j['relevanceScore']),
        keyword: intOr(j['keywordScore']),
        fluency: intOr(j['fluencyScore']),
        perQuestion: listOf(j['perQuestion'], QuestionScore.fromJson),
        weakAreas: strList(j['weakAreas']),
        strengths: strList(j['strengths']),
        engine: str(j['engine'], 'model-service'),
        modelUsed: boolOr(j['modelUsed']),
      );
}

/// GET /reports/:id → the session plus its report, or a reason there is none.
class ReportResult {
  const ReportResult({required this.session, this.report, this.reason});

  final InterviewSession session;
  final ReportCard? report;

  /// "not_finished" | "no_transcript" when [report] is null.
  final String? reason;

  factory ReportResult.fromJson(Map<String, dynamic> j) => ReportResult(
        session: InterviewSession.fromJson(mapOf(j['session'])),
        report: j['report'] is Map ? ReportCard.fromJson(mapOf(j['report'])) : null,
        reason: strOrNull(j['reason']),
      );
}
