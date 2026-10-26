import '../../../core/api/api_client.dart';
import '../../../core/api/json.dart';
import '../../dashboard/data/progress_models.dart';
import '../../report/data/report_models.dart';
import 'interview_models.dart';

/// Every interview-related endpoint: sessions, transcripts, code, replay,
/// reports and progress (the same resources the website's api/ folder uses).
class InterviewApi {
  InterviewApi(this._client);

  final ApiClient _client;

  Future<InterviewSession> createSession({required String type, required String persona, required String difficulty}) async {
    final data = await _client.post('/interviews', {'type': type, 'persona': persona, 'difficulty': difficulty});
    return InterviewSession.fromJson(mapOf(mapOf(data)['session']));
  }

  Future<SessionPage> listSessions({String? type, String? status, String sort = 'newest', int page = 1, int limit = 10}) async {
    final data = await _client.get('/interviews', query: {
      if (type != null) 'type': type,
      if (status != null) 'status': status,
      'sort': sort,
      'page': page,
      'limit': limit,
    });
    return SessionPage.fromJson(mapOf(data));
  }

  Future<SessionDetail> getSession(String id) async => SessionDetail.fromJson(mapOf(await _client.get('/interviews/$id')));

  Future<void> deleteSession(String id) => _client.delete('/interviews/$id');

  Future<void> saveTranscript(String id,
      {required List<TranscriptPair> entries, List<ReplayTurn> turns = const [], int? durationSec}) async {
    await _client.post('/interviews/$id/transcript', {
      'entries': entries.map((e) => e.toJson()).toList(),
      'turns': turns.map((t) => t.toJson()).toList(),
      if (durationSec != null) 'durationSec': durationSec,
    });
  }

  Future<void> endSession(String id, {required String status, String? vapiCallId}) async {
    await _client.post('/interviews/$id/end', {'status': status, if (vapiCallId != null) 'vapiCallId': vapiCallId});
  }

  Future<CodeSubmission> submitCode(String id, {required String code, required String language, String question = ''}) async {
    final data = await _client.post('/interviews/$id/code', {'code': code, 'language': language, 'question': question});
    return CodeSubmission.fromJson(mapOf(mapOf(data)['submission']));
  }

  Future<ReplayData> getReplay(String id) async => ReplayData.fromJson(mapOf(await _client.get('/interviews/$id/replay')));

  Future<ReportResult> getReport(String id) async => ReportResult.fromJson(mapOf(await _client.get('/reports/$id')));

  Future<ReportResult> regenerateReport(String id) async =>
      ReportResult.fromJson(mapOf(await _client.post('/reports/$id/regenerate')));

  Future<Progress> getProgress() async => Progress.fromJson(mapOf(await _client.get('/progress')));
}
