import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/providers.dart';
import '../../interview/data/interview_models.dart';
import '../data/progress_models.dart';

typedef DashboardData = ({Progress progress, List<InterviewSession> recent});

/// Progress analytics + the five most recent sessions, loaded together.
final dashboardProvider = FutureProvider.autoDispose<DashboardData>((ref) async {
  final api = ref.watch(interviewApiProvider);
  final results = await Future.wait([api.getProgress(), api.listSessions(limit: 5)]);
  return (progress: results[0] as Progress, recent: (results[1] as SessionPage).sessions);
});
