import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/api/api_client.dart';
import '../../../core/config/constants.dart';
import '../../../core/config/env.dart';
import '../../../core/providers.dart';
import '../data/interview_api.dart';
import '../data/interview_models.dart';
import '../services/assistant_config.dart';
import '../services/transcript_mapper.dart';
import '../services/voice_client.dart';

enum CallPhase { idle, connecting, active, saving, ended }

class LiveInterviewState {
  const LiveInterviewState({
    this.phase = CallPhase.idle,
    this.status = SessionStatus.created,
    this.speaking = false,
    this.muted = false,
    this.speakerphone = true,
    this.segments = const [],
    this.callStartedAt,
    this.error,
  });

  final CallPhase phase;
  final String status;
  final bool speaking;
  final bool muted;
  final bool speakerphone;
  final List<LiveSegment> segments;
  final DateTime? callStartedAt;
  final String? error;

  bool get isActive => phase == CallPhase.active;
  bool get isEnded => SessionStatus.isEnded(status);

  LiveInterviewState copyWith({
    CallPhase? phase,
    String? status,
    bool? speaking,
    bool? muted,
    bool? speakerphone,
    List<LiveSegment>? segments,
    DateTime? Function()? callStartedAt,
    String? Function()? error,
  }) =>
      LiveInterviewState(
        phase: phase ?? this.phase,
        status: status ?? this.status,
        speaking: speaking ?? this.speaking,
        muted: muted ?? this.muted,
        speakerphone: speakerphone ?? this.speakerphone,
        segments: segments ?? this.segments,
        callStartedAt: callStartedAt != null ? callStartedAt() : this.callStartedAt,
        error: error != null ? error() : this.error,
      );
}

/// Runs one voice interview: starts the VAPI call, streams the live
/// transcript, and when the call ends (End button, 10-minute cap, dropped
/// connection or leaving the screen) saves the transcript + replay timings
/// and ends the session — exactly once.
class LiveInterviewController extends Notifier<LiveInterviewState> {
  LiveInterviewController(this.sessionId);

  final String sessionId;

  // A call that ends within this many seconds of the hard cap is a natural
  // completion, not a drop.
  static const _maxDurationGraceSeconds = 5;

  VoiceCall? _call;
  StreamSubscription<VoiceEvent>? _sub;
  bool _userEnded = false;
  bool _saved = false;
  late InterviewApi _api;

  @override
  LiveInterviewState build() {
    _api = ref.read(interviewApiProvider);
    ref.onDispose(_onDispose);
    return const LiveInterviewState();
  }

  /// Seed with the session as loaded from the server (status + saved transcript).
  void hydrate(SessionDetail detail) {
    if (state.phase != CallPhase.idle) return;
    final restored = <LiveSegment>[];
    for (final p in detail.transcript) {
      restored.add(LiveSegment(role: 'assistant', text: p.question));
      if (p.answerText.isNotEmpty) restored.add(LiveSegment(role: 'user', text: p.answerText));
    }
    state = state.copyWith(
      status: detail.session.status,
      segments: restored,
      phase: detail.session.isEnded ? CallPhase.ended : CallPhase.idle,
    );
  }

  Future<void> begin(InterviewSession session) async {
    if (state.phase == CallPhase.connecting || state.isActive) return;
    _userEnded = false;
    _saved = false;
    state = state.copyWith(phase: CallPhase.connecting, error: () => null, muted: false, speaking: false);
    try {
      final call = await VoiceCall.start(
        publicKey: Env.vapiPublicKey,
        apiUrl: Env.vapiApiUrl,
        assistant: buildAssistantConfig(session),
      );
      if (!ref.mounted) {
        // Left the screen while connecting — don't leave a call running.
        await call.stop();
        call.dispose();
        return;
      }
      _call = call;
      _sub = call.events.listen(_onEvent);
    } on VoiceException catch (e) {
      if (ref.mounted) state = state.copyWith(phase: CallPhase.idle, error: () => e.message);
    } catch (e) {
      if (ref.mounted) state = state.copyWith(phase: CallPhase.idle, error: () => 'Could not start the interview: $e');
    }
  }

