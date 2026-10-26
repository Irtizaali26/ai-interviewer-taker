import '../../interview/data/interview_models.dart';

/// Index of the turn playing at [time]: the last turn that has started.
/// Between turns the previous one stays active; before the first, -1.
/// Binary search — called on every animation frame.
int activeTurnIndex(List<ReplayTurn> turns, double time) {
  var lo = 0;
  var hi = turns.length - 1;
  var found = -1;
  while (lo <= hi) {
    final mid = (lo + hi) >> 1;
    if (turns[mid].startSec <= time) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

/// True while [time] is inside the turn's spoken span.
bool isSpeaking(ReplayTurn? turn, double time) => turn != null && time >= turn.startSec && time <= turn.endSec;

/// 0..1 position of [sec] on a timeline of [duration] seconds.
double timelineFraction(double sec, double duration) => duration > 0 ? (sec / duration).clamp(0.0, 1.0) : 0.0;
