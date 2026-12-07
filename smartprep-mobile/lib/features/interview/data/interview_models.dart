import '../../../core/api/json.dart';
import '../../../core/config/constants.dart';

class PlannedQuestion {
  const PlannedQuestion({required this.question, this.topic, this.difficulty, this.followUp = ''});

  final String question;
  final String? topic;
  final String? difficulty;
  final String followUp;

  factory PlannedQuestion.fromJson(Map<String, dynamic> j) => PlannedQuestion(
        question: str(j['question']),
        topic: strOrNull(j['topic']),
        difficulty: strOrNull(j['difficulty']),
        followUp: str(j['followUp']),
      );
}

/// Score summary attached to each session in the history list.
class SessionScores {
  const SessionScores({required this.overall, this.relevance, this.keyword, this.fluency});

  final int overall;
  final int? relevance;
  final int? keyword;
  final int? fluency;

  static SessionScores? fromJson(dynamic j) {
    if (j is! Map || j['overallScore'] == null) return null;
    return SessionScores(
      overall: intOr(j['overallScore']),
      relevance: intOrNull(j['relevanceScore']),
      keyword: intOrNull(j['keywordScore']),
      fluency: intOrNull(j['fluencyScore']),
    );
  }
}

class InterviewSession {
  const InterviewSession({
    required this.id,
    required this.type,
    required this.persona,
    required this.difficulty,
    required this.status,
    required this.createdAt,
    this.questionPlan = const [],
    this.questionSource = 'gpt-4o',
    this.startTime,
    this.endTime,
    this.report,
  });

  final String id;
  final String type;
  final String persona;
  final String difficulty;
  final String status;
  final DateTime createdAt;
  final List<PlannedQuestion> questionPlan;
  final String questionSource;
  final DateTime? startTime;
  final DateTime? endTime;
  final SessionScores? report;

  bool get isEnded => SessionStatus.isEnded(status);
  bool get hasPlan => questionPlan.isNotEmpty;

  /// Length of the call, or null when unknown / too short to be real
  /// (older sessions stamped start≈end).
  Duration? get duration {
    if (startTime == null || endTime == null) return null;
    final d = endTime!.difference(startTime!);
    return d.inSeconds >= 10 ? d : null;
  }

  factory InterviewSession.fromJson(Map<String, dynamic> j) => InterviewSession(
        id: str(j['_id'] ?? j['id']),
        type: str(j['type']),
        persona: str(j['persona']),
        difficulty: str(j['difficulty'], Difficulty.medium),
        status: str(j['status'], SessionStatus.created),
        createdAt: dateOrNull(j['createdAt']) ?? DateTime.now(),
        questionPlan: listOf(j['questionPlan'], PlannedQuestion.fromJson),
        questionSource: str(j['questionSource'], 'gpt-4o'),
        startTime: dateOrNull(j['startTime']),
        endTime: dateOrNull(j['endTime']),
        report: SessionScores.fromJson(j['report']),
      );
}

class TranscriptPair {
  const TranscriptPair({required this.order, required this.question, this.answerText = '', this.durationSec});

  final int order;
  final String question;
  final String answerText;
  final int? durationSec;

  factory TranscriptPair.fromJson(Map<String, dynamic> j) => TranscriptPair(
        order: intOr(j['order']),
        question: str(j['question']),
        answerText: str(j['answerText']),
        durationSec: intOrNull(j['durationSec']),
      );

  Map<String, dynamic> toJson() => {
        'order': order,
        'question': question,
        'answerText': answerText,
        if (durationSec != null) 'durationSec': durationSec,
      };
}

class CodeSubmission {
  const CodeSubmission({
    required this.code,
    required this.language,
    this.question = '',
    this.feedback = '',
    this.score,
    this.reviewer = 'static',
  });

  final String code;
  final String language;
  final String question;
  final String feedback;
  final int? score;
  final String reviewer;

  factory CodeSubmission.fromJson(Map<String, dynamic> j) => CodeSubmission(
        code: str(j['code']),
        language: str(j['language']),
        question: str(j['question']),
        feedback: str(j['feedback']),
        score: intOrNull(j['score']),
        reviewer: str(j['reviewer'], 'static'),
      );
}

class SessionDetail {
  const SessionDetail({required this.session, this.transcript = const [], this.codeSubmissions = const []});

  final InterviewSession session;
  final List<TranscriptPair> transcript;
  final List<CodeSubmission> codeSubmissions;

  factory SessionDetail.fromJson(Map<String, dynamic> j) => SessionDetail(
        session: InterviewSession.fromJson(mapOf(j['session'])),
        transcript: listOf(j['transcript'], TranscriptPair.fromJson),
        codeSubmissions: listOf(j['codeSubmissions'], CodeSubmission.fromJson),
      );
}

class SessionPage {
  const SessionPage({required this.sessions, required this.total, required this.page, required this.pages});

  final List<InterviewSession> sessions;
  final int total;
  final int page;
  final int pages;

  factory SessionPage.fromJson(Map<String, dynamic> j) => SessionPage(
        sessions: listOf(j['sessions'], InterviewSession.fromJson),
        total: intOr(j['total']),
        page: intOr(j['page'], 1),
        pages: intOr(j['pages'], 1),
      );
}

/// One spoken turn on a replay timeline (seconds from the call start).
class ReplayTurn {
  const ReplayTurn({required this.role, required this.text, required this.startSec, required this.endSec});

  final String role; // "assistant" | "user"
  final String text;
  final double startSec;
  final double endSec;

  bool get isAssistant => role == 'assistant';

  factory ReplayTurn.fromJson(Map<String, dynamic> j) => ReplayTurn(
        role: str(j['role']),
        text: str(j['text']),
        startSec: doubleOr(j['startSec']),
        endSec: doubleOr(j['endSec']),
      );

  Map<String, dynamic> toJson() => {'role': role, 'text': text, 'startSec': startSec, 'endSec': endSec};
}

class ReplayData {
  const ReplayData({
    required this.session,
    required this.source,
    required this.durationSec,
    required this.turns,
    this.recordingUrl,
    this.reportScore,
  });

  final InterviewSession session;
  final String source;
  final double durationSec;
  final List<ReplayTurn> turns;
  final String? recordingUrl;
  final int? reportScore;

  factory ReplayData.fromJson(Map<String, dynamic> j) {
    final replay = mapOf(j['replay']);
    return ReplayData(
      session: InterviewSession.fromJson(mapOf(j['session'])),
      source: str(replay['source'], ReplaySources.estimated),
      durationSec: doubleOr(replay['durationSec']),
      turns: listOf(replay['turns'], ReplayTurn.fromJson),
      recordingUrl: strOrNull(replay['recordingUrl']),
      reportScore: intOrNull(j['reportScore']),
    );
  }
}