  void _onEvent(VoiceEvent e) {
    switch (e) {
      case CallStarted():
        state = state.copyWith(
          phase: CallPhase.active,
          status: SessionStatus.inProgress,
          callStartedAt: () => DateTime.now(),
        );
      case AssistantSpeech(:final speaking):
        state = state.copyWith(speaking: speaking);
      case FinalTranscript(:final role, :final text):
        state = state.copyWith(segments: [...state.segments, LiveSegment(role: role, text: text, at: DateTime.now())]);
      case VoiceError(:final message):
        state = state.copyWith(error: () => 'The interview connection ran into a problem ($message).');
        _call?.stop();
      case CallEnded():
        _persist(_finalStatus());
    }
  }

  String _finalStatus() {
    if (_userEnded) return SessionStatus.completed;
    final started = state.callStartedAt;
    if (started != null &&
        DateTime.now().difference(started).inSeconds >= interviewMaxDurationSeconds - _maxDurationGraceSeconds) {
      return SessionStatus.completed;
    }
    return SessionStatus.interrupted;
  }

  Future<void> end() async {
    _userEnded = true;
    await _call?.stop();
  }

  Future<void> toggleMute() async {
    final next = !state.muted;
    await _call?.setMuted(next);
    state = state.copyWith(muted: next);
  }

  Future<void> toggleSpeaker() async {
    final next = !state.speakerphone;
    await _call?.setSpeakerphone(next);
    state = state.copyWith(speakerphone: next);
  }

  /// Give the interviewer context mid-call (spoken code-review feedback).
  Future<void> notifyInterviewer(String content) async {
    if (!state.isActive) return;
    try {
      await _call?.addSystemMessage(content);
    } catch (_) {
      // Non-critical: the review is still shown on screen.
    }
  }

  Future<void> _persist(String finalStatus) async {
    if (_saved) return;
    _saved = true;
    state = state.copyWith(phase: CallPhase.saving, status: finalStatus, speaking: false);
    final callId = _call?.id;
    final error = await _save(state.segments, state.callStartedAt, finalStatus, callId);
    // The user may have left the screen while saving.
    if (!ref.mounted) return;
    _cleanupCall();
    state = state.copyWith(phase: CallPhase.ended, error: error == null ? null : () => error);
  }

  /// Saves transcript + timeline and ends the session. Returns an error
  /// message, or null on success. Uses only captured values so it also works
  /// while the provider is being disposed.
  Future<String?> _save(List<LiveSegment> segments, DateTime? startedAt, String status, String? callId) async {
    String? error;
    try {
      await _api.saveTranscript(
        sessionId,
        entries: toTranscriptPairs(segments),
        turns: toReplayTurns(segments, startedAt),
        durationSec: startedAt == null ? null : DateTime.now().difference(startedAt).inSeconds,
      );
    } on ApiException catch (e) {
      error = 'Your transcript may not have saved correctly (${e.message}).';
    }
    try {
      await _api.endSession(sessionId, status: status, vapiCallId: callId);
    } on ApiException catch (e) {
      error ??= 'The session may not have ended correctly on the server (${e.message}).';
    }
    return error;
  }

  void _cleanupCall() {
    _sub?.cancel();
    _sub = null;
    _call?.dispose();
    _call = null;
  }

  /// Leaving the screen mid-call must not leave the call running or the
  /// session stuck "in progress" without a transcript.
  void _onDispose() {
    final call = _call;
    if (call != null && !_saved) {
      _saved = true;
      final segments = state.segments;
      final startedAt = state.callStartedAt;
      final status = _finalStatus();
      final callId = call.id;
      _sub?.cancel();
      call.stop().whenComplete(call.dispose);
      _save(segments, startedAt, status, callId);
    } else {
      _cleanupCall();
    }
  }
}

final liveInterviewProvider =
    NotifierProvider.autoDispose.family<LiveInterviewController, LiveInterviewState, String>(LiveInterviewController.new);
