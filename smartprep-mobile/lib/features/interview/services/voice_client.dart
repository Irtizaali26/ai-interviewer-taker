import 'dart:async';
import 'dart:convert';

import 'package:daily_flutter/daily_flutter.dart';
import 'package:dio/dio.dart';
import 'package:permission_handler/permission_handler.dart';

/// Events the interview screen cares about.
sealed class VoiceEvent {
  const VoiceEvent();
}

class CallStarted extends VoiceEvent {
  const CallStarted();
}

class CallEnded extends VoiceEvent {
  const CallEnded();
}

class AssistantSpeech extends VoiceEvent {
  const AssistantSpeech({required this.speaking});
  final bool speaking;
}

class FinalTranscript extends VoiceEvent {
  const FinalTranscript({required this.role, required this.text});
  final String role; // "assistant" | "user"
  final String text;
}

class VoiceError extends VoiceEvent {
  const VoiceError(this.message);
  final String message;
}

class VoiceException implements Exception {
  const VoiceException(this.message);
  final String message;
  @override
  String toString() => message;
}

/// A live VAPI web call on Android.
///
/// Same protocol as VAPI's Flutter SDK (create the call with the public key,
/// join its Daily room, exchange app messages), written here because the SDK
/// requires fields that an inline (transient) assistant's response does not
/// contain — we only need the call id and the room URL.
class VoiceCall {
  VoiceCall._(this._client, this.id) {
    _subscription = _client.events.listen(_onEvent);
  }

  final CallClient _client;

  /// VAPI call id — saved with the session so the backend can copy the
  /// recording and exact timestamps for replay.
  final String id;

  final _events = StreamController<VoiceEvent>.broadcast();
  late final StreamSubscription<Event> _subscription;
  bool _ended = false;
  bool _muted = false;

  Stream<VoiceEvent> get events => _events.stream;
  bool get isMuted => _muted;
  bool get isEnded => _ended;

  /// Requests the microphone, creates the call and joins it.
  static Future<VoiceCall> start({
    required String publicKey,
    required String apiUrl,
    required Map<String, dynamic> assistant,
    Dio? dio,
  }) async {
    if (publicKey.isEmpty) {
      throw const VoiceException(
        'Voice is not configured: build the app with --dart-define=VAPI_PUBLIC_KEY=<your VAPI public key>.',
      );
    }

    final permission = await Permission.microphone.request();
    if (!permission.isGranted) {
      if (permission.isPermanentlyDenied) await openAppSettings();
      throw const VoiceException('Microphone access is needed for the voice interview. Please allow it and try again.');
    }

    final Map<String, dynamic> call;
    try {
      final res = await (dio ?? Dio()).post<Map<String, dynamic>>(
        '$apiUrl/call/web',
        data: {'assistant': assistant},
        options: Options(headers: {'Authorization': 'Bearer $publicKey'}),
      );
      call = res.data ?? const {};
    } on DioException catch (e) {
      final detail = e.response?.data is Map ? (e.response!.data as Map)['message'] : null;
      throw VoiceException('Could not start the interview call${detail != null ? ': $detail' : '. Check your internet connection.'}');
    }

    final id = call['id']?.toString();
    final roomUrl = call['webCallUrl']?.toString();
    if (id == null || roomUrl == null) throw const VoiceException('The voice service returned an incomplete call.');

    final client = await _createClient();
    final voiceCall = VoiceCall._(client, id);
    try {
      await client.join(
        url: Uri.parse(roomUrl),
        clientSettings: const ClientSettingsUpdate.set(
          inputs: InputSettingsUpdate.set(
            microphone: MicrophoneInputSettingsUpdate.set(isEnabled: BoolUpdate.set(true)),
            camera: CameraInputSettingsUpdate.set(isEnabled: BoolUpdate.set(false)),
          ),
        ),
      );
      // Phones default to the earpiece for calls; an interview is hands-free.
      await client.setAudioDevice(deviceId: DeviceId.speakerPhone);
    } catch (e) {
      voiceCall.dispose();
      throw VoiceException('Could not join the interview call: $e');
    }
    return voiceCall;
  }

  static Future<CallClient> _createClient() async {
    Object? lastError;
    for (var attempt = 0; attempt < 3; attempt++) {
      try {
        return await CallClient.create().timeout(const Duration(seconds: 10));
      } catch (e) {
        lastError = e;
      }
    }
    throw VoiceException('Could not initialise audio: $lastError');
  }

  void _onEvent(Event event) {
    switch (event) {
      case CallStateUpdatedEvent(:final stateData):
        if (stateData.state == CallState.left) _finish();
      case ParticipantLeftEvent(:final participant):
        // The assistant hanging up ends the call for us too.
        if (!participant.info.isLocal) _client.leave();
      case ParticipantJoinedEvent(:final participant):
        _announcePlayable(participant);
      case ParticipantUpdatedEvent(:final participant):
        _announcePlayable(participant);
      case AppMessageReceivedEvent(:final data):
        _onAppMessage(data);
      case ErrorEvent(:final message):
        _emit(VoiceError(message));
      default:
        break;
    }
  }

  /// VAPI waits for the client to confirm it can hear the assistant.
  void _announcePlayable(Participant p) {
    if (p.info.username == 'Vapi Speaker' && p.media?.microphone.state == MediaState.playable) {
      _client.sendAppMessage(jsonEncode({'message': 'playable'}), null);
    }
  }

  void _onAppMessage(String raw) {
    dynamic msg;
    try {
      msg = jsonDecode(raw);
      // Messages arrive JSON-encoded inside a JSON string.
      if (msg is String && msg != 'listening') msg = jsonDecode(msg);
    } catch (_) {
      return;
    }
    if (msg == 'listening') {
      _emit(const CallStarted());
      return;
    }
    if (msg is! Map) return;
    switch (msg['type']) {
      case 'speech-update':
        if (msg['role'] == null || msg['role'] == 'assistant') {
          _emit(AssistantSpeech(speaking: msg['status'] == 'started'));
        }
      case 'transcript':
        if (msg['transcriptType'] == 'final') {
          final text = msg['transcript']?.toString().trim() ?? '';
          final role = msg['role']?.toString() ?? '';
          if (text.isNotEmpty && (role == 'assistant' || role == 'user')) _emit(FinalTranscript(role: role, text: text));
        }
      default:
        break;
    }
  }

  /// Inject context into the live call (e.g. a code review) and let the
  /// assistant respond aloud.
  Future<void> addSystemMessage(String content) async {
    if (_ended) return;
    await _client.sendAppMessage(
      jsonEncode({
        'type': 'add-message',
        'message': {'role': 'system', 'content': content},
        'triggerResponseEnabled': true,
      }),
      null,
    );
  }

  Future<void> setMuted(bool muted) async {
    if (_ended) return;
    _muted = muted;
    await _client.setInputsEnabled(microphone: !muted);
  }

  Future<void> setSpeakerphone(bool on) async {
    if (_ended) return;
    await _client.setAudioDevice(deviceId: on ? DeviceId.speakerPhone : DeviceId.earpiece);
  }

  Future<void> stop() async {
    if (_ended) return;
    try {
      await _client.leave();
    } catch (_) {
      _finish();
    }
  }

  void _finish() {
    if (_ended) return;
    _ended = true;
    _emit(const CallEnded());
  }

  void _emit(VoiceEvent e) {
    if (!_events.isClosed) _events.add(e);
  }

  void dispose() {
    _subscription.cancel();
    _events.close();
    _client.dispose();
  }
}
